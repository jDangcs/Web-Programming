// Recipe matcher: ranked by ingredient overlap, heritage cuisines first among ties
const $r = id => document.getElementById(id);
let showAll = false;

function fmtAmt(i) {
  const n = i.amount, s = Number.isInteger(n) ? String(n) : String(+n.toFixed(2));
  return `${s}${i.unit ? ' ' + i.unit : ''} ${i.name}`;
}
const fmtClock = s => `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;

function card(r) {
  const pct = Math.round(r.score * 100);
  const art = el('div', { class: 'art', style: `background:${r.tone}` },
    r.image ? el('img', { src: r.image, alt: `Finished ${r.title}`, loading: 'lazy' }) : false,
    el('span', { class: 'score' + (pct === 100 ? ' full' : ''), text: pct === 100 ? 'You have everything' : `${r.matched}/${r.needed} ingredients` }),
    r.heritage ? el('span', { class: 'heritage-flag', text: 'From your heritage' }) : false);

  const timerOut = el('output', { text: fmtClock(r.cook_min * 60) });
  let tick = null, left = r.cook_min * 60;
  const timerBtn = el('button', { type: 'button', class: 'btn ghost small', text: 'Start cook timer', onclick: () => {
    if (tick) { clearInterval(tick); tick = null; timerBtn.textContent = 'Resume timer'; return; }
    if (left <= 0) left = r.cook_min * 60;
    timerBtn.textContent = 'Pause timer';
    tick = setInterval(() => {
      left--; timerOut.textContent = fmtClock(Math.max(left, 0));
      if (left <= 0) { clearInterval(tick); tick = null; timerBtn.textContent = 'Restart timer'; timerOut.textContent = 'Done!'; }
    }, 1000);
  } });

  const dietBadge = r.diet.includes('vegan') ? 'Vegan' : r.diet.includes('vegetarian') ? 'Vegetarian' : null;
  return el('article', { class: 'recipe' }, art,
    el('div', { class: 'body' },
      el('h3', { text: r.title }),
      el('div', { class: 'times' },
        el('span', { class: 'badge cuisine', text: r.cuisine }),
        dietBadge ? el('span', { class: 'badge diet', text: dietBadge }) : false,
        el('span', { class: 'badge', text: `Prep ${r.prep_min} min` }),
        el('span', { class: 'badge', text: `Cook ${r.cook_min} min` }),
        el('span', { class: 'badge total', text: `Total ${r.total_min} min` })),
      el('p', { text: r.description }),
      el('div', { class: 'macros', 'aria-label': `Totals for ${r.servings} servings` },
        ...[['calories', 'kcal'], ['protein', 'protein g'], ['carbs', 'carbs g'], ['fat', 'fat g']].map(([k, label]) =>
          el('div', {}, el('b', { text: Math.round(r.totals[k]) }), label))),
      el('p', { class: 'muted', text: `Totals for ${r.servings} serving${r.servings === 1 ? '' : 's'} (${r.per_serving.calories} kcal each). Fits your calorie target: ${Math.round(r.calorie_fit * 100)}%.` }),
      el('ul', { class: 'ing-list' }, r.ingredients.map(i => el('li', { class: i.have ? 'have' : 'miss', text: fmtAmt(i) + (i.staple ? ' (pantry staple)' : '') }))),
      el('details', {}, el('summary', { text: 'Show method' }),
        el('ol', {}, r.steps.map(s => el('li', { text: s }))),
        r.cook_min ? el('div', { class: 'timer' }, timerOut, timerBtn) : false)));
}

async function load() {
  const q = new URLSearchParams();
  const t = $r('max-time').value, s = $r('servings').value, c = $r('cuisine').value;
  if (t) q.set('max_time', t);
  if (s) q.set('servings', s);
  if (c) q.set('cuisine', c);
  if (showAll) q.set('show_all', '1');
  const data = await api('/api/recipes?' + q);
  const grid = $r('recipe-grid');

  $r('summary').textContent = data.pantry_count
    ? `Matching against ${data.pantry_count} ingredient${data.pantry_count === 1 ? '' : 's'} on your board. Best matches come first.`
    : 'Your pantry board is empty, so nothing matches yet.';
  $r('empty-cta').hidden = data.pantry_count > 0;

  const notes = $r('notes'); notes.replaceChildren();
  notes.append(el('span', { class: 'engine', text: data.engine === 'java' ? 'Ranked by the Java matching engine' : 'Ranked by the built-in matcher (start Java to use the Java engine)' }));
  if (data.hidden_by_diet) {
    notes.append(el('span', { text: ` ${data.hidden_by_diet} recipe${data.hidden_by_diet === 1 ? '' : 's'} hidden by your dietary choices. ` }),
      el('button', { type: 'button', class: 'linklike', text: 'Show them anyway', onclick: () => { showAll = true; load(); } }));
  } else if (showAll) {
    notes.append(el('button', { type: 'button', class: 'linklike', text: ' Apply my dietary choices again', onclick: () => { showAll = false; load(); } }));
  }

  if (!data.recipes.length) { grid.replaceChildren(el('div', { class: 'empty' }, el('p', { text: 'No recipes fit those filters. Try a longer time or another cuisine.' }))); return; }
  grid.replaceChildren(...data.recipes.map(card));
}

document.addEventListener('user-ready', async e => {
  const u = e.detail; if (!u) return;
  const meta = await api('/api/meta');
  const sel = $r('cuisine');
  sel.append(el('option', { value: '', text: 'All cuisines' }));
  if (u.cuisines.length) sel.append(el('option', { value: 'heritage', text: 'My heritage cuisines' }));
  meta.cuisines.forEach(c => sel.append(el('option', { value: c, text: c })));

  if (u.cuisines.length) {
    const list = u.cuisines.length > 1 ? u.cuisines.slice(0, -1).join(', ') + ' and ' + u.cuisines.at(-1) : u.cuisines[0];
    $r('welcome').textContent = `Cooking from your ${list} roots. Recipes from those kitchens are marked and ranked first when matches tie.`;
  } else {
    $r('welcome').replaceChildren('Tell us which cuisines feel like home and we will highlight them. ', el('a', { href: '/profile', text: 'Choose cuisines' }), '.');
  }
  if (u.story) { $r('story').textContent = u.story; $r('story').hidden = false; }

  ['max-time', 'servings', 'cuisine'].forEach(id => $r(id).addEventListener('change', load));
  load();
});
