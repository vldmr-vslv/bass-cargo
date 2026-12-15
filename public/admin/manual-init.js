window.CMS_MANUAL_INIT = true;

if (typeof localStorage !== 'undefined') {
  // Default to a single editing column instead of Decap's side-by-side i18n split on first load.
  if (!localStorage.getItem('bass-admin-v1-pane')) {
    localStorage.setItem('cms.right-pane', 'none');
    localStorage.setItem('bass-admin-v1-pane', '1');
  }
  if (typeof document !== 'undefined' && document.documentElement) {
    const savedTheme = localStorage.getItem('bass-admin-theme');
    const initialTheme = savedTheme === 'dark' || savedTheme === 'light' ? savedTheme : 'light';
    document.documentElement.setAttribute('data-theme', initialTheme);
  }
}
