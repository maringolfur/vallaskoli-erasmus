/* ==========================================================================
   Stjórnborð Vallaskóla (admin.js)
   Breytir content.json, býður upp á forskoðun og birtir beint á GitHub / Vercel
   ========================================================================== */

let cmsData = null;
let adminPassword = '';
let isLocalMode = false;

const COLOR_OPTIONS = [
  { value: 'vatn', label: 'Vatn (Aðalblár)' },
  { value: 'himinn', label: 'Himinn (Ljósblár)' },
  { value: 'gras', label: 'Gras (Grænn)' },
  { value: 'jord', label: 'Jörð (Brúnn)' },
  { value: 'eldur', label: 'Eldur (Rauðbleikur)' }
];

function esc(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function getPath(obj, path) {
  return path.split('.').reduce((acc, k) => (acc ? acc[k] : undefined), obj);
}

function setPath(obj, path, val) {
  const keys = path.split('.');
  let cur = obj;
  for (let i = 0; i < keys.length - 1; i++) {
    if (!cur[keys[i]] || typeof cur[keys[i]] !== 'object') cur[keys[i]] = {};
    cur = cur[keys[i]];
  }
  cur[keys[keys.length - 1]] = val;
}

function showStatus(msg, type = 'info') {
  const box = document.getElementById('status-toast');
  if (!box) return;
  box.hidden = false;
  box.className = 'status-toast' + (type === 'ok' ? ' status-toast--ok' : type === 'err' ? ' status-toast--err' : '');
  box.textContent = msg;
  window.scrollTo({ top: 0, behavior: 'smooth' });
}

function renderColorSelect(currentVal, extraAttrs) {
  return `<select class="form-control" ${extraAttrs}>${COLOR_OPTIONS.map(
    (o) => `<option value="${o.value}" ${o.value === currentVal ? 'selected' : ''}>${o.label}</option>`
  ).join('')}</select>`;
}

/* ==========================================================================
   Teikna öll ritilsvæði
   ========================================================================== */
function populateSimpleBindings() {
  document.querySelectorAll('[data-bind]').forEach((el) => {
    const val = getPath(cmsData, el.getAttribute('data-bind'));
    el.value = val ?? '';
  });

  const teamArea = document.getElementById('editor-team-members');
  if (teamArea) teamArea.value = (cmsData.team?.members || []).join('\n');

  const topicsArea = document.getElementById('editor-contact-topics');
  if (topicsArea) topicsArea.value = (cmsData.contact?.topics || []).join('\n');
}

function renderStatsEditor() {
  const wrap = document.getElementById('editor-stats');
  wrap.innerHTML = (cmsData.stats || [])
    .map(
      (s, i) => `
    <div class="editor-grid-2" style="margin-bottom:0.75rem;">
      <div class="form-group">
        <label>Tala ${i + 1}</label>
        <input class="form-control" value="${esc(s.number)}" data-arr="stats" data-idx="${i}" data-field="number" />
      </div>
      <div class="form-group">
        <label>Skýring ${i + 1}</label>
        <input class="form-control" value="${esc(s.label)}" data-arr="stats" data-idx="${i}" data-field="label" />
      </div>
    </div>`
    )
    .join('');
}

function renderPillarsEditor() {
  const wrap = document.getElementById('editor-pillars');
  wrap.innerHTML = (cmsData.manifesto?.pillars || [])
    .map(
      (p, i) => `
    <div class="editor-card">
      <div class="editor-grid-2">
        <div class="form-group"><label>Merki</label><input class="form-control" value="${esc(p.badge)}" data-arr="manifesto.pillars" data-idx="${i}" data-field="badge" /></div>
        <div class="form-group"><label>Litþema (Blær)</label>${renderColorSelect(p.color, `data-arr="manifesto.pillars" data-idx="${i}" data-field="color"`)}</div>
      </div>
      <div class="form-group"><label>Titill</label><input class="form-control" value="${esc(p.title)}" data-arr="manifesto.pillars" data-idx="${i}" data-field="title" /></div>
      <div class="form-group"><label>Texti</label><textarea rows="2" class="form-control" data-arr="manifesto.pillars" data-idx="${i}" data-field="text">${esc(p.text)}</textarea></div>
    </div>`
    )
    .join('');
}

function renderProjectsEditor() {
  const wrap = document.getElementById('editor-projects');
  wrap.innerHTML = (cmsData.projectsSection?.items || [])
    .map(
      (item, i) => `
    <div class="editor-card">
      <div class="editor-card__header">
        <strong>Verkefni ${i + 1}: ${esc(item.title || 'Nýtt verkefni')}</strong>
        <button type="button" class="btn btn--danger" data-del="projectsSection.items" data-idx="${i}">Eyða</button>
      </div>
      <div class="editor-grid-2">
        <div class="form-group"><label>Merki / tímabil</label><input class="form-control" value="${esc(item.tag)}" data-arr="projectsSection.items" data-idx="${i}" data-field="tag" /></div>
        <div class="form-group"><label>Litþema</label>${renderColorSelect(item.color, `data-arr="projectsSection.items" data-idx="${i}" data-field="color"`)}</div>
      </div>
      <div class="form-group"><label>Titill</label><input class="form-control" value="${esc(item.title)}" data-arr="projectsSection.items" data-idx="${i}" data-field="title" /></div>
      <div class="form-group"><label>Lýsing</label><textarea rows="3" class="form-control" data-arr="projectsSection.items" data-idx="${i}" data-field="description">${esc(item.description)}</textarea></div>
      <div class="form-group"><label>Aukaupplýsingar (valkvætt)</label><input class="form-control" value="${esc(item.meta)}" data-arr="projectsSection.items" data-idx="${i}" data-field="meta" /></div>
      <div class="editor-grid-2">
        <div class="form-group"><label>Texti á hlekk</label><input class="form-control" value="${esc(item.linkLabel)}" data-arr="projectsSection.items" data-idx="${i}" data-field="linkLabel" /></div>
        <div class="form-group"><label>Slóð (ef opnar síðu, t.d. ferdir.html)</label><input class="form-control" value="${esc(item.linkUrl)}" data-arr="projectsSection.items" data-idx="${i}" data-field="linkUrl" /></div>
      </div>
      <div class="form-group"><label>Eða efni fyrir „Hafa samband“ glugga (skildu autt ef slóð er notuð)</label><input class="form-control" value="${esc(item.contactTopic)}" data-arr="projectsSection.items" data-idx="${i}" data-field="contactTopic" /></div>
    </div>`
    )
    .join('');
}

function renderStepsEditor() {
  const wrap = document.getElementById('editor-steps');
  wrap.innerHTML = (cmsData.parents?.steps || [])
    .map(
      (s, i) => `
    <div class="editor-card">
      <div class="form-group"><label>Skref ${i + 1} – Titill</label><input class="form-control" value="${esc(s.title)}" data-arr="parents.steps" data-idx="${i}" data-field="title" /></div>
      <div class="form-group"><label>Lýsing</label><textarea rows="2" class="form-control" data-arr="parents.steps" data-idx="${i}" data-field="text">${esc(s.text)}</textarea></div>
    </div>`
    )
    .join('');
}

function renderFaqsEditor() {
  const wrap = document.getElementById('editor-faqs');
  wrap.innerHTML = (cmsData.parents?.faqs || [])
    .map(
      (f, i) => `
    <div class="editor-card">
      <div class="editor-card__header">
        <strong>Spurning ${i + 1}</strong>
        <button type="button" class="btn btn--danger" data-del="parents.faqs" data-idx="${i}">Eyða</button>
      </div>
      <div class="form-group"><label>Spurning</label><input class="form-control" value="${esc(f.question)}" data-arr="parents.faqs" data-idx="${i}" data-field="question" /></div>
      <div class="form-group"><label>Svar</label><textarea rows="3" class="form-control" data-arr="parents.faqs" data-idx="${i}" data-field="answer">${esc(f.answer)}</textarea></div>
      <div class="form-group"><label>Punktalisti (valkvætt — einn punktur í línu)</label><textarea rows="4" class="form-control" data-arr-lines="parents.faqs" data-idx="${i}" data-field="bullets">${esc((f.bullets || []).join('\n'))}</textarea></div>
    </div>`
    )
    .join('');
}

function renderTimelineEditor() {
  const wrap = document.getElementById('editor-timeline');
  const allCats = [
    { id: 'nemendur', label: 'Nemendaferðir' },
    { id: 'starfsfolk', label: 'Starfsþróun' },
    { id: 'nordplus', label: 'Nordplus / AISERA' },
    { id: 'gestir', label: 'Móttaka gesta' }
  ];
  wrap.innerHTML = (cmsData.tripsPage?.timeline || [])
    .map(
      (t, i) => `
    <div class="editor-card">
      <div class="editor-card__header">
        <strong>${esc(t.year || 'Ný færsla')} — ${esc(t.title || '')}</strong>
        <button type="button" class="btn btn--danger" data-del="tripsPage.timeline" data-idx="${i}">Eyða</button>
      </div>
      <div class="editor-grid-2">
        <div class="form-group"><label>Skólaár / tímabil</label><input class="form-control" value="${esc(t.year)}" data-arr="tripsPage.timeline" data-idx="${i}" data-field="year" /></div>
        <div class="form-group"><label>Fyrirsögn</label><input class="form-control" value="${esc(t.title)}" data-arr="tripsPage.timeline" data-idx="${i}" data-field="title" /></div>
      </div>
      <div class="form-group">
        <label>Síuflokkar</label>
        <div class="checkbox-row">
          ${allCats
            .map(
              (c) => `
            <label>
              <input type="checkbox" data-timeline-cat="${c.id}" data-idx="${i}" ${(t.categories || []).includes(c.id) ? 'checked' : ''} />
              ${c.label}
            </label>`
            )
            .join('')}
        </div>
      </div>
      <div class="form-group"><label>Málsgreinar (ein málsgrein í línu)</label><textarea rows="3" class="form-control" data-arr-lines="tripsPage.timeline" data-idx="${i}" data-field="paragraphs">${esc((t.paragraphs || []).join('\n'))}</textarea></div>
      <div class="form-group"><label>Punktalisti (valkvætt — einn punktur í línu)</label><textarea rows="3" class="form-control" data-arr-lines="tripsPage.timeline" data-idx="${i}" data-field="bullets">${esc((t.bullets || []).join('\n'))}</textarea></div>
    </div>`
    )
    .join('');
}

function renderAiseraAndCountriesEditor() {
  const cardsWrap = document.getElementById('editor-aisera-cards');
  cardsWrap.innerHTML = (cmsData.tripsPage?.aisera?.cards || [])
    .map(
      (c, i) => `
    <div class="editor-card">
      <div class="editor-grid-2">
        <div class="form-group"><label>Merki</label><input class="form-control" value="${esc(c.tag)}" data-arr="tripsPage.aisera.cards" data-idx="${i}" data-field="tag" /></div>
        <div class="form-group"><label>Litþema</label>${renderColorSelect(c.color, `data-arr="tripsPage.aisera.cards" data-idx="${i}" data-field="color"`)}</div>
      </div>
      <div class="form-group"><label>Titill</label><input class="form-control" value="${esc(c.title)}" data-arr="tripsPage.aisera.cards" data-idx="${i}" data-field="title" /></div>
      <div class="form-group"><label>Texti</label><textarea rows="2" class="form-control" data-arr="tripsPage.aisera.cards" data-idx="${i}" data-field="text">${esc(c.text)}</textarea></div>
    </div>`
    )
    .join('');

  const cWrap = document.getElementById('editor-countries');
  cWrap.innerHTML = (cmsData.tripsPage?.countries || [])
    .map(
      (r, i) => `
    <div class="editor-card">
      <div class="editor-grid-2">
        <div class="form-group"><label>Svæði (merki)</label><input class="form-control" value="${esc(r.regionTag)}" data-arr="tripsPage.countries" data-idx="${i}" data-field="regionTag" /></div>
        <div class="form-group"><label>Titill</label><input class="form-control" value="${esc(r.title)}" data-arr="tripsPage.countries" data-idx="${i}" data-field="title" /></div>
      </div>
      <div class="form-group"><label>Lönd (eitt land í línu)</label><textarea rows="4" class="form-control" data-arr-lines="tripsPage.countries" data-idx="${i}" data-field="list">${esc((r.list || []).join('\n'))}</textarea></div>
    </div>`
    )
    .join('');
}

function renderAll() {
  populateSimpleBindings();
  renderStatsEditor();
  renderPillarsEditor();
  renderProjectsEditor();
  renderStepsEditor();
  renderFaqsEditor();
  renderTimelineEditor();
  renderAiseraAndCountriesEditor();
}

/* ==========================================================================
   Hlusta á breytingar í reitum
   ========================================================================== */
function bindEditorEvents() {
  // Flipar í hliðarstiku
  document.querySelectorAll('.admin-nav-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      const target = btn.getAttribute('data-section');
      document.querySelectorAll('.admin-nav-btn').forEach((b) => b.classList.toggle('is-active', b === btn));
      document.querySelectorAll('.admin-panel').forEach((p) => {
        p.hidden = p.getAttribute('data-panel') !== target;
      });
    });
  });

  // Samtímis uppfærsla á cmsData við innslátt
  document.addEventListener('input', (e) => {
    const el = e.target;
    if (el.hasAttribute('data-bind')) {
      setPath(cmsData, el.getAttribute('data-bind'), el.value);
      return;
    }
    if (el.hasAttribute('data-arr')) {
      const arr = getPath(cmsData, el.getAttribute('data-arr'));
      const idx = Number(el.getAttribute('data-idx'));
      const field = el.getAttribute('data-field');
      if (arr && arr[idx]) arr[idx][field] = el.value;
      return;
    }
    if (el.hasAttribute('data-arr-lines')) {
      const arr = getPath(cmsData, el.getAttribute('data-arr-lines'));
      const idx = Number(el.getAttribute('data-idx'));
      const field = el.getAttribute('data-field');
      if (arr && arr[idx]) {
        arr[idx][field] = el.value
          .split('\n')
          .map((s) => s.trim())
          .filter(Boolean);
      }
      return;
    }
    if (el.id === 'editor-team-members') {
      cmsData.team.members = el.value.split('\n').map((s) => s.trim()).filter(Boolean);
    }
    if (el.id === 'editor-contact-topics') {
      cmsData.contact.topics = el.value.split('\n').map((s) => s.trim()).filter(Boolean);
    }
  });

  // Checkboxar fyrir síuflokka á tímalínu + select breytingar
  document.addEventListener('change', (e) => {
    const el = e.target;
    if (el.hasAttribute('data-timeline-cat')) {
      const idx = Number(el.getAttribute('data-idx'));
      const cat = el.getAttribute('data-timeline-cat');
      const item = cmsData.tripsPage?.timeline?.[idx];
      if (!item) return;
      const set = new Set(item.categories || []);
      if (el.checked) set.add(cat);
      else set.delete(cat);
      item.categories = Array.from(set);
    }
  });

  // Eyða atriði úr lista
  document.addEventListener('click', (e) => {
    const delBtn = e.target.closest('[data-del]');
    if (!delBtn) return;
    const arrPath = delBtn.getAttribute('data-del');
    const idx = Number(delBtn.getAttribute('data-idx'));
    const arr = getPath(cmsData, arrPath);
    if (!Array.isArray(arr)) return;
    if (!confirm('Ertu viss um að þú viljir eyða þessu atriði?')) return;
    arr.splice(idx, 1);
    renderAll();
  });

  // Bæta við verkefni
  document.getElementById('btn-add-project').addEventListener('click', () => {
    cmsData.projectsSection.items.push({
      tag: 'Nýtt verkefni · 2026–2027',
      color: 'himinn',
      title: 'Titill verkefnis',
      description: 'Lýsing á verkefninu...',
      meta: '',
      linkLabel: 'Hafa samband →',
      linkUrl: '',
      contactTopic: 'Almenn fyrirspurn um Erasmus+ og Nordplus'
    });
    renderProjectsEditor();
  });

  // Bæta við spurningu (FAQ)
  document.getElementById('btn-add-faq').addEventListener('click', () => {
    cmsData.parents.faqs.push({
      question: 'Ný spurning?',
      answer: 'Svar við spurningunni...',
      bullets: []
    });
    renderFaqsEditor();
  });

  // Bæta við færslu á tímalínu
  document.getElementById('btn-add-timeline').addEventListener('click', () => {
    cmsData.tripsPage.timeline.unshift({
      year: 'Skólaárið 2026–2027',
      categories: ['nemendur'],
      badges: [{ label: 'Ný ferð', color: 'himinn' }],
      title: 'Heiti ferðar eða viðburðar',
      paragraphs: ['Stutt lýsing á ferðinni eða verkefninu...'],
      bullets: []
    });
    renderTimelineEditor();
  });

  // Forskoða vef
  document.getElementById('btn-preview').addEventListener('click', () => {
    localStorage.setItem('vallaskoli_preview_content', JSON.stringify(cmsData));
    window.open('index.html?preview=1', '_blank');
    showStatus('Forskoðun opnuð í nýjum flipa! Smelltu á „Vista og birta á vef“ þegar þú ert ánægð/ur.', 'info');
  });

  // Sækja afrit (JSON)
  document.getElementById('btn-download').addEventListener('click', () => {
    const blob = new Blob([JSON.stringify(cmsData, null, 2) + '\n'], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'content.json';
    a.click();
    URL.revokeObjectURL(url);
    showStatus('content.json sótt sem afrit á tölvuna þína.', 'ok');
  });

  // Vista og birta á vef (/api/save -> GitHub -> Vercel)
  document.getElementById('btn-publish').addEventListener('click', async () => {
    if (isLocalMode || !adminPassword) {
      localStorage.setItem('vallaskoli_preview_content', JSON.stringify(cmsData));
      showStatus(
        'Þú ert í staðbundnum forskoðunarham (ekki skráð/ur inn með ADMIN_PASSWORD á Vercel). Breytingar voru vistaðar í forskoðun — þú getur líka smellt á „Sækja afrit (JSON)“.',
        'info'
      );
      return;
    }

    const btn = document.getElementById('btn-publish');
    btn.disabled = true;
    btn.textContent = 'Vista og birti...';

    try {
      const res = await fetch('/api/save', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'save', password: adminPassword, content: cmsData })
      });
      const data = await res.json();
      if (res.ok && data.ok) {
        localStorage.removeItem('vallaskoli_preview_content');
        showStatus(data.message || 'Vistað á GitHub! Vercel birtir uppfærsluna á 10–15 sekúndum.', 'ok');
      } else {
        showStatus(data.error || 'Villa við vistun.', 'err');
      }
    } catch (err) {
      showStatus('Tenging við /api/save mistókst. Ertu örugglega á Vercel slóðinni? (' + err.message + ')', 'err');
    } finally {
      btn.disabled = false;
      btn.textContent = 'Vista og birta á vef';
    }
  });
}

/* ==========================================================================
   Innskráning og ræsing
   ========================================================================== */
async function enterAdmin(local = false) {
  isLocalMode = local;
  const badge = document.getElementById('mode-badge');
  if (badge) {
    badge.textContent = local ? 'Forskoðunarhamur' : 'Innskráð/ur á Vercel';
  }

  const res = await fetch(`content.json?v=${Date.now()}`, { cache: 'no-store' });
  cmsData = await res.json();

  document.getElementById('login-screen').hidden = true;
  document.getElementById('admin-app').hidden = false;
  renderAll();
  bindEditorEvents();
}

document.addEventListener('DOMContentLoaded', () => {
  const loginForm = document.getElementById('login-form');
  const loginErr = document.getElementById('login-error');

  loginForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    loginErr.hidden = true;
    const pwd = document.getElementById('admin-password').value;
    const btn = document.getElementById('login-submit-btn');
    btn.disabled = true;
    btn.textContent = 'Athuga...';

    try {
      const res = await fetch('/api/save', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'verify', password: pwd })
      });
      const data = await res.json();
      if (res.ok && data.ok) {
        adminPassword = pwd;
        await enterAdmin(false);
        if (!data.githubConfigured) {
          showStatus('Innskráning tókst! Athugið að enn þarf að bæta við GITHUB_TOKEN á Vercel til að „Vista og birta“ virki.', 'info');
        }
      } else {
        loginErr.hidden = false;
        loginErr.textContent = data.error || 'Rangt lykilorð eða /api/save ekki uppsett.';
      }
    } catch {
      loginErr.hidden = false;
      loginErr.textContent = 'Ekki náðist samband við /api/save (virkar þegar síðan er opin á Vercel). Þú getur notað „Opna í forskoðunarham“ hér til að prófa.';
    } finally {
      btn.disabled = false;
      btn.textContent = 'Skrá inn';
    }
  });

  document.getElementById('local-mode-btn').addEventListener('click', () => {
    enterAdmin(true);
  });
});
