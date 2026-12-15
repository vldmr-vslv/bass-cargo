// Initialize Decap with same-origin OAuth base_url and mirror tariffs across locales before save.
if (window.CMS) {
  window.CMS.init({
    config: {
      backend: {
        base_url: window.location.origin,
      },
    },
  });

  if (typeof window.CMS.registerPreviewStyle === 'function') {
    window.CMS.registerPreviewStyle('/admin/preview.css');
  }

  window.CMS.registerEventListener({
    name: 'preSave',
    handler: ({ entry }) => {
      const tariffs = entry.getIn(['data', 'calculator', 'tariffs']);
      if (!tariffs) return entry;
      let next = entry;
      for (const locale of ['tr', 'kk', 'en']) {
        if (next.hasIn(['i18n', locale, 'data', 'calculator'])) {
          next = next.setIn(['i18n', locale, 'data', 'calculator', 'tariffs'], tariffs);
        }
      }
      return next;
    },
  });
}

function mountThemeToggle() {
  if (typeof document === 'undefined' || !document.body) return;
  if (document.querySelector('.bc-theme-switch')) return;

  const root = document.documentElement;
  const btn = document.createElement('button');
  btn.type = 'button';
  btn.className = 'bc-theme-switch';
  btn.innerHTML =
    '<span class="bc-theme-thumb" aria-hidden="true"></span>' +
    '<span class="bc-theme-icon bc-theme-icon--sun" aria-hidden="true">' +
    '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M4.93 19.07l1.41-1.41M17.66 6.34l1.41-1.41"/></svg>' +
    '</span>' +
    '<span class="bc-theme-icon bc-theme-icon--moon" aria-hidden="true">' +
    '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"/></svg>' +
    '</span>';

  const syncPreviewTheme = (theme) => {
    for (const frame of document.querySelectorAll('iframe[class*="PreviewPaneFrame"]')) {
      try {
        const doc = frame.contentDocument;
        if (doc && doc.documentElement) {
          doc.documentElement.setAttribute('data-theme', theme);
        }
      } catch {}
    }
  };

  const apply = (theme) => {
    root.setAttribute('data-theme', theme);
    if (typeof localStorage !== 'undefined') {
      localStorage.setItem('bass-admin-theme', theme);
    }
    const isDark = theme === 'dark';
    btn.setAttribute('aria-pressed', String(isDark));
    btn.setAttribute('aria-label', isDark ? 'Переключить на светлую тему' : 'Переключить на тёмную тему');
    btn.setAttribute('title', isDark ? 'Светлая тема' : 'Тёмная тема');
    syncPreviewTheme(theme);
  };

  const initial = root.getAttribute('data-theme') === 'dark' ? 'dark' : 'light';
  apply(initial);

  btn.addEventListener('click', () => {
    const next = root.getAttribute('data-theme') === 'dark' ? 'light' : 'dark';
    apply(next);
  });

  if (typeof MutationObserver !== 'undefined') {
    const observer = new MutationObserver(() => {
      syncPreviewTheme(root.getAttribute('data-theme') === 'dark' ? 'dark' : 'light');
    });
    observer.observe(document.body, { childList: true, subtree: true });
    document.addEventListener('load', (ev) => {
      if (ev.target && ev.target.tagName === 'IFRAME') {
        syncPreviewTheme(root.getAttribute('data-theme') === 'dark' ? 'dark' : 'light');
      }
    }, true);
  }

  document.body.appendChild(btn);
}

mountThemeToggle();
