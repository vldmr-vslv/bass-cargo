(() => {
  const menuBtn = document.querySelector('[data-menu-toggle]');
  const mobileNav = document.querySelector('[data-mobile-nav]');
  if (menuBtn && mobileNav) {
    const closeMenu = () => {
      mobileNav.setAttribute('hidden', '');
      menuBtn.setAttribute('aria-expanded', 'false');
    };
    menuBtn.addEventListener('click', () => {
      const open = menuBtn.getAttribute('aria-expanded') === 'true';
      if (open) closeMenu();
      else {
        mobileNav.removeAttribute('hidden');
        menuBtn.setAttribute('aria-expanded', 'true');
      }
    });
    mobileNav.querySelectorAll('a').forEach((link) => link.addEventListener('click', closeMenu));
  }

  const mapBtn = document.querySelector('[data-map-toggle]');
  const mapStage = document.querySelector('[data-map-stage]');
  const mapPreview = document.querySelector('[data-map-preview]');
  if (mapBtn && mapStage && mapPreview) {
    let loaded = false;
    mapBtn.addEventListener('click', () => {
      if (!loaded) {
        const lat = mapBtn.getAttribute('data-lat') || '41.006838';
        const lng = mapBtn.getAttribute('data-lng') || '28.947543';
        const title = mapBtn.getAttribute('data-map-title') || 'Bass Cargo Istanbul';
        const frame = document.createElement('iframe');
        frame.src = `https://maps.google.com/maps?q=${encodeURIComponent(`${lat},${lng}`)}&z=15&output=embed`;
        frame.title = title;
        frame.loading = 'lazy';
        frame.referrerPolicy = 'no-referrer-when-downgrade';
        mapStage.replaceChildren(frame);
        loaded = true;
      }
      const isVisible = !mapStage.hasAttribute('hidden');
      if (isVisible) {
        mapStage.setAttribute('hidden', '');
        mapPreview.removeAttribute('hidden');
        mapBtn.textContent = mapBtn.getAttribute('data-show-label') || 'Show map';
        mapBtn.setAttribute('aria-expanded', 'false');
      } else {
        mapStage.removeAttribute('hidden');
        mapPreview.setAttribute('hidden', '');
        mapBtn.textContent = mapBtn.getAttribute('data-hide-label') || 'Hide map';
        mapBtn.setAttribute('aria-expanded', 'true');
      }
    });
  }

  document.querySelectorAll('[data-demo-trigger]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const targetId = btn.getAttribute('data-demo-target');
      const box = targetId ? document.getElementById(targetId) : null;
      if (box) box.removeAttribute('hidden');
    });
  });
})();
