/* ==========================================================================
   Virkni fyrir alþjóðavef Vallaskóla (Erasmus+ og Nordplus)
   ========================================================================== */

document.addEventListener('DOMContentLoaded', () => {
  /* 1. Farsímavalmynd */
  const menuToggle = document.querySelector('[data-menu-toggle]');
  const navLinks = document.querySelector('[data-nav-links]');
  if (menuToggle && navLinks) {
    menuToggle.addEventListener('click', () => {
      const expanded = menuToggle.getAttribute('aria-expanded') === 'true';
      menuToggle.setAttribute('aria-expanded', String(!expanded));
      navLinks.classList.toggle('is-open', !expanded);
    });
  }

  /* 2. Blær Accordion (Fellilistar) */
  document.querySelectorAll('.accordion-trigger').forEach((btn) => {
    btn.addEventListener('click', () => {
      const isExpanded = btn.getAttribute('aria-expanded') === 'true';
      const panelId = btn.getAttribute('aria-controls');
      const panel = panelId ? document.getElementById(panelId) : null;
      btn.setAttribute('aria-expanded', String(!isExpanded));
      if (panel) {
        panel.hidden = isExpanded;
      }
    });
  });

  /* 3. Tímalínusíur á ferdir.html */
  const filterButtons = document.querySelectorAll('[data-filter]');
  const timelineItems = document.querySelectorAll('.timeline-item[data-category]');
  if (filterButtons.length && timelineItems.length) {
    filterButtons.forEach((btn) => {
      btn.addEventListener('click', () => {
        const chosen = btn.getAttribute('data-filter');
        filterButtons.forEach((b) => {
          b.classList.toggle('is-active', b === btn);
          b.setAttribute('aria-pressed', String(b === btn));
        });
        timelineItems.forEach((item) => {
          const cats = (item.getAttribute('data-category') || '').split(' ');
          const match = chosen === 'all' || cats.includes(chosen);
          item.setAttribute('data-hidden', String(!match));
        });
      });
    });
  }

  /* 4. „Hafa samband við skólann“ Modal */
  const modalBackdrop = document.getElementById('contact-modal');
  const openModalBtns = document.querySelectorAll('[data-open-contact]');
  const closeModalBtns = document.querySelectorAll('[data-close-contact]');
  const contactForm = document.getElementById('contact-form');
  const topicSelect = document.getElementById('contact-topic');
  const feedbackBox = document.getElementById('contact-feedback');
  const copyBtn = document.getElementById('copy-message-btn');

  let lastFocused = null;

  function openModal(presetTopic) {
    if (!modalBackdrop) return;
    lastFocused = document.activeElement;
    if (presetTopic && topicSelect) {
      topicSelect.value = presetTopic;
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
    if (lastFocused && typeof lastFocused.focus === 'function') {
      lastFocused.focus();
    }
  }

  openModalBtns.forEach((btn) => {
    btn.addEventListener('click', (e) => {
      e.preventDefault();
      openModal(btn.getAttribute('data-topic') || '');
    });
  });

  closeModalBtns.forEach((btn) => {
    btn.addEventListener('click', closeModal);
  });

  if (modalBackdrop) {
    modalBackdrop.addEventListener('click', (e) => {
      if (e.target === modalBackdrop) closeModal();
    });
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && !modalBackdrop.hidden) closeModal();
    });
  }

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
      const mailtoUrl = `mailto:vallaskoli@vallaskoli.is?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
      window.location.href = mailtoUrl;

      if (feedbackBox) {
        feedbackBox.hidden = false;
        feedbackBox.textContent =
          'Tölvupóstforritið þitt ætti nú að opnast með tilbúnum pósti til vallaskoli@vallaskoli.is. Ef það opnast ekki sjálfkrafa getur þú smellt á „Afrita texta“ hér að neðan.';
      }
    });
  }

  if (copyBtn) {
    copyBtn.addEventListener('click', async () => {
      const { subject, body } = buildEmailPayload();
      const fullText = `Til: vallaskoli@vallaskoli.is\nEfni: ${subject}\n\n${body}`;
      try {
        await navigator.clipboard.writeText(fullText);
        if (feedbackBox) {
          feedbackBox.hidden = false;
          feedbackBox.textContent = 'Textinn var afritaður! Þú getur nú límt hann í tölvupóst til vallaskoli@vallaskoli.is.';
        }
      } catch {
        if (feedbackBox) {
          feedbackBox.hidden = false;
          feedbackBox.textContent = 'Sendu tölvupóst beint á vallaskoli@vallaskoli.is eða hringdu í síma 480 5800.';
        }
      }
    });
  }
});
