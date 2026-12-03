// Generates a full-color finished-dish illustration (SVG) for every recipe, painted from its real ingredients.
// Run:  node scripts/make-dish-art.js
// To use a real photo instead, drop public/img/dishes/<slug>.jpg (or .png/.webp): the server prefers photos over these SVGs.
const fs = require('fs');
const path = require('path');
const { RECIPES, slugify } = require('../seed/recipes');

const OUT = path.join(__dirname, '..', 'public', 'img', 'dishes');
fs.mkdirSync(OUT, { recursive: true });

// ingredient -> [color, shape]
const LOOK = {
  'chicken breast': ['#d9a35b', 'chunk'], 'chicken thighs': ['#c98a45', 'chunk'], beef: ['#8a4b32', 'chunk'], 'ground pork': ['#b0724f', 'crumble'],
  salmon: ['#f08a6b', 'chunk'], shrimp: ['#f4a083', 'curl'], eggs: ['#fff3c4', 'egg'], 'ground turkey': ['#c18f6b', 'crumble'], tofu: ['#f4ecd0', 'chunk'],
  bacon: ['#b5523b', 'stick'], 'black beans': ['#2f2a2a', 'grain'], 'kidney beans': ['#8a2c26', 'grain'], chickpeas: ['#d9b56a', 'grain'], 'red lentils': ['#e0753a', 'grain'],
  broccoli: ['#3f8a3c', 'round'], 'bell pepper': ['#d9402f', 'stick'], asparagus: ['#5aa04a', 'stick'], lemon: ['#f4d03f', 'slice'], lime: ['#8cc63f', 'slice'],
  spinach: ['#2f7d3a', 'leaf'], tomato: ['#d8402f', 'slice'], onion: ['#d9b3d0', 'slice'], avocado: ['#9bbf4a', 'slice'], blueberries: ['#3b4a9a', 'round'],
  potatoes: ['#e3c27a', 'chunk'], 'sweet potato': ['#e8873a', 'chunk'], carrot: ['#f08a2c', 'stick'], 'green onion': ['#6fbf55', 'sprinkle'], lettuce: ['#8fcf6b', 'leaf'],
  basil: ['#2f8f3f', 'leaf'], mushrooms: ['#cbb89a', 'slice'], zucchini: ['#6aa84f', 'slice'], peas: ['#79b94f', 'grain'], cucumber: ['#9ad27a', 'slice'],
  cilantro: ['#3f9a4a', 'sprinkle'], mint: ['#4fb36a', 'leaf'], parsley: ['#3f9a4a', 'sprinkle'], jalapeno: ['#4e9a3a', 'stick'], 'chili pepper': ['#d62d20', 'stick'],
  kimchi: ['#e0502f', 'crumble'], butter: ['#f7e08a', 'chunk'], cheese: ['#f2b632', 'sprinkle'], parmesan: ['#f3e3a0', 'sprinkle'], 'greek yogurt': ['#fbfbf4', 'blob'],
  mozzarella: ['#fffdf0', 'slice'], feta: ['#fbf6e8', 'chunk'], paneer: ['#fbf3dc', 'chunk'], olives: ['#3a3a2a', 'round'], 'green onion ': ['#6fbf55', 'sprinkle']
};
const BASES = new Set(['rice', 'pasta', 'rice noodles', 'rice paper', 'tortillas', 'pita', 'bread', 'grits', 'oats']);

function rng(seed) { let a = [...seed].reduce((h, c) => (h * 31 + c.charCodeAt(0)) >>> 0, 7); return () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
const f = n => Math.round(n * 10) / 10;
const shade = (hex, amt) => '#' + hex.slice(1).match(/../g).map(h => Math.max(0, Math.min(255, parseInt(h, 16) + amt)).toString(16).padStart(2, '0')).join('');

function motif(kind, color, x, y, r, rand) {
  const rot = f(rand() * 360), dark = shade(color, -35), light = shade(color, 35);
  switch (kind) {
    case 'chunk': return `<g transform="translate(${f(x)} ${f(y)}) rotate(${rot})"><rect x="${-r}" y="${-r * .75}" width="${r * 2}" height="${r * 1.5}" rx="${r * .35}" fill="${color}" stroke="${dark}" stroke-width="1.5"/><rect x="${-r * .6}" y="${-r * .4}" width="${r * 1.2}" height="${r * .3}" rx="3" fill="${light}" opacity=".6"/></g>`;
    case 'stick': return `<g transform="translate(${f(x)} ${f(y)}) rotate(${rot})"><rect x="${-r * 1.4}" y="${-r * .3}" width="${r * 2.8}" height="${r * .6}" rx="${r * .3}" fill="${color}" stroke="${dark}" stroke-width="1.2"/></g>`;
    case 'slice': return `<g transform="translate(${f(x)} ${f(y)})"><circle r="${r}" fill="${dark}"/><circle r="${r * .84}" fill="${color}"/><circle r="${r * .4}" fill="${light}" opacity=".55"/><path d="M0 0L${r * .8} 0M0 0L${-r * .4} ${r * .7}M0 0L${-r * .4} ${-r * .7}" stroke="${dark}" stroke-width="1.2" opacity=".5"/></g>`;
    case 'leaf': return `<g transform="translate(${f(x)} ${f(y)}) rotate(${rot})"><path d="M${-r * 1.2} 0Q0 ${-r * 1.1} ${r * 1.2} 0Q0 ${r * 1.1} ${-r * 1.2} 0Z" fill="${color}" stroke="${dark}" stroke-width="1.2"/><path d="M${-r * 1.1} 0L${r * 1.1} 0" stroke="${light}" stroke-width="1.5"/></g>`;
    case 'round': return `<g transform="translate(${f(x)} ${f(y)})"><circle r="${r * .8}" fill="${color}" stroke="${dark}" stroke-width="1.5"/><circle cx="${-r * .25}" cy="${-r * .25}" r="${r * .25}" fill="${light}" opacity=".6"/></g>`;
    case 'curl': return `<g transform="translate(${f(x)} ${f(y)}) rotate(${rot})"><path d="M${-r} ${r * .5}Q${-r} ${-r} ${r * .3} ${-r * .8}Q${r * 1.1} ${-r * .5} ${r * .6} ${r * .4}Q${r * .1} ${-r * .1} ${-r * .3} ${r * .2}Z" fill="${color}" stroke="${dark}" stroke-width="1.5"/></g>`;
    case 'egg': return `<g transform="translate(${f(x)} ${f(y)})"><path d="M${-r} 0Q${-r * 1.1} ${-r * .9} ${-r * .1} ${-r}Q${r * 1.1} ${-r * 1.1} ${r} ${-r * .1}Q${r * 1.2} ${r * .9} ${r * .1} ${r}Q${-r * 1.1} ${r * 1.1} ${-r} 0Z" fill="#fffdf6" stroke="#e4d9b8" stroke-width="1.5"/><circle cx="${-r * .05}" cy="${-r * .05}" r="${r * .42}" fill="#f6b21a"/><circle cx="${-r * .2}" cy="${-r * .2}" r="${r * .12}" fill="#fde28a"/></g>`;
    case 'blob': return `<g transform="translate(${f(x)} ${f(y)})"><ellipse rx="${r * 1.2}" ry="${r}" fill="${color}" stroke="${shade(color, -25)}" stroke-width="1.5"/></g>`;
    case 'crumble': { let s = ''; for (let i = 0; i < 6; i++) s += `<circle cx="${f(x + (rand() - .5) * r * 2.4)}" cy="${f(y + (rand() - .5) * r * 2)}" r="${f(r * (.28 + rand() * .2))}" fill="${i % 2 ? color : dark}"/>`; return s; }
    case 'grain': { let s = ''; for (let i = 0; i < 9; i++) s += `<ellipse cx="${f(x + (rand() - .5) * r * 2.6)}" cy="${f(y + (rand() - .5) * r * 2.2)}" rx="${f(r * .3)}" ry="${f(r * .22)}" fill="${color}" stroke="${dark}" stroke-width=".8" transform="rotate(${f(rand() * 180)} ${f(x)} ${f(y)})"/>`; return s; }
    case 'sprinkle': { let s = ''; for (let i = 0; i < 10; i++) s += `<rect x="${f(x + (rand() - .5) * r * 3)}" y="${f(y + (rand() - .5) * r * 2.6)}" width="${f(r * .5)}" height="${f(r * .18)}" rx="1" fill="${color}" transform="rotate(${f(rand() * 180)} ${f(x)} ${f(y)})"/>`; return s; }
  }
  return '';
}

function riceGrains(cx, cy, rad, rand, color) {
  let s = `<circle cx="${cx}" cy="${cy}" r="${rad}" fill="${color}"/>`;
  for (let i = 0; i < 70; i++) {
    const a = rand() * 6.283, d = Math.sqrt(rand()) * (rad - 6);
    s += `<ellipse cx="${f(cx + Math.cos(a) * d)}" cy="${f(cy + Math.sin(a) * d)}" rx="5" ry="2.2" fill="${shade(color, 12)}" stroke="${shade(color, -22)}" stroke-width=".6" transform="rotate(${f(rand() * 180)} ${f(cx + Math.cos(a) * d)} ${f(cy + Math.sin(a) * d)})"/>`;
  }
  return s;
}

function art(r) {
  const [title, cuisine, , , , , , tone, , ings] = r;
  const slug = slugify(title), rand = rng(slug), names = ings.map(i => i[0]);
  const has = n => names.includes(n);
  const bowl = /soup|stew|curry|dal\b|wot|shakshuka|rice & peas/i.test(title);
  const cx = 200, cy = 118;
  let g = '';

  // table + shadow
  g += `<rect width="400" height="240" fill="${shade(tone, 10)}"/><circle cx="355" cy="30" r="90" fill="${shade(tone, 22)}" opacity=".6"/><circle cx="30" cy="225" r="70" fill="${shade(tone, -14)}" opacity=".35"/>`;
  g += `<ellipse cx="${cx + 4}" cy="${cy + 10}" rx="108" ry="104" fill="#000" opacity=".16"/>`;

  // vessel
  g += `<circle cx="${cx}" cy="${cy}" r="104" fill="${bowl ? '#2d5f6a' : '#ffffff'}"/><circle cx="${cx}" cy="${cy}" r="${bowl ? 96 : 96}" fill="${bowl ? '#3d7886' : '#f1f4f2'}"/>`;
  g += `<circle cx="${cx}" cy="${cy}" r="${bowl ? 84 : 78}" fill="${bowl ? '#f7f2e9' : '#ffffff'}"/>`;

  // base layer
  const inner = bowl ? 80 : 74;
  let baseColor = null;
  if (bowl) {
    const liquid = has('coconut milk') && (has('red curry paste') || has('curry powder')) ? '#f0a54a' : has('coconut milk') ? '#f1e6c8' : has('miso paste') ? '#d9b074'
      : has('spinach') ? '#6f9d4a' : has('red lentils') ? '#e8a24a' : has('tomato') ? '#cc4a2f' : '#d9a05a';
    g += `<circle cx="${cx}" cy="${cy}" r="${inner}" fill="${liquid}"/><circle cx="${cx}" cy="${cy}" r="${inner}" fill="none" stroke="${shade(liquid, -30)}" stroke-width="2" opacity=".6"/>`;
    for (let i = 0; i < 7; i++) g += `<circle cx="${f(cx + (rand() - .5) * 110)}" cy="${f(cy + (rand() - .5) * 110)}" r="${f(3 + rand() * 4)}" fill="${shade(liquid, 25)}" opacity=".45"/>`;
    if (has('rice') && !has('rice & peas')) g += riceGrains(cx + 40, cy + 38, 30, rand, '#fbf8ef');
  } else if (has('rice') || has('grits')) {
    baseColor = has('grits') ? '#f3e2a4' : (has('tomato paste') ? '#e8793a' : '#fbf8ef');
    const side = ings.length > 4 && !has('tomato paste') && !has('kimchi');
    g += riceGrains(side ? cx - 22 : cx, side ? cy + 12 : cy, side ? 50 : inner - 8, rand, baseColor);
  } else if (has('pasta') || has('rice noodles')) {
    baseColor = '#f2d27c'; g += `<circle cx="${cx}" cy="${cy}" r="${inner - 10}" fill="${shade(baseColor, 10)}" opacity=".5"/>`;
    for (let i = 0; i < 26; i++) { const a = i * .55, rr = 8 + i * 2.3; g += `<path d="M${f(cx + Math.cos(a) * rr)} ${f(cy + Math.sin(a) * rr)}A${f(rr + 4)} ${f(rr + 4)} 0 0 1 ${f(cx + Math.cos(a + .9) * (rr + 3))} ${f(cy + Math.sin(a + .9) * (rr + 3))}" stroke="${i % 2 ? baseColor : shade(baseColor, -22)}" stroke-width="5" fill="none" stroke-linecap="round"/>`; }
  } else if (has('tortillas')) {
    for (let i = 0; i < 3; i++) g += `<circle cx="${cx + (i - 1) * 30}" cy="${cy + (i % 2 ? 12 : -12)}" r="46" fill="#e9c98a" stroke="#c9a362" stroke-width="2"/><circle cx="${cx + (i - 1) * 30 - 10}" cy="${cy + (i % 2 ? 12 : -12) - 10}" r="3" fill="#b88945" opacity=".5"/>`;
  } else if (has('pita') || has('bread')) {
    for (let i = 0; i < 3; i++) g += `<path d="M${cx - 60 + i * 38} ${cy + 55}L${cx - 22 + i * 38} ${cy - 55}A60 60 0 0 1 ${cx + 30 + i * 38} ${cy - 45}Z" fill="${has('pita') ? '#eecb8b' : '#e0b673'}" stroke="#bf9250" stroke-width="2" transform="rotate(${-16 + i * 16} ${cx} ${cy})"/>`;
  } else if (has('rice paper')) {
    for (let i = 0; i < 3; i++) g += `<g transform="rotate(${-14 + i * 14} ${cx} ${cy + (i - 1) * 40}) translate(${cx - 62} ${cy - 18 + (i - 1) * 40})"><rect width="124" height="36" rx="18" fill="#f4f1e6" stroke="#d6d0bc" stroke-width="2" opacity=".95"/><rect x="12" y="8" width="26" height="20" rx="8" fill="#f4a083" opacity=".8"/><rect x="48" y="8" width="26" height="20" rx="8" fill="#8fcf6b" opacity=".85"/><rect x="84" y="8" width="26" height="20" rx="8" fill="#f08a2c" opacity=".8"/></g>`;
  }

  // toppings
  const tops = ings.filter(([n, , , st]) => !st && !BASES.has(n) && LOOK[n]).slice(0, 6);
  const spreadR = bowl ? 52 : 48;
  tops.forEach(([n], k) => {
    const [color, kind] = LOOK[n];
    const count = ['sprinkle', 'crumble', 'grain'].includes(kind) ? 2 : (kind === 'slice' || kind === 'stick' || kind === 'chunk' || kind === 'leaf') ? 3 : 2;
    for (let c = 0; c < count; c++) {
      const a = (k / tops.length) * 6.283 + c * 1.9 + rand() * .6, d = 14 + rand() * spreadR;
      const x = cx + Math.cos(a) * d, y = cy + Math.sin(a) * d;
      g += motif(kind, color, x, y, kind === 'slice' ? 15 + rand() * 4 : 12 + rand() * 4, rand);
    }
  });
  // herb garnish
  if (has('basil') || has('cilantro') || has('parsley') || has('mint')) g += motif('leaf', '#2f8f3f', cx - 6, cy - 6, 11, rand) + motif('leaf', '#3f9a4a', cx + 8, cy + 2, 10, rand);

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 240" role="img" aria-label="Illustration of ${title.replace(/&/g, 'and').replace(/</g, '')}, a ${cuisine} dish">${g}</svg>`;
}

let n = 0;
for (const r of RECIPES) { fs.writeFileSync(path.join(OUT, slugify(r[0]) + '.svg'), art(r)); n++; }
console.log(`wrote ${n} dish illustrations to ${OUT}`);
