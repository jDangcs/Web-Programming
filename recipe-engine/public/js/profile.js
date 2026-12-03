const $p = id => document.getElementById(id);
document.addEventListener('user-ready', async e => {
  const u = e.detail; if (!u) return;
  const f = $p('profile-form');
  const meta = await api('/api/meta');
  f.elements.name.value = u.name; f.elements.goal.value = u.goal; f.elements.calorie_target.value = u.calorie_target; f.elements.story.value = u.story || '';
  choiceGroup($p('cuisine-choices'), 'cuisines', meta.cuisines, u.cuisines);
  choiceGroup($p('avoid-choices'), 'avoid', meta.avoid_options, u.avoid);
  $p('email').textContent = u.email;

  f.addEventListener('submit', async ev => {
    ev.preventDefault(); hideMessage($p('profile-message'));
    const body = Object.fromEntries(new FormData(f));
    body.cuisines = checked(f, 'cuisines'); body.avoid = checked(f, 'avoid');
    try {
      const { user } = await api('/api/profile', { method: 'PUT', body });
      $p('user-name').textContent = user.name;   // update the header immediately
      showMessage($p('profile-message'), 'Profile saved. Your recipes and pantry shelf now reflect it.', 'ok');
    } catch (err) { showMessage($p('profile-message'), err.message, 'error'); }
  });

  $p('delete-form').addEventListener('submit', async ev => {
    ev.preventDefault();
    if (!confirm('Delete your account and all of your pantry data? This cannot be undone.')) return;
    try {
      await api('/api/profile', { method: 'DELETE', body: { password: ev.target.elements.password.value } });
      window.location.href = '/';
    } catch (err) { showMessage($p('delete-message'), err.message, 'error'); }
  });
});
