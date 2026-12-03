const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const { spawn } = require('child_process');
const express = require('express');
const session = require('express-session');
const bcrypt = require('bcryptjs');
const db = require('./db');
const { CUISINES, slugify } = require('./seed/recipes');

const app = express();
const PORT = process.env.PORT || 3000;

// ---------------------------------------------------------------- config
const ANTHROPIC_BASE = process.env.ANTHROPIC_BASE_URL || 'https://api.anthropic.com';
const ANTHROPIC_MODEL = process.env.ANTHROPIC_MODEL || 'claude-sonnet-5-5';
const JAVA_PORT = process.env.JAVA_MATCHER_PORT || 8081;
let javaUrl = process.env.JAVA_MATCHER_URL || `http://127.0.0.1:${JAVA_PORT}`;

const GOALS = ['balanced', 'high-protein', 'low-carb', 'weight-loss', 'muscle-gain'];
const CATEGORIES = ['Proteins', 'Produce', 'Dairy', 'Pantry', 'Spices'];
const AVOID_OPTIONS = [
  { value: 'vegetarian', label: 'Vegetarian' }, { value: 'vegan', label: 'Vegan' }, { value: 'no-pork', label: 'No pork (halal-friendly)' },
  { value: 'no-beef', label: 'No beef' }, { value: 'no-shellfish', label: 'No shellfish' }
];

// ---------------------------------------------------------------- middleware
// Photo uploads need a larger body than the global limit, so this parser must come first.
app.use('/api/vision', express.json({ limit: '9mb' }));
app.use(express.json({ limit: '50kb' }));

// Session cookie has NO maxAge/expires, so the browser drops it when it closes.
app.use(session({
  name: 'pantry.sid',
  secret: process.env.SESSION_SECRET || crypto.randomBytes(32).toString('hex'),
  resave: false, saveUninitialized: false,
  cookie: { httpOnly: true, sameSite: 'lax' }
}));

// ---------------------------------------------------------------- helpers
const clean = v => (typeof v === 'string' ? v.trim() : '');
const csv = arr => arr.join(',');
const unCsv = s => (s ? s.split(',').filter(Boolean) : []);
const pickList = (input, allowed) => [...new Set((Array.isArray(input) ? input : []).filter(x => allowed.includes(x)))];

const publicUser = u => ({
  id: u.id, name: u.name, email: u.email, goal: u.goal, calorie_target: u.calorie_target,
  cuisines: unCsv(u.cuisines), avoid: unCsv(u.avoid), story: u.story
});

function requireLoginPage(req, res, next) {
  if (req.session.userId) return next();
  res.redirect('/login?next=' + encodeURIComponent(req.path));
}
function requireLoginApi(req, res, next) {
  if (req.session.userId) return next();
  res.status(401).json({ error: 'Please log in first.' });
}

// ---------------------------------------------------------------- pages
const pub = p => path.join(__dirname, 'public', p);
const priv = p => path.join(__dirname, 'views', p);
app.get('/', (req, res) => res.sendFile(pub('index.html')));
app.get('/about', (req, res) => res.sendFile(pub('about.html')));
app.get('/features', (req, res) => res.sendFile(pub('features.html')));
app.get('/login', (req, res) => req.session.userId ? res.redirect('/pantry') : res.sendFile(pub('login.html')));
app.get('/register', (req, res) => req.session.userId ? res.redirect('/pantry') : res.sendFile(pub('register.html')));
// members-only pages live in views/ so they cannot be fetched as static files
app.get('/pantry', requireLoginPage, (req, res) => res.sendFile(priv('pantry.html')));
app.get('/recipes', requireLoginPage, (req, res) => res.sendFile(priv('recipes.html')));
app.get('/profile', requireLoginPage, (req, res) => res.sendFile(priv('profile.html')));
app.use('/css', express.static(pub('css')));
app.use('/js', express.static(pub('js')));
app.use('/img', express.static(pub('img'), { maxAge: '1h' }));

// ---------------------------------------------------------------- public metadata
app.get('/api/meta', (req, res) => res.json({ cuisines: CUISINES, avoid_options: AVOID_OPTIONS, goals: GOALS }));

app.get('/api/ingredients', (req, res) => {
  res.json({ ingredients: db.prepare('SELECT name, category FROM ingredients ORDER BY category, name').all(), categories: CATEGORIES });
});

// ---------------------------------------------------------------- auth
function validateProfileFields(body) {
  const cuisines = pickList(body.cuisines, CUISINES);
  const avoid = pickList(body.avoid, AVOID_OPTIONS.map(a => a.value));
  const story = clean(body.story).slice(0, 240);
  return { cuisines, avoid, story };
}

app.post('/api/register', (req, res) => {
  const name = clean(req.body.name), email = clean(req.body.email).toLowerCase(), password = req.body.password || '';
  if (name.length < 2 || name.length > 60) return res.status(400).json({ error: 'Enter your name (2 to 60 characters).' });
  if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) return res.status(400).json({ error: 'Enter a valid email address.' });
  if (password.length < 8) return res.status(400).json({ error: 'Use a password with at least 8 characters.' });
  if (db.prepare('SELECT 1 FROM users WHERE email = ?').get(email)) return res.status(409).json({ error: 'That email already has an account. Try logging in.' });

  const { cuisines, avoid, story } = validateProfileFields(req.body);
  const id = db.prepare('INSERT INTO users (name, email, password_hash, cuisines, avoid, story) VALUES (?,?,?,?,?,?)')
    .run(name, email, bcrypt.hashSync(password, 10), csv(cuisines), csv(avoid), story).lastInsertRowid;
  req.session.regenerate(err => {
    if (err) return res.status(500).json({ error: 'Could not start your session.' });
    req.session.userId = Number(id);
    res.status(201).json({ user: publicUser(db.prepare('SELECT * FROM users WHERE id = ?').get(id)) });
  });
});

app.post('/api/login', (req, res) => {
  const email = clean(req.body.email).toLowerCase(), password = req.body.password || '';
  const user = db.prepare('SELECT * FROM users WHERE email = ?').get(email);
  if (!user || !bcrypt.compareSync(password, user.password_hash)) return res.status(401).json({ error: 'Email or password is incorrect.' });
  req.session.regenerate(err => {
    if (err) return res.status(500).json({ error: 'Could not start your session.' });
    req.session.userId = user.id;
    res.json({ user: publicUser(user) });
  });
});

app.post('/api/logout', (req, res) => {
  req.session.destroy(() => { res.clearCookie('pantry.sid'); res.json({ ok: true }); });
});

// Plain "Log out" link: ends the session, clears the cookie, and returns to the home page.
app.get('/logout', (req, res) => {
  req.session.destroy(() => { res.clearCookie('pantry.sid'); res.redirect('/'); });
});

app.get('/api/me', (req, res) => {
  if (!req.session.userId) return res.json({ user: null });
  const user = db.prepare('SELECT * FROM users WHERE id = ?').get(req.session.userId);
  res.json({ user: user ? publicUser(user) : null });
});

// ---------------------------------------------------------------- profile (update / delete)
app.put('/api/profile', requireLoginApi, (req, res) => {
  const name = clean(req.body.name), goal = clean(req.body.goal), cal = parseInt(req.body.calorie_target, 10);
  if (name.length < 2 || name.length > 60) return res.status(400).json({ error: 'Enter your name (2 to 60 characters).' });
  if (!GOALS.includes(goal)) return res.status(400).json({ error: 'Pick one of the listed goals.' });
  if (!(cal >= 800 && cal <= 6000)) return res.status(400).json({ error: 'Calorie target should be between 800 and 6000.' });
  const { cuisines, avoid, story } = validateProfileFields(req.body);
  db.prepare('UPDATE users SET name=?, goal=?, calorie_target=?, cuisines=?, avoid=?, story=? WHERE id=?')
    .run(name, goal, cal, csv(cuisines), csv(avoid), story, req.session.userId);
  res.json({ user: publicUser(db.prepare('SELECT * FROM users WHERE id = ?').get(req.session.userId)) });
});

app.delete('/api/profile', requireLoginApi, (req, res) => {
  const user = db.prepare('SELECT * FROM users WHERE id = ?').get(req.session.userId);
  if (!bcrypt.compareSync(req.body.password || '', user.password_hash)) return res.status(403).json({ error: 'Password is incorrect, so the account was not deleted.' });
  db.prepare('DELETE FROM users WHERE id = ?').run(user.id);
  req.session.destroy(() => { res.clearCookie('pantry.sid'); res.json({ ok: true }); });
});

// ---------------------------------------------------------------- pantry CRUD
function readPantryBody(body) {
  const name = clean(body.name).toLowerCase(), category = clean(body.category), quantity = Number(body.quantity);
  const unit = clean(body.unit).slice(0, 20), expires_on = clean(body.expires_on) || null, notes = clean(body.notes).slice(0, 200);
  if (!name || name.length > 60) return { error: 'Enter an ingredient name (up to 60 characters).' };
  if (!CATEGORIES.includes(category)) return { error: 'Choose a category.' };
  if (!(quantity > 0 && quantity < 100000)) return { error: 'Quantity must be greater than 0.' };
  if (expires_on && !/^\d{4}-\d{2}-\d{2}$/.test(expires_on)) return { error: 'Use a valid expiry date.' };
  return { value: { name, category, quantity, unit, expires_on, notes } };
}
const dupMsg = name => `"${name}" is already on your board. Edit it instead.`;

app.get('/api/pantry', requireLoginApi, (req, res) => {                                   // READ
  res.json({ items: db.prepare('SELECT * FROM pantry_items WHERE user_id = ? ORDER BY category, name').all(req.session.userId) });
});

app.post('/api/pantry', requireLoginApi, (req, res) => {                                  // CREATE
  const { error, value: v } = readPantryBody(req.body);
  if (error) return res.status(400).json({ error });
  try {
    const id = db.prepare('INSERT INTO pantry_items (user_id, name, category, quantity, unit, expires_on, notes) VALUES (?,?,?,?,?,?,?)')
      .run(req.session.userId, v.name, v.category, v.quantity, v.unit, v.expires_on, v.notes).lastInsertRowid;
    res.status(201).json({ item: db.prepare('SELECT * FROM pantry_items WHERE id = ?').get(id) });
  } catch (e) {
    if (String(e.message).includes('UNIQUE')) return res.status(409).json({ error: dupMsg(v.name) });
    throw e;
  }
});

// Add several at once (used after reviewing photo-detected ingredients). Skips ones already on the board.
app.post('/api/pantry/bulk', requireLoginApi, (req, res) => {
  const list = Array.isArray(req.body.items) ? req.body.items.slice(0, 40) : [];
  const ins = db.prepare('INSERT OR IGNORE INTO pantry_items (user_id, name, category, quantity, unit) VALUES (?,?,?,?,?)');
  let added = 0, skipped = 0;
  db.transaction(() => {
    for (const it of list) {
      const name = clean(it.name).toLowerCase(), category = CATEGORIES.includes(it.category) ? it.category : 'Pantry';
      if (!name || name.length > 60) { skipped++; continue; }
      ins.run(req.session.userId, name, category, 1, '').changes ? added++ : skipped++;
    }
  })();
  res.status(201).json({ added, skipped });
});

app.put('/api/pantry/:id', requireLoginApi, (req, res) => {                               // UPDATE
  const { error, value: v } = readPantryBody(req.body);
  if (error) return res.status(400).json({ error });
  try {
    const r = db.prepare('UPDATE pantry_items SET name=?, category=?, quantity=?, unit=?, expires_on=?, notes=? WHERE id=? AND user_id=?')
      .run(v.name, v.category, v.quantity, v.unit, v.expires_on, v.notes, req.params.id, req.session.userId);
    if (!r.changes) return res.status(404).json({ error: 'That item no longer exists.' });
    res.json({ item: db.prepare('SELECT * FROM pantry_items WHERE id = ?').get(req.params.id) });
  } catch (e) {
    if (String(e.message).includes('UNIQUE')) return res.status(409).json({ error: dupMsg(v.name) });
    throw e;
  }
});

app.delete('/api/pantry/:id', requireLoginApi, (req, res) => {                            // DELETE
  const r = db.prepare('DELETE FROM pantry_items WHERE id = ? AND user_id = ?').run(req.params.id, req.session.userId);
  if (!r.changes) return res.status(404).json({ error: 'That item no longer exists.' });
  res.json({ ok: true });
});
app.delete('/api/pantry', requireLoginApi, (req, res) => {
  db.prepare('DELETE FROM pantry_items WHERE user_id = ?').run(req.session.userId);
  res.json({ ok: true });
});

// ---------------------------------------------------------------- heritage staples
// Ingredients used by the recipes of the cuisines this person chose, so their board starts with the foods they grew up with.
app.get('/api/heritage-staples', requireLoginApi, (req, res) => {
  const user = db.prepare('SELECT cuisines FROM users WHERE id = ?').get(req.session.userId);
  const cuisines = unCsv(user.cuisines);
  if (!cuisines.length) return res.json({ cuisines: [], staples: [] });
  const marks = cuisines.map(() => '?').join(',');
  const rows = db.prepare(`
    SELECT DISTINCT i.name, i.category, r.cuisine FROM recipe_ingredients ri
    JOIN recipes r ON r.id = ri.recipe_id JOIN ingredients i ON i.name = ri.name
    WHERE ri.staple = 0 AND r.cuisine IN (${marks}) ORDER BY i.category, i.name`).all(...cuisines);
  const byName = new Map();
  rows.forEach(r => { const e = byName.get(r.name) || { name: r.name, category: r.category, cuisines: [] }; e.cuisines.push(r.cuisine); byName.set(r.name, e); });
  res.json({ cuisines, staples: [...byName.values()] });
});

// ---------------------------------------------------------------- photo -> ingredients (AI vision)
const visionHits = new Map();   // userId -> timestamps, simple rate limit
app.post('/api/vision', requireLoginApi, async (req, res) => {
  const key = process.env.ANTHROPIC_API_KEY;
  if (!key) return res.status(503).json({ error: 'Photo detection is not switched on for this server yet. Set ANTHROPIC_API_KEY and restart (see the README). You can still add ingredients by search or category.' });

  const now = Date.now(), hits = (visionHits.get(req.session.userId) || []).filter(t => now - t < 60000);
  if (hits.length >= 8) return res.status(429).json({ error: 'That is a lot of photos in a minute. Wait a moment and try again.' });
  visionHits.set(req.session.userId, [...hits, now]);

  const m = /^data:(image\/(?:jpeg|png|webp|gif));base64,([A-Za-z0-9+/=]+)$/.exec(req.body.image || '');
  if (!m) return res.status(400).json({ error: 'Upload a JPEG, PNG, WebP, or GIF photo.' });
  if (m[2].length > 6.5 * 1024 * 1024) return res.status(413).json({ error: 'That photo is too large. Try a smaller one.' });

  const catalog = db.prepare('SELECT name, category FROM ingredients').all();
  const prompt = `This is a photo of a fridge, pantry shelf, or kitchen counter. List the distinct food ingredients you can clearly see. ` +
    `Use simple lowercase singular names, and prefer these names when they fit: ${catalog.map(c => c.name).join(', ')}. ` +
    `Skip packaging, brands, drinks, and anything you cannot identify with confidence. Return at most 25 items. ` +
    `Respond with ONLY a JSON array of strings, for example ["tomato","eggs"]. If you see no food, respond with [].`;
  try {
    const r = await fetch(`${ANTHROPIC_BASE}/v1/messages`, {
      method: 'POST',
      headers: { 'content-type': 'application/json', 'x-api-key': key, 'anthropic-version': '2023-06-01' },
      body: JSON.stringify({
        model: ANTHROPIC_MODEL, max_tokens: 600,
        messages: [{ role: 'user', content: [{ type: 'image', source: { type: 'base64', media_type: m[1], data: m[2] } }, { type: 'text', text: prompt }] }]
      }),
      signal: AbortSignal.timeout(30000)
    });
    if (r.status === 401) return res.status(502).json({ error: 'The server\'s ANTHROPIC_API_KEY was rejected. Check the key and restart.' });
    if (!r.ok) return res.status(502).json({ error: 'The vision service could not read that photo. Try again in a moment.' });
    const data = await r.json();
    const text = (data.content || []).filter(b => b.type === 'text').map(b => b.text).join('');
    const arr = JSON.parse((/\[[\s\S]*\]/.exec(text) || ['[]'])[0]);

    const byName = new Map(catalog.map(c => [c.name, c.category]));
    const seen = new Set(), detected = [];
    for (const raw of arr.slice(0, 25)) {
      const n = clean(String(raw)).toLowerCase().slice(0, 60);
      if (!n) continue;
      const variants = [n, n.replace(/ies$/, 'y'), n.replace(/es$/, ''), n.replace(/s$/, '')];
      const hit = variants.find(v => byName.has(v));
      const name = hit || n;
      if (seen.has(name)) continue;
      seen.add(name);
      detected.push({ name, category: hit ? byName.get(hit) : 'Pantry', known: !!hit });
    }
    res.json({ detected });
  } catch (e) {
    console.error('vision error:', e.message);
    res.status(502).json({ error: 'The vision service did not respond. Try again in a moment.' });
  }
});

// ---------------------------------------------------------------- recipes + matching
const PORK = ['bacon', 'ground pork'], BEEF = ['beef'], SHELLFISH = ['shrimp'];
const FISHY = ['salmon', 'shrimp', 'fish sauce'];
const MEAT = ['chicken breast', 'chicken thighs', 'ground turkey', ...PORK, ...BEEF];
const ANIMAL = ['eggs', 'butter', 'cheese', 'cream', 'parmesan', 'greek yogurt', 'mozzarella', 'milk', 'feta', 'paneer', 'honey'];
function dietFlags(names) {
  const any = list => names.some(n => list.includes(n));
  const vegetarian = !any(MEAT) && !any(FISHY);
  return { vegetarian, vegan: vegetarian && !any(ANIMAL), 'no-pork': !any(PORK), 'no-beef': !any(BEEF), 'no-shellfish': !any(SHELLFISH) };
}

function dishImage(title) {
  const slug = slugify(title);
  for (const ext of ['jpg', 'jpeg', 'png', 'webp', 'svg']) {
    if (fs.existsSync(path.join(__dirname, 'public', 'img', 'dishes', `${slug}.${ext}`))) return `/img/dishes/${slug}.${ext}`;
  }
  return null;
}

// Same algorithm as java-matcher/Matcher.java; used automatically if the Java service is not reachable.
function matchInNode(p) {
  const have = new Set(p.pantry), mealTarget = p.calorie_target / 3, out = [];
  for (const r of p.recipes) {
    if (p.max_time && r.total_min > p.max_time) continue;
    const counted = r.ingredients.filter(i => !i.staple);
    const missingNames = counted.filter(i => !have.has(i.name)).map(i => i.name);
    const matched = counted.length - missingNames.length;
    out.push({
      id: r.id, heritage: r.heritage, total_min: r.total_min, matched, needed: counted.length, missing: missingNames.length, missing_names: missingNames,
      score: counted.length ? matched / counted.length : 0,
      calorie_fit: mealTarget > 0 ? Math.max(0, 1 - Math.abs(r.calories - mealTarget) / mealTarget) : 0,
      totals: { calories: r.calories * r.servings, protein: r.protein * r.servings, carbs: r.carbs * r.servings, fat: r.fat * r.servings }
    });
  }
  out.sort((a, b) => b.score - a.score || (b.heritage - a.heritage) || a.missing - b.missing || a.total_min - b.total_min);
  return { engine: 'node', results: out };
}

async function runMatch(payload) {
  try {
    const r = await fetch(`${javaUrl}/match`, { method: 'POST', body: JSON.stringify(payload), signal: AbortSignal.timeout(2000) });
    if (r.ok) return await r.json();
  } catch (e) { /* Java service not running: fall back below */ }
  return matchInNode(payload);
}

app.get('/api/recipes', requireLoginApi, async (req, res) => {
  const user = db.prepare('SELECT * FROM users WHERE id = ?').get(req.session.userId);
  const heritage = new Set(unCsv(user.cuisines)), avoid = unCsv(user.avoid);
  const maxTime = parseInt(req.query.max_time, 10) || 0;
  const reqServings = Math.min(Math.max(parseInt(req.query.servings, 10) || 0, 0), 20);
  const cuisineFilter = clean(req.query.cuisine);
  const showAll = req.query.show_all === '1';

  const pantry = db.prepare('SELECT name FROM pantry_items WHERE user_id = ?').all(user.id).map(r => r.name);
  const have = new Set(pantry);
  const ingStmt = db.prepare('SELECT name, amount, unit, staple FROM recipe_ingredients WHERE recipe_id = ?');

  let hidden = 0;
  const all = [];
  for (const r of db.prepare('SELECT * FROM recipes').all()) {
    const ings = ingStmt.all(r.id);
    const flags = dietFlags(ings.map(i => i.name));
    if (!showAll && avoid.some(a => !flags[a])) { hidden++; continue; }
    if (cuisineFilter === 'heritage' ? !heritage.has(r.cuisine) : (cuisineFilter && cuisineFilter !== 'all' && r.cuisine !== cuisineFilter)) continue;
    all.push({ r, ings, flags });
  }

  const servingsFor = r => reqServings || r.servings;
  const payload = {
    pantry, max_time: maxTime, calorie_target: user.calorie_target,
    recipes: all.map(({ r, ings }) => ({
      id: r.id, heritage: heritage.has(r.cuisine), servings: servingsFor(r), total_min: r.prep_min + r.cook_min,
      calories: r.calories, protein: r.protein, carbs: r.carbs, fat: r.fat,
      ingredients: ings.map(i => ({ name: i.name, staple: !!i.staple }))
    }))
  };
  const match = await runMatch(payload);
  const byId = new Map(all.map(x => [x.r.id, x]));

  const recipes = match.results.map(m => {
    const { r, ings, flags } = byId.get(m.id);
    const sv = servingsFor(r), scale = sv / r.servings;
    return {
      id: r.id, title: r.title, description: r.description, cuisine: r.cuisine, tone: r.tone, image: dishImage(r.title),
      heritage: heritage.has(r.cuisine),
      diet: Object.keys(flags).filter(k => flags[k]),
      prep_min: r.prep_min, cook_min: r.cook_min, total_min: r.prep_min + r.cook_min, servings: sv,
      per_serving: { calories: r.calories, protein: r.protein, carbs: r.carbs, fat: r.fat },
      totals: m.totals, calorie_fit: m.calorie_fit,
      steps: r.steps.split('\n'),
      ingredients: ings.map(i => ({ name: i.name, unit: i.unit, staple: !!i.staple, amount: Math.round(i.amount * scale * 100) / 100, have: i.staple ? true : have.has(i.name) })),
      matched: m.matched, needed: m.needed, missing: m.missing, score: m.score
    };
  });
  res.json({ recipes, pantry_count: have.size, hidden_by_diet: hidden, engine: match.engine, heritage: [...heritage] });
});

// ---------------------------------------------------------------- errors
app.use('/api', (req, res) => res.status(404).json({ error: 'Not found.' }));
app.use((req, res) => res.status(404).sendFile(pub('404.html')));
app.use((err, req, res, next) => {
  console.error(err);
  if (err.type === 'entity.too.large') return res.status(413).json({ error: 'That upload is too large.' });
  if (req.path.startsWith('/api')) return res.status(500).json({ error: 'Something went wrong on the server.' });
  res.status(500).send('Something went wrong.');
});

// ---------------------------------------------------------------- start (and launch the Java matcher if possible)
function startJavaMatcher() {
  if (process.env.JAVA_MATCHER_URL || process.env.DISABLE_JAVA === '1') return;
  const child = spawn('java', [path.join(__dirname, 'java-matcher', 'Matcher.java')], {
    env: { ...process.env, PORT: String(JAVA_PORT) }, stdio: ['ignore', 'pipe', 'pipe']
  });
  child.on('error', () => console.log('Java not found: using the built-in Node matcher instead.'));
  child.stdout.on('data', d => process.stdout.write('[java] ' + d));
  child.stderr.on('data', d => process.stderr.write('[java] ' + d));
  child.on('exit', code => { if (code) console.log(`[java] matcher exited (${code}); falling back to the Node matcher.`); });
  const stop = () => { try { child.kill(); } catch (e) { /* already gone */ } };
  process.on('exit', stop); process.on('SIGINT', () => { stop(); process.exit(0); }); process.on('SIGTERM', () => { stop(); process.exit(0); });
}

app.listen(PORT, () => {
  console.log(`Pantry Pilot running at http://localhost:${PORT}`);
  console.log(process.env.ANTHROPIC_API_KEY ? 'Photo detection: on' : 'Photo detection: off (set ANTHROPIC_API_KEY to enable)');
  startJavaMatcher();
});
