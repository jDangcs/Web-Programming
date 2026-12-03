// Login + register forms
document.addEventListener('DOMContentLoaded', () => {
  const form = document.getElementById('auth-form');
  const box = document.getElementById('form-message');
  const mode = form.dataset.mode;
  const params = new URLSearchParams(location.search);
  const next = params.get('next');
  const safeNext = next && next.startsWith('/') && !next.startsWith('//') ? next : '/pantry';
  if (mode === 'register') {
    api('/api/meta').then(m => { choiceGroup(document.getElementById('cuisine-choices'), 'cuisines', m.cuisines); choiceGroup(document.getElementById('avoid-choices'), 'avoid', m.avoid_options); });
  }
  if (mode === 'login' && next) showMessage(box, 'Please log in to view that page.', 'ok');

  form.addEventListener('submit', async e => {
    e.preventDefault();
    hideMessage(box);
    const btn = form.querySelector('button[type=submit]');
    btn.disabled = true;
    const body = Object.fromEntries(new FormData(form));
    if (mode === 'register') { body.cuisines = checked(form, 'cuisines'); body.avoid = checked(form, 'avoid'); }
    try {
      await api(mode === 'login' ? '/api/login' : '/api/register', { method: 'POST', body });
      window.location.href = safeNext;
    } catch (err) {
      showMessage(box, err.message, 'error');
      btn.disabled = false;
    }
  });
});
