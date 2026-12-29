const crypto = require('crypto');

function safeCompare(a, b) {
  const bufA = Buffer.from(String(a || ''), 'utf8');
  const bufB = Buffer.from(String(b || ''), 'utf8');
  if (bufA.length !== bufB.length) return false;
  return crypto.timingSafeEqual(bufA, bufB);
}

module.exports = async function handler(req, res) {
  res.setHeader('Content-Type', 'application/json; charset=utf-8');

  if (req.method !== 'POST') {
    return res.status(405).json({ ok: false, error: 'Aðeins POST beiðnir eru leyfðar.' });
  }

  const expectedPassword = process.env.ADMIN_PASSWORD;
  if (!expectedPassword) {
    return res.status(503).json({
      ok: false,
      code: 'ADMIN_PASSWORD_NOT_SET',
      error: 'ADMIN_PASSWORD umhverfisbreyta hefur ekki verið sett upp á Vercel ennþá.'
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

  const { action, password, content } = body || {};

  if (!password || !safeCompare(password, expectedPassword)) {
    return res.status(401).json({ ok: false, error: 'Rangt lykilorð.' });
  }

  if (action === 'verify') {
    return res.status(200).json({
      ok: true,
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
      message: 'Uppfærsla úr stjórnborði Vallaskóla (content.json)',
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
      message: 'Vistað á GitHub! Vercel uppfærir vefsíðuna sjálfkrafa á um 10–15 sekúndum.'
    });
  } catch (err) {
    return res.status(500).json({
      ok: false,
      error: `Villa við tengingu við GitHub: ${err.message}`
    });
  }
};
