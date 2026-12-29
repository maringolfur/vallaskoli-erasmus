/* ==========================================================================
   Virkni og CMS-hleðsla fyrir alþjóðavef Vallaskóla (Erasmus+ og Nordplus)
   Les gögn úr content.json (eða localStorage forskoðun ef ?preview=1)
   ========================================================================== */

let activeSiteEmail = 'vallaskoli@vallaskoli.is';
let activeSitePhone = '480 5800';

function escapeHtml(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function getByPath(obj, path) {
  return path.split('.').reduce((acc, key) => (acc && acc[key] !== undefined ? acc[key] : undefined), obj);
}

function colorCardClass(color) {
  if (['himinn', 'gras', 'jord', 'eldur'].includes(color)) return `card--${color}`;
  return '';
}

function colorTagClass(color) {
  if (['vatn', 'himinn', 'gras', 'jord', 'eldur'].includes(color)) return `tag--${color}`;
  return 'tag--vatn';
}

function showPreviewBanner() {
  if (document.getElementById('cms-preview-banner')) return;
  const bar = document.createElement('div');
  bar.id = 'cms-preview-banner';
  bar.style.cssText =
    'background:#E66565;color:#fff;padding:0.6rem 1.25rem;font-family:var(--font-sans,sans-serif);font-size:0.95rem;display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:0.75rem;position:sticky;top:0;z-index:2000;';
  bar.innerHTML =
    '<strong>Forskoðun virk:</strong> Þú ert að skoða óvistaðar breytingar úr stjórnborðinu.' +
    '<div style="display:flex;gap:0.75rem;">' +
    '<a href="admin.html" style="color:#fff;font-weight:700;text-decoration:underline;">Til baka í stjórnborð</a>' +
    '<a href="' + escapeHtml(window.location.pathname) + '" id="cms-exit-preview" style="color:#fff;text-decoration:underline;">Loka forskoðun</a>' +
    '</div>';
  document.body.prepend(bar);
  const exitLink = document.getElementById('cms-exit-preview');
  if (exitLink) {
    exitLink.addEventListener('click', () => {
      localStorage.removeItem('vallaskoli_preview_content');
    });
  }
}

function hydrateSite(data) {
  if (!data) return;

  if (data.site?.email) activeSiteEmail = data.site.email;
  if (data.site?.phone) activeSitePhone = data.site.phone;

  // 1. Einfaldir textareitir: [data-cms="path.to.field"]
  document.querySelectorAll('[data-cms]').forEach((el) => {
    const val = getByPath(data, el.getAttribute('data-cms'));
    if (typeof val === 'string') {
      el.textContent = val;
    }
  });

  // 2. Hlekkir: [data-cms-href="path.to.url"]
  document.querySelectorAll('[data-cms-href]').forEach((el) => {
    const path = el.getAttribute('data-cms-href');
    const prefix = el.getAttribute('data-cms-href-prefix') || '';
    const val = getByPath(data, path);
    if (typeof val === 'string' && val.trim()) {
      el.setAttribute('href', prefix + val.trim());
    }
  });

  // 3. Lykiltölur á forsíðu
  const statsContainer = document.getElementById('cms-stats');
  if (statsContainer && Array.isArray(data.stats)) {
    statsContainer.innerHTML = data.stats
      .map(
        (s) => `
      <div class="stat-item">
        <div class="stat-item__number">${escapeHtml(s.number)}</div>
        <div class="stat-item__label">${escapeHtml(s.label)}</div>
      </div>`
      )
      .join('');
  }

  // 4. Stefnuyfirlýsing – 4 stoðir
  const pillarsContainer = document.getElementById('cms-pillars');
  if (pillarsContainer && Array.isArray(data.manifesto?.pillars)) {
    pillarsContainer.innerHTML = data.manifesto.pillars
      .map(
        (p) => `
      <div class="card ${colorCardClass(p.color)}">
        <div>
          <span class="tag ${colorTagClass(p.color)}">${escapeHtml(p.badge)}</span>
          <h5>${escapeHtml(p.title)}</h5>
          <p class="p-small">${escapeHtml(p.text)}</p>
        </div>
      </div>`
      )
      .join('');
  }

  // 5. Verkefnakort á forsíðu
  const projectsContainer = document.getElementById('cms-projects');
  if (projectsContainer && Array.isArray(data.projectsSection?.items)) {
    projectsContainer.innerHTML = data.projectsSection.items
      .map((item) => {
        const footerBtn = item.contactTopic
          ? `<button type="button" class="arrow-link" style="background:none;border:none;padding:0;cursor:pointer;" data-open-contact data-topic="${escapeHtml(item.contactTopic)}">${escapeHtml(item.linkLabel || 'Hafa samband →')}</button>`
          : item.linkUrl
          ? `<a class="arrow-link" href="${escapeHtml(item.linkUrl)}">${escapeHtml(item.linkLabel || 'Skoða nánar →')}</a>`
          : '';
        return `
      <article class="card ${colorCardClass(item.color)}">
        <div>
          <span class="tag ${colorTagClass(item.color)}">${escapeHtml(item.tag)}</span>
          <h3>${escapeHtml(item.title)}</h3>
          <p>${escapeHtml(item.description)}</p>
          ${item.meta ? `<p class="p-small"><strong>${escapeHtml(item.meta)}</strong></p>` : ''}
        </div>
        ${footerBtn ? `<div class="card__footer">${footerBtn}</div>` : ''}
      </article>`;
      })
      .join('');
  }

  // 6. Umsóknarskref (Blær Steps)
  const stepsContainer = document.getElementById('cms-steps');
  if (stepsContainer && Array.isArray(data.parents?.steps)) {
    stepsContainer.innerHTML = data.parents.steps
      .map(
        (step, idx) => `
      <div class="step-card">
        <span class="step-card__num">${idx + 1}</span>
        <h5>${escapeHtml(step.title)}</h5>
        <p class="p-small">${escapeHtml(step.text)}</p>
      </div>`
      )
      .join('');
  }

  // 7. Algengar spurningar / Krítería (Blær Accordion)
  const faqContainer = document.getElementById('cms-faqs');
  if (faqContainer && Array.isArray(data.parents?.faqs)) {
    faqContainer.innerHTML = data.parents.faqs
      .map((faq, idx) => {
        const open = idx === 0;
        const bulletsHtml =
          Array.isArray(faq.bullets) && faq.bullets.length
            ? `<ul class="check-list">${faq.bullets.map((b) => `<li>${escapeHtml(b)}</li>`).join('')}</ul>`
            : '';
        return `
      <div class="accordion-item">
        <button class="accordion-trigger" type="button" aria-expanded="${open ? 'true' : 'false'}" aria-controls="faq-${idx + 1}">
          <span>${escapeHtml(faq.question)}</span>
          <span class="accordion-icon" aria-hidden="true">+</span>
        </button>
        <div id="faq-${idx + 1}" class="accordion-panel" ${open ? '' : 'hidden'}>
          <p>${escapeHtml(faq.answer)}</p>
          ${bulletsHtml}
        </div>
      </div>`;
      })
      .join('');
  }

  // 8. Erasmus+ teymi Vallaskóla
  const teamContainer = document.getElementById('cms-team-members');
  if (teamContainer && Array.isArray(data.team?.members)) {
    teamContainer.innerHTML = data.team.members
      .map((name) => `<span class="team-pill">${escapeHtml(name)}</span>`)
      .join('');
  }

  // 9. Efnisflokkar í „Hafa samband“ glugga
  const topicSelect = document.getElementById('contact-topic');
  if (topicSelect && Array.isArray(data.contact?.topics)) {
    topicSelect.innerHTML = data.contact.topics
      .map((t) => `<option value="${escapeHtml(t)}">${escapeHtml(t)}</option>`)
      .join('');
  }

  // 10. Tímalína á ferdir.html
  const timelineContainer = document.getElementById('cms-timeline');
  if (timelineContainer && Array.isArray(data.tripsPage?.timeline)) {
    timelineContainer.innerHTML = data.tripsPage.timeline
      .map((item) => {
        const cats = Array.isArray(item.categories) ? item.categories.join(' ') : '';
        const badges = Array.isArray(item.badges)
          ? item.badges
              .map((b) => `<span class="tag ${colorTagClass(b.color)}" style="margin:0;">${escapeHtml(b.label)}</span>`)
              .join(' ')
          : '';
        const paras = Array.isArray(item.paragraphs)
          ? item.paragraphs.map((p) => `<p>${escapeHtml(p)}</p>`).join('')
          : '';
        const bullets =
          Array.isArray(item.bullets) && item.bullets.length
            ? `<ul class="check-list">${item.bullets.map((b) => `<li>${escapeHtml(b)}</li>`).join('')}</ul>`
            : '';
        return `
      <article class="timeline-item" data-category="${escapeHtml(cats)}">
        <div class="timeline-item__top">
          <span class="timeline-year">${escapeHtml(item.year)}</span>
          <div style="display:flex;flex-wrap:wrap;gap:0.4rem;">${badges}</div>
        </div>
        <h3>${escapeHtml(item.title)}</h3>
        ${paras}
        ${bullets}
      </article>`;
      })
      .join('');
  }

  // 11. AISERA kort á ferdir.html
  const aiseraContainer = document.getElementById('cms-aisera-cards');
  if (aiseraContainer && Array.isArray(data.tripsPage?.aisera?.cards)) {
    aiseraContainer.innerHTML = data.tripsPage.aisera.cards
      .map(
        (c) => `
      <div class="card ${colorCardClass(c.color)}">
        <div>
          <span class="tag ${colorTagClass(c.color)}">${escapeHtml(c.tag)}</span>
          <h4>${escapeHtml(c.title)}</h4>
          <p class="p-small">${escapeHtml(c.text)}</p>
        </div>
      </div>`
      )
      .join('');
  }

  // 12. Lönd á ferdir.html
  const countriesContainer = document.getElementById('cms-countries');
  if (countriesContainer && Array.isArray(data.tripsPage?.countries)) {
    countriesContainer.innerHTML = data.tripsPage.countries
      .map(
        (region) => `
      <div class="card ${colorCardClass(region.color)}">
        <div>
          <span class="tag ${colorTagClass(region.color)}">${escapeHtml(region.regionTag)}</span>
          <h4>${escapeHtml(region.title)}</h4>
          <ul class="check-list">
            ${(region.list || []).map((c) => `<li>${escapeHtml(c)}</li>`).join('')}
          </ul>
        </div>
      </div>`
      )
      .join('');
  }
}

function bindInteractiveUI() {
  /* 1. Farsímavalmynd */
  const menuToggle = document.querySelector('[data-menu-toggle]');
  const navLinks = document.querySelector('[data-nav-links]');
  if (menuToggle && navLinks && !menuToggle.dataset.bound) {
    menuToggle.dataset.bound = '1';
    menuToggle.addEventListener('click', () => {
      const expanded = menuToggle.getAttribute('aria-expanded') === 'true';
      menuToggle.setAttribute('aria-expanded', String(!expanded));
      navLinks.classList.toggle('is-open', !expanded);
    });
  }

  /* 2. Blær Accordion (event delegation svo dýnamísk atriði virki alltaf) */
  document.addEventListener('click', (e) => {
    const btn = e.target.closest('.accordion-trigger');
    if (!btn) return;
    const isExpanded = btn.getAttribute('aria-expanded') === 'true';
    const panelId = btn.getAttribute('aria-controls');
    const panel = panelId ? document.getElementById(panelId) : null;
    btn.setAttribute('aria-expanded', String(!isExpanded));
    if (panel) panel.hidden = isExpanded;
  });

  /* 3. Tímalínusíur á ferdir.html */
  const filterBar = document.querySelector('.filter-bar');
  if (filterBar && !filterBar.dataset.bound) {
    filterBar.dataset.bound = '1';
    filterBar.addEventListener('click', (e) => {
      const btn = e.target.closest('[data-filter]');
      if (!btn) return;
      const chosen = btn.getAttribute('data-filter');
      filterBar.querySelectorAll('[data-filter]').forEach((b) => {
        b.classList.toggle('is-active', b === btn);
        b.setAttribute('aria-pressed', String(b === btn));
      });
      document.querySelectorAll('.timeline-item[data-category]').forEach((item) => {
        const cats = (item.getAttribute('data-category') || '').split(' ');
        const match = chosen === 'all' || cats.includes(chosen);
        item.setAttribute('data-hidden', String(!match));
      });
    });
  }

  /* 4. „Hafa samband við skólann“ Modal (event delegation) */
  const modalBackdrop = document.getElementById('contact-modal');
  const contactForm = document.getElementById('contact-form');
  const topicSelect = document.getElementById('contact-topic');
  const feedbackBox = document.getElementById('contact-feedback');
  const copyBtn = document.getElementById('copy-message-btn');
  let lastFocused = null;

  function openModal(presetTopic) {
    if (!modalBackdrop) return;
    lastFocused = document.activeElement;
    if (presetTopic && topicSelect) {
      const optExists = Array.from(topicSelect.options).some((o) => o.value === presetTopic);
      if (optExists) topicSelect.value = presetTopic;
    }
    modalBackdrop.hidden = false;
    document.body.style.overflow = 'hidden';
    const firstInput = modalBackdrop.querySelector('select, input, textarea');
    if (firstInput) firstInput.focus();
  }

  function closeModal() {
    if (!modalBackdrop) return;
    modalBackdrop.hidden = true;
    document.body.style.overflow = '';
    if (lastFocused && typeof lastFocused.focus === 'function') lastFocused.focus();
  }

  document.addEventListener('click', (e) => {
    const opener = e.target.closest('[data-open-contact]');
    if (opener) {
      e.preventDefault();
      openModal(opener.getAttribute('data-topic') || '');
      return;
    }
    if (e.target.closest('[data-close-contact]') || e.target === modalBackdrop) {
      closeModal();
    }
  });

  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && modalBackdrop && !modalBackdrop.hidden) closeModal();
  });

  function buildEmailPayload() {
    const topic = document.getElementById('contact-topic')?.value || 'Fyrirspurn um Erasmus+ og Nordplus';
    const name = document.getElementById('contact-name')?.value.trim() || '';
    const email = document.getElementById('contact-email')?.value.trim() || '';
    const role = document.getElementById('contact-role')?.value || '';
    const message = document.getElementById('contact-message')?.value.trim() || '';

    const subject = `Alþjóðastarf Vallaskóla: ${topic}`;
    const bodyLines = [
      'Góðan daginn Erasmus+ teymi Vallaskóla,',
      '',
      `Efni: ${topic}`,
      name ? `Nafn: ${name}` : '',
      role ? `Tengsl: ${role}` : '',
      email ? `Netfang: ${email}` : '',
      '',
      'Skilaboð:',
      message || '(Engin viðbótarskilaboð)'
    ].filter((line, idx, arr) => !(line === '' && arr[idx - 1] === ''));

    return { subject, body: bodyLines.join('\n') };
  }

  if (contactForm) {
    contactForm.addEventListener('submit', (e) => {
      e.preventDefault();
      const { subject, body } = buildEmailPayload();
      const mailtoUrl = `mailto:${encodeURIComponent(activeSiteEmail)}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
      window.location.href = mailtoUrl;

      if (feedbackBox) {
        feedbackBox.hidden = false;
        feedbackBox.textContent = `Tölvupóstforritið þitt ætti nú að opnast með tilbúnum pósti til ${activeSiteEmail}. Ef það opnast ekki sjálfkrafa getur þú smellt á „Afrita texta“ hér að neðan.`;
      }
    });
  }

  if (copyBtn) {
    copyBtn.addEventListener('click', async () => {
      const { subject, body } = buildEmailPayload();
      const fullText = `Til: ${activeSiteEmail}\nEfni: ${subject}\n\n${body}`;
      try {
        await navigator.clipboard.writeText(fullText);
        if (feedbackBox) {
          feedbackBox.hidden = false;
          feedbackBox.textContent = `Textinn var afritaður! Þú getur nú límt hann í tölvupóst til ${activeSiteEmail}.`;
        }
      } catch {
        if (feedbackBox) {
          feedbackBox.hidden = false;
          feedbackBox.textContent = `Sendu tölvupóst beint á ${activeSiteEmail} eða hringdu í síma ${activeSitePhone}.`;
        }
      }
    });
  }
}

async function initCms() {
  bindInteractiveUI();

  const params = new URLSearchParams(window.location.search);
  if (params.get('preview') === '1') {
    const draft = localStorage.getItem('vallaskoli_preview_content');
    if (draft) {
      try {
        hydrateSite(JSON.parse(draft));
        showPreviewBanner();
        return;
      } catch {
        // falla niður á content.json
      }
    }
  }

  try {
    const res = await fetch(`content.json?v=${Date.now()}`, { cache: 'no-store' });
    if (res.ok) {
      const data = await res.json();
      hydrateSite(data);
    }
  } catch {
    // Ef síðan er opnuð án vefþjóns (file://) birtist kyrrstæða HTML-efnið áfram óbreytt
  }
}

document.addEventListener('DOMContentLoaded', initCms);
