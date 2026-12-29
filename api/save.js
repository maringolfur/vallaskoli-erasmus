// Vercel Serverless Function: Google ID Token auðkenning + vistun á content.json í GitHub

function getAllowedAdmins() {
  const raw = process.env.ADMIN_EMAILS || 'mar@g.vallaskoli.is';
  return raw
    .split(',')
    .map((e) => e.trim().toLowerCase())
    .filter(Boolean);
}

async function verifyGoogleIdToken(idToken, expectedClientId) {
  if (!idToken || typeof idToken !== 'string') {
    return { ok: false, status: 401, error: 'Vantar Google auðkennislykil (ID token).' };
  }

  const res = await fetch(
    `https://oauth2.googleapis.com/tokeninfo?id_token=${encodeURIComponent(idToken)}`
  );

  if (!res.ok) {
    return {
      ok: false,
      status: 401,
      code: 'TOKEN_INVALID',
      error: 'Google innskráning er útrunnin eða ógild. Vinsamlegast skráðu þig inn aftur.'
    };
  }

  const info = await res.json();

  if (expectedClientId && info.aud !== expectedClientId) {
    return { ok: false, status: 401, error: 'Ógilt Google Client ID í auðkennislykli.' };
  }

  const emailVerified = info.email_verified === true || info.email_verified === 'true';
  if (!emailVerified || !info.email) {
    return { ok: false, status: 401, error: 'Google netfang er ekki staðfest.' };
  }

  const email = info.email.trim().toLowerCase();
  const allowed = getAllowedAdmins();
  if (!allowed.includes(email)) {
    return {
      ok: false,
      status: 403,
      error: `Aðgangur bannaður: Netfangið ${info.email} hefur ekki stjórnandaréttindi.`
    };
  }

  return {
    ok: true,
    email: info.email,
    name: info.name || info.email,
    picture: info.picture || ''
  };
}

module.exports = async function handler(req, res) {
  res.setHeader('Content-Type', 'application/json; charset=utf-8');

  const googleClientId = process.env.GOOGLE_CLIENT_ID || '';

  // GET: Skilar opinberu GOOGLE_CLIENT_ID fyrir innskráningarhnappinn á admin.html
  if (req.method === 'GET') {
    return res.status(200).json({
      ok: true,
      googleClientId,
      githubConfigured: Boolean(process.env.GITHUB_TOKEN)
    });
  }

  if (req.method !== 'POST') {
    return res.status(405).json({ ok: false, error: 'Aðeins GET og POST beiðnir eru leyfðar.' });
  }

  if (!googleClientId) {
    return res.status(503).json({
      ok: false,
      code: 'GOOGLE_CLIENT_ID_NOT_SET',
      error: 'GOOGLE_CLIENT_ID umhverfisbreyta hefur ekki verið sett upp á Vercel ennþá.'
    });
  }

  let body = req.body;
  if (typeof body === 'string') {
    try {
      body = JSON.parse(body);
    } catch {
      return res.status(400).json({ ok: false, error: 'Ógilt JSON í beiðni.' });
    }
  }

  const { action, idToken, content } = body || {};

  // Staðfesta Google innskráningu og að netfang sé í ADMIN_EMAILS (sjálfgefið mar@g.vallaskoli.is)
  const auth = await verifyGoogleIdToken(idToken, googleClientId);
  if (!auth.ok) {
    return res.status(auth.status).json({ ok: false, code: auth.code, error: auth.error });
  }

  if (action === 'verify') {
    return res.status(200).json({
      ok: true,
      email: auth.email,
      name: auth.name,
      picture: auth.picture,
      githubConfigured: Boolean(process.env.GITHUB_TOKEN)
    });
  }

  if (action !== 'save' || !content || typeof content !== 'object') {
    return res.status(400).json({ ok: false, error: 'Vantar gögn (content) til að vista.' });
  }

  const githubToken = process.env.GITHUB_TOKEN;
  if (!githubToken) {
    return res.status(503).json({
      ok: false,
      code: 'GITHUB_TOKEN_NOT_SET',
      error: 'GITHUB_TOKEN umhverfisbreyta hefur ekki verið sett upp á Vercel ennþá.'
    });
  }

  const repo = process.env.GITHUB_REPO || 'maringolfur/vallaskoli-erasmus';
  const branch = process.env.GITHUB_BRANCH || 'main';
  const filePath = 'content.json';
  const apiUrl = `https://api.github.com/repos/${repo}/contents/${filePath}`;

  const ghHeaders = {
    Authorization: `Bearer ${githubToken}`,
    Accept: 'application/vnd.github+json',
    'User-Agent': 'vallaskoli-erasmus-admin',
    'X-GitHub-Api-Version': '2022-11-28'
  };

  try {
    // 1. Sækja núverandi SHA fyrir content.json
    const getRes = await fetch(`${apiUrl}?ref=${encodeURIComponent(branch)}`, {
      headers: ghHeaders
    });

    let sha;
    if (getRes.ok) {
      const existing = await getRes.json();
      sha = existing.sha;
    } else if (getRes.status !== 404) {
      const errText = await getRes.text();
      return res.status(502).json({
        ok: false,
        error: `Gat ekki lesið content.json frá GitHub (${getRes.status}): ${errText.slice(0, 200)}`
      });
    }

    // 2. Vista uppfærða content.json á GitHub -> Vercel birtir sjálfkrafa
    const prettyJson = JSON.stringify(content, null, 2) + '\n';
    const encoded = Buffer.from(prettyJson, 'utf8').toString('base64');

    const putPayload = {
      message: `Uppfærsla úr stjórnborði Vallaskóla (${auth.email})`,
      content: encoded,
      branch
    };
    if (sha) putPayload.sha = sha;

    const putRes = await fetch(apiUrl, {
      method: 'PUT',
      headers: {
        ...ghHeaders,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify(putPayload)
    });

    if (!putRes.ok) {
      const errText = await putRes.text();
      return res.status(502).json({
        ok: false,
        error: `Gat ekki vistað á GitHub (${putRes.status}): ${errText.slice(0, 220)}`
      });
    }

    const result = await putRes.json();
    return res.status(200).json({
      ok: true,
      commitSha: result.commit?.sha || '',
      message: `Vistað af ${auth.email}! Vercel uppfærir vefsíðuna sjálfkrafa á um 10–15 sekúndum.`
    });
  } catch (err) {
    return res.status(500).json({
      ok: false,
      error: `Villa við tengingu við GitHub: ${err.message}`
    });
  }
};
