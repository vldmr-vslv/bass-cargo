// Initialize Decap with same-origin OAuth base_url and mirror tariffs across locales before save.
if (window.CMS) {
  window.CMS.init({
    config: {
      backend: {
        base_url: window.location.origin,
      },
    },
  });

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
