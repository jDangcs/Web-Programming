// Shared helpers: API wrapper, header/footer, login state
const api = async (url, opts = {}) => {
  const res = await fetch(url, {
    method: opts.method || 'GET',
    headers: opts.body ? { 'Content-Type': 'application/json' } : undefined,
    body: opts.body ? JSON.stringify(opts.body) : undefined,
    credentials: 'same-origin'
  });
  let data = {};
  try { data = await res.json(); } catch (e) { /* empty body */ }
  if (res.status === 401 && !url.startsWith('/api/login')) {
    window.location.href = '/login?next=' + encodeURIComponent(location.pathname);
    throw new Error('Not logged in');
  }
  if (!res.ok) throw new Error(data.error || 'Request failed.');
  return data;
};

const el = (tag, props = {}, ...kids) => {
  const n = document.createElement(tag);
  for (const [k, v] of Object.entries(props)) {
    if (k === 'class') n.className = v;
    else if (k === 'text') n.textContent = v;
    else if (k.startsWith('on')) n.addEventListener(k.slice(2), v);
    else if (k.startsWith('aria-') && typeof v === 'boolean') n.setAttribute(k, String(v));
    else if (v !== false && v != null) n.setAttribute(k, v === true ? '' : v);
  }
  kids.flat().forEach(k => { if (k !== false && k != null) n.append(k); });   // skip conditional children that are false
  return n;
};

function showMessage(box, text, type = 'error') {
  box.textContent = text;
  box.className = 'message show ' + type;
  box.setAttribute('role', type === 'error' ? 'alert' : 'status');
}
function hideMessage(box) { box.className = 'message'; box.textContent = ''; }

// Renders a group of checkbox "pills" (used for heritage cuisines and dietary needs)
function choiceGroup(container, name, options, selected = []) {
  container.replaceChildren(...options.map(o => {
    const value = typeof o === 'string' ? o : o.value, label = typeof o === 'string' ? o : o.label;
    return el('label', { class: 'check' }, el('input', { type: 'checkbox', name, value, checked: selected.includes(value) }), el('span', { text: label }));
  }));
}
const checked = (root, name) => [...root.querySelectorAll(`input[name="${name}"]:checked`)].map(i => i.value);

async function loadUser() {
  try { return (await api('/api/me')).user; } catch (e) { return null; }
}

function buildHeader(user) {
  const page = document.body.dataset.page;
  const link = (href, label, key) => el('a', { href, text: label, 'aria-current': page === key ? 'page' : false });
  const nav = el('nav', { class: 'nav', id: 'main-nav', 'aria-label': 'Main' },
    link('/', 'Home', 'home'), link('/about', 'About', 'about'), link('/features', 'Features', 'features'));

  if (user) {
    nav.append(link('/pantry', 'My pantry', 'pantry'), link('/recipes', 'Recipes', 'recipes'), link('/profile', 'Profile', 'profile'));
    const chip = el('div', { class: 'user-chip' },
      el('span', { class: 'hello' }, 'Signed in as ', el('strong', { id: 'user-name', text: user.name })),
      el('a', { class: 'btn small', href: '/logout', id: 'logout-link', text: 'Log out' }));
    nav.append(chip);
  } else {
    nav.append(link('/login', 'Log in', 'login'), el('a', { href: '/register', class: 'btn light small', text: 'Sign up' }));
  }

  const toggle = el('button', { class: 'nav-toggle', type: 'button', 'aria-expanded': 'false', 'aria-controls': 'main-nav', text: 'Menu',
    onclick: () => { const open = nav.classList.toggle('open'); toggle.setAttribute('aria-expanded', open); } });

  const header = document.getElementById('site-header');
  header.className = 'site-header';
  header.append(el('div', { class: 'wrap' },
    el('a', { class: 'brand', href: '/' }, el('span', { class: 'brand-dot', 'aria-hidden': 'true' }), 'Pantry Pilot'), toggle, nav));
}

function buildFooter() {
  const f = document.getElementById('site-footer');
  f.className = 'site-footer';
  f.append(el('div', { class: 'wrap' },
    el('p', { text: 'Pantry Pilot: a multimodal recipe engine. Project by John Dang.' }),
    el('p', { text: 'Nutrition values are estimates.' })));
}

async function logout() {
  try { await api('/api/logout', { method: 'POST' }); } catch (e) { /* ignore */ }
  window.location.href = '/';
}

document.addEventListener('DOMContentLoaded', async () => {
  const user = await loadUser();
  window.currentUser = user;
  buildHeader(user);
  buildFooter();
  document.dispatchEvent(new CustomEvent('user-ready', { detail: user }));
});
