// Pantry board: create, read, update, delete
let catalog = [], categories = [], items = [], activeCat = 'Proteins', heritage = { cuisines: [], staples: [] };
const HERITAGE_TAB = 'My heritage';

const $ = id => document.getElementById(id);
const todayStr = () => new Date().toISOString().slice(0, 10);
const daysUntil = d => Math.round((new Date(d + 'T00:00:00') - new Date(todayStr() + 'T00:00:00')) / 86400000);
const fmtQty = i => `${Number(i.quantity)}${i.unit ? ' ' + i.unit : ''}`;

async function refresh() {
  items = (await api('/api/pantry')).items;
  renderBoard();
  renderChips();
}

/* ---------- category board (click to add) ---------- */
function renderTabs() {
  const tabs = $('cat-tabs');
  tabs.replaceChildren(...[...categories, HERITAGE_TAB].map(c => el('button', {
    type: 'button', role: 'tab', 'aria-selected': c === activeCat, text: c,
    onclick: () => { activeCat = c; renderTabs(); renderChips(); }
  })));
}
async function quickAdd(c) {
  try { await api('/api/pantry', { method: 'POST', body: { name: c.name, category: c.category, quantity: 1, unit: '' } }); await refresh(); toast(`Added ${c.name}.`, 'ok'); }
  catch (e) { toast(e.message, 'error'); }
}
function renderChips() {
  const have = new Set(items.map(i => i.name));
  const box = $('cat-chips'), note = $('cat-note');
  let list;
  if (activeCat === HERITAGE_TAB) {
    if (!heritage.cuisines.length) {
      note.replaceChildren('Pick the cuisines that feel like home and this shelf fills with the foods you cook. ', el('a', { href: '/profile', text: 'Choose cuisines' }), '.');
      box.replaceChildren(); return;
    }
    note.textContent = `Staples from your ${heritage.cuisines.join(', ')} kitchen${heritage.cuisines.length > 1 ? 's' : ''}.`;
    list = heritage.staples;
  } else { note.textContent = ''; list = catalog.filter(c => c.category === activeCat); }
  box.replaceChildren(...list.map(c => {
    const added = have.has(c.name);
    return el('button', {
      type: 'button', class: 'chip' + (added ? ' added' : ''), text: c.name,
      title: added ? 'Already on your board' : (c.cuisines ? `Used in ${c.cuisines.join(', ')} recipes. Tap to add.` : 'Add to your board'),
      'aria-disabled': added, onclick: () => { if (!have.has(c.name)) quickAdd(c); }
    });
  }));
}

/* ---------- board (read) ---------- */
function renderBoard() {
  const board = $('board');
  $('count').textContent = `${items.length} item${items.length === 1 ? '' : 's'} on your board`;
  $('clear-all').disabled = !items.length;
  if (!items.length) {
    board.replaceChildren(el('div', { class: 'empty' }, el('h3', { text: 'Your board is empty' }),
      el('p', { text: 'Add ingredients with the form, the search bar, or the category buttons. Then head to Recipes to see what you can cook.' })));
    return;
  }
  const groups = categories.map(cat => {
    const rows = items.filter(i => i.category === cat);
    if (!rows.length) return null;
    return el('section', { class: 'cat-group' }, el('h3', { text: `${cat} (${rows.length})` }),
      el('div', { class: 'items' }, rows.map(itemRow)));
  }).filter(Boolean);
  board.replaceChildren(...groups);
}

function itemRow(i) {
  let cls = 'item', note = '';
  if (i.expires_on) {
    const d = daysUntil(i.expires_on);
    if (d < 0) { cls += ' expired'; note = `Expired ${-d} day${d === -1 ? '' : 's'} ago`; }
    else if (d <= 3) { cls += ' soon'; note = d === 0 ? 'Expires today' : `Expires in ${d} day${d === 1 ? '' : 's'}`; }
    else note = `Expires ${i.expires_on}`;
  }
  const meta = [fmtQty(i), note, i.notes].filter(Boolean).join(' | ');
  return el('article', { class: cls },
    el('div', {}, el('div', { class: 'name', text: i.name }), el('div', { class: 'meta', text: meta })),
    el('div', { class: 'actions' },
      el('button', { class: 'btn ghost small', type: 'button', text: 'Edit', 'aria-label': `Edit ${i.name}`, onclick: () => openEdit(i) }),
      el('button', { class: 'btn danger small', type: 'button', text: 'Delete', 'aria-label': `Delete ${i.name}`, onclick: () => remove(i) })));
}

/* ---------- create ---------- */
async function onAdd(e) {
  e.preventDefault();
  const form = e.target, body = Object.fromEntries(new FormData(form));
  try {
    await api('/api/pantry', { method: 'POST', body });
    form.reset(); form.elements.quantity.value = 1;
    await refresh(); toast(`Added ${body.name.toLowerCase()}.`, 'ok');
    form.elements.name.focus();
  } catch (err) { toast(err.message, 'error'); }
}

/* ---------- update ---------- */
let editingId = null;
function openEdit(i) {
  editingId = i.id;
  const f = $('edit-form');
  hideMessage($('edit-message'));
  ['name', 'category', 'quantity', 'unit', 'expires_on', 'notes'].forEach(k => { f.elements[k].value = i[k] ?? ''; });
  $('edit-dialog').showModal();
}
async function onEdit(e) {
  e.preventDefault();
  try {
    await api('/api/pantry/' + editingId, { method: 'PUT', body: Object.fromEntries(new FormData(e.target)) });
    $('edit-dialog').close(); await refresh(); toast('Changes saved.', 'ok');
  } catch (err) { showMessage($('edit-message'), err.message, 'error'); }
}

/* ---------- delete ---------- */
async function remove(i) {
  if (!confirm(`Remove ${i.name} from your board?`)) return;
  try { await api('/api/pantry/' + i.id, { method: 'DELETE' }); await refresh(); toast(`Removed ${i.name}.`, 'ok'); }
  catch (err) { toast(err.message, 'error'); }
}
async function clearAll() {
  if (!confirm('Remove every item from your board? This cannot be undone.')) return;
  await api('/api/pantry', { method: 'DELETE' }); await refresh(); toast('Board cleared.', 'ok');
}

/* ---------- autocomplete ---------- */
function setupSuggest() {
  const input = $('add-name'), list = $('suggest-list'), form = $('add-form');
  let idx = -1, matches = [];
  const close = () => { list.hidden = true; idx = -1; input.setAttribute('aria-expanded', 'false'); };
  const choose = m => { input.value = m.name; form.elements.category.value = m.category; close(); form.elements.quantity.focus(); };
  const paint = () => [...list.children].forEach((li, n) => li.setAttribute('aria-selected', n === idx));
  input.addEventListener('input', () => {
    const q = input.value.trim().toLowerCase();
    const rank = c => (c.name === q ? 0 : c.name.startsWith(q) ? 1 : 2);   // exact match first, then prefix, then contains
    matches = q ? catalog.filter(c => c.name.includes(q)).sort((a, b) => rank(a) - rank(b) || a.name.localeCompare(b.name)).slice(0, 7) : [];
    list.replaceChildren(...matches.map(m => el('li', { role: 'option', onmousedown: ev => { ev.preventDefault(); choose(m); } },
      el('span', { text: m.name }), el('small', { text: m.category }))));
    list.hidden = !matches.length; idx = -1;
    input.setAttribute('aria-expanded', String(!!matches.length));
    const exact = catalog.find(c => c.name === q);
    if (exact) form.elements.category.value = exact.category;
  });
  input.addEventListener('keydown', e => {
    if (list.hidden) return;
    if (e.key === 'ArrowDown') { idx = (idx + 1) % matches.length; paint(); e.preventDefault(); }
    else if (e.key === 'ArrowUp') { idx = (idx - 1 + matches.length) % matches.length; paint(); e.preventDefault(); }
    else if (e.key === 'Enter' && idx >= 0) { choose(matches[idx]); e.preventDefault(); }
    else if (e.key === 'Escape') close();
  });
  input.addEventListener('blur', close);
}

/* ---------- photo -> ingredients ---------- */
let photoData = null, detected = [];
function loadPhoto(file) {
  hideMessage($('photo-message')); $('photo-results').hidden = true; photoData = null;
  if (!file) { $('photo-go').disabled = true; $('photo-preview').hidden = true; return; }
  if (!file.type.startsWith('image/')) { showMessage($('photo-message'), 'Choose an image file.', 'error'); return; }
  const img = new Image();
  img.onload = () => {
    const max = 1280, scale = Math.min(1, max / Math.max(img.width, img.height));
    const c = document.createElement('canvas'); c.width = Math.round(img.width * scale); c.height = Math.round(img.height * scale);
    c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
    photoData = c.toDataURL('image/jpeg', 0.85);       // smaller upload, same detail the model needs
    $('photo-preview').src = photoData; $('photo-preview').hidden = false; $('photo-go').disabled = false;
    URL.revokeObjectURL(img.src);
  };
  img.onerror = () => showMessage($('photo-message'), 'That image could not be read. Try a JPEG or PNG.', 'error');
  img.src = URL.createObjectURL(file);
}
async function findIngredients() {
  const btn = $('photo-go'); btn.disabled = true; btn.textContent = 'Looking at your photo...';
  hideMessage($('photo-message')); $('photo-results').hidden = true;
  try {
    detected = (await api('/api/vision', { method: 'POST', body: { image: photoData } })).detected;
    if (!detected.length) { showMessage($('photo-message'), 'No ingredients found. Try a closer, brighter photo.', 'error'); return; }
    const have = new Set(items.map(i => i.name));
    detected.forEach(d => { d.on = !have.has(d.name); d.have = have.has(d.name); });
    renderDetected(); $('photo-results').hidden = false;
  } catch (e) { showMessage($('photo-message'), e.message, 'error'); }
  finally { btn.disabled = false; btn.textContent = 'Find ingredients'; }
}
function renderDetected() {
  $('photo-chips').replaceChildren(...detected.map(d => el('button', {
    type: 'button', class: 'chip', 'aria-pressed': d.on && !d.have, text: d.have ? `${d.name} (on board)` : d.name, 'aria-disabled': d.have,
    onclick: () => { if (d.have) return; d.on = !d.on; renderDetected(); }
  })));
  const n = detected.filter(d => d.on && !d.have).length;
  $('photo-add').disabled = !n; $('photo-add').textContent = n ? `Add ${n} to my board` : 'Nothing selected';
}
async function addDetected() {
  const chosen = detected.filter(d => d.on && !d.have).map(({ name, category }) => ({ name, category }));
  try {
    const r = await api('/api/pantry/bulk', { method: 'POST', body: { items: chosen } });
    $('photo-results').hidden = true; await refresh(); toast(`Added ${r.added} ingredient${r.added === 1 ? '' : 's'} from your photo.`, 'ok');
  } catch (e) { showMessage($('photo-message'), e.message, 'error'); }
}

/* ---------- toast (inline status line) ---------- */
let toastTimer;
function toast(text, type) {
  const box = $('page-message'); showMessage(box, text, type);
  clearTimeout(toastTimer); toastTimer = setTimeout(() => hideMessage(box), 3500);
}

document.addEventListener('DOMContentLoaded', async () => {
  const data = await api('/api/ingredients');
  catalog = data.ingredients; categories = data.categories;
  $('add-form').addEventListener('submit', onAdd);
  $('edit-form').addEventListener('submit', onEdit);
  $('edit-cancel').addEventListener('click', () => $('edit-dialog').close());
  $('clear-all').addEventListener('click', clearAll);
  $('add-form').elements.expires_on.min = todayStr();
  try { heritage = await api('/api/heritage-staples'); } catch (e) { /* shelf stays empty */ }
  $('photo').addEventListener('change', e => loadPhoto(e.target.files[0]));
  $('photo-go').addEventListener('click', findIngredients);
  $('photo-add').addEventListener('click', addDetected);
  setupSuggest(); renderTabs();
  await refresh();
});
