// SQLite database: schema, light migrations, and idempotent seed data
const path = require('path');
const fs = require('fs');
const Database = require('better-sqlite3');
const { CATALOG, RECIPES } = require('./seed/recipes');

fs.mkdirSync(path.join(__dirname, 'data'), { recursive: true });
const db = new Database(path.join(__dirname, 'data', 'pantry.db'));
db.pragma('journal_mode = WAL');
db.pragma('foreign_keys = ON');

db.exec(`
CREATE TABLE IF NOT EXISTS users (
  id             INTEGER PRIMARY KEY AUTOINCREMENT,
  name           TEXT NOT NULL,
  email          TEXT NOT NULL UNIQUE,
  password_hash  TEXT NOT NULL,
  goal           TEXT NOT NULL DEFAULT 'balanced',
  calorie_target INTEGER NOT NULL DEFAULT 2000,
  cuisines       TEXT NOT NULL DEFAULT '',   -- heritage cuisines chosen by the user, comma separated
  avoid          TEXT NOT NULL DEFAULT '',   -- dietary needs chosen by the user, comma separated
  story          TEXT NOT NULL DEFAULT '',   -- optional "food story" in the user's own words
  created_at     TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE TABLE IF NOT EXISTS ingredients (
  id INTEGER PRIMARY KEY AUTOINCREMENT, name TEXT NOT NULL UNIQUE, category TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS pantry_items (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  name TEXT NOT NULL, category TEXT NOT NULL, quantity REAL NOT NULL DEFAULT 1, unit TEXT NOT NULL DEFAULT '',
  expires_on TEXT, notes TEXT NOT NULL DEFAULT '', created_at TEXT NOT NULL DEFAULT (datetime('now')),
  UNIQUE (user_id, name)
);
CREATE TABLE IF NOT EXISTS recipes (
  id INTEGER PRIMARY KEY AUTOINCREMENT, title TEXT NOT NULL UNIQUE, description TEXT NOT NULL,
  cuisine TEXT NOT NULL DEFAULT 'American',
  prep_min INTEGER NOT NULL, cook_min INTEGER NOT NULL, servings INTEGER NOT NULL,
  calories INTEGER NOT NULL, protein INTEGER NOT NULL, carbs INTEGER NOT NULL, fat INTEGER NOT NULL,  -- per serving (estimates)
  steps TEXT NOT NULL, tone TEXT NOT NULL DEFAULT '#CFE8DE'
);
CREATE TABLE IF NOT EXISTS recipe_ingredients (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  recipe_id INTEGER NOT NULL REFERENCES recipes(id) ON DELETE CASCADE,
  name TEXT NOT NULL, amount REAL NOT NULL, unit TEXT NOT NULL DEFAULT '',
  staple INTEGER NOT NULL DEFAULT 0   -- 1 = assumed in every kitchen (salt, oil, ...)
);
`);

// migrations for databases created by the first version
function addColumn(table, col, def) {
  if (!db.prepare(`PRAGMA table_info(${table})`).all().some(c => c.name === col)) db.exec(`ALTER TABLE ${table} ADD COLUMN ${col} ${def}`);
}
addColumn('users', 'cuisines', "TEXT NOT NULL DEFAULT ''");
addColumn('users', 'avoid', "TEXT NOT NULL DEFAULT ''");
addColumn('users', 'story', "TEXT NOT NULL DEFAULT ''");
addColumn('recipes', 'cuisine', "TEXT NOT NULL DEFAULT 'American'");

// seed (safe to run on every start)
db.transaction(() => {
  const insCat = db.prepare('INSERT OR IGNORE INTO ingredients (name, category) VALUES (?, ?)');
  for (const [cat, names] of Object.entries(CATALOG)) names.forEach(n => insCat.run(n, cat));

  const exists = db.prepare('SELECT id FROM recipes WHERE title = ?');
  const insR = db.prepare(`INSERT INTO recipes (title, cuisine, description, prep_min, cook_min, servings, calories, protein, carbs, fat, steps, tone)
                           VALUES (?,?,?,?,?,?,?,?,?,?,?,?)`);
  const insI = db.prepare('INSERT INTO recipe_ingredients (recipe_id, name, amount, unit, staple) VALUES (?,?,?,?,?)');
  const setCuisine = db.prepare('UPDATE recipes SET cuisine = ? WHERE title = ?');
  for (const [title, cuisine, desc, prep, cook, serv, [cal, p, c, f], tone, steps, ing] of RECIPES) {
    if (exists.get(title)) { setCuisine.run(cuisine, title); continue; }
    const id = insR.run(title, cuisine, desc, prep, cook, serv, cal, p, c, f, steps.join('\n'), tone).lastInsertRowid;
    ing.forEach(([n, a, u, s]) => insI.run(id, n, a, u, s ? 1 : 0));
  }
})();

module.exports = db;
