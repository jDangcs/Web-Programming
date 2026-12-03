// Home page: live "what could I cook?" demo using the real ingredient catalog + sample recipes
const SAMPLE = [
  { title: 'Chicken & Broccoli Stir-Fry', needs: ['chicken breast', 'broccoli', 'bell pepper', 'garlic', 'soy sauce', 'rice'] },
  { title: 'Spinach & Cheese Omelette', needs: ['eggs', 'spinach', 'tomato', 'cheese', 'onion', 'butter'] },
  { title: 'Black Bean Burrito Bowl', needs: ['black beans', 'rice', 'avocado', 'tomato', 'onion', 'lime', 'cumin'] },
  { title: 'Creamy Tomato Pasta', needs: ['pasta', 'tomato', 'garlic', 'cream', 'parmesan', 'basil'] }
];
const PICKS = ['chicken breast', 'rice', 'garlic', 'tomato', 'eggs', 'spinach', 'cheese', 'onion', 'pasta', 'avocado', 'broccoli', 'soy sauce'];
const picked = new Set(['rice', 'tomato', 'garlic']);

function renderDemo() {
  const list = document.getElementById('demo-results');
  list.replaceChildren();
  if (!picked.size) { list.append(el('li', { class: 'demo-empty', text: 'Tap a few ingredients to see what you could cook.' })); return; }
  const ranked = SAMPLE.map(r => {
    const m = r.needs.filter(n => picked.has(n)).length;
    return { ...r, m, pct: Math.round(m / r.needs.length * 100) };
  }).sort((a, b) => b.pct - a.pct);
  ranked.forEach(r => list.append(el('li', {},
    el('span', { text: r.title }),
    el('span', { class: 'pct', text: `${r.m} of ${r.needs.length} ingredients` }),
    el('div', { class: 'bar', role: 'presentation' }, el('span', { style: `width:${r.pct}%` })))));
}

document.addEventListener('DOMContentLoaded', () => {
  const chips = document.getElementById('demo-chips');
  PICKS.forEach(name => {
    const b = el('button', { type: 'button', class: 'chip', 'aria-pressed': picked.has(name), text: name,
      onclick: () => { picked.has(name) ? picked.delete(name) : picked.add(name); b.setAttribute('aria-pressed', picked.has(name)); renderDemo(); } });
    chips.append(b);
  });
  renderDemo();
});
