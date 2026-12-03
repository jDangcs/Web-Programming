# Pantry Pilot

A recipe engine that matches the ingredients you have to recipes from the cuisines you grew up with,
checked against your dietary needs. Built from the "A Multimodal Recipe Engine" proposal (John Dang).

## Run it

Requires Node.js 18+. Java 11+ is optional but recommended (it runs the matching engine).

    npm install
    npm start

Open http://localhost:3000.

- The SQLite database (data/pantry.db) is created and seeded on first start: 39 recipes, 16 cuisines, 90 ingredients.
- `npm start` launches the Java matching service automatically when `java` is on your PATH.
  If Java is missing, a built-in Node version of the same algorithm takes over (the Recipes page tells you which one ran).

### Turn on photo detection (AI vision)

    ANTHROPIC_API_KEY=your-key npm start

Optional: ANTHROPIC_MODEL (default claude-sonnet-5-5). Without a key, the photo panel explains
that detection is off; search, category, and heritage-shelf adding still work.
The key stays on the server, never in the browser.

### Other settings (all optional)

| Variable | Purpose |
|---|---|
| PORT | Web port (default 3000) |
| SESSION_SECRET | Long random string so logins survive a restart |
| JAVA_MATCHER_URL | Use an already-running matcher instead of auto-starting one |
| JAVA_MATCHER_PORT | Port for the auto-started matcher (default 8081) |
| DISABLE_JAVA=1 | Skip Java and always use the Node matcher |

## What is in it

| Page | URL | Access |
|---|---|---|
| Home (live matching demo) | /         | public |
| About                     | /about    | public |
| Features                  | /features | public |
| Log in / Sign up          | /login, /register | public |
| My pantry (CRUD, photo, heritage shelf) | /pantry  | logged-in only |
| Recipes (Java matching, cuisines, diets) | /recipes | logged-in only |
| Profile (goals, heritage, diet, delete account) | /profile | logged-in only |

### Original requirements
- Database (SQLite), CSS, JavaScript, 8 pages (3 members-only; server redirects, API returns 401).
- CRUD on /pantry: create (form, autocomplete, tap-to-add, photo), read, update (dialog), delete. Scoped per user.
- Header shows "Signed in as <name>"; session cookie has no expiry (ends when the browser closes or on Log out).

### Everything from the proposal
- Photo upload with AI ingredient detection, reviewed by the user before anything is added (POST /api/vision).
- Direct search with auto-complete, and a click-to-add category board.
- Unified pantry board with edit, delete, and expiry warnings.
- Java matching microservice (java-matcher/Matcher.java): set matching, ranking, macronutrient totals. REST: POST /match, GET /health.
- Prep, cook, and total time badges plus a cook timer; serving scaler with calorie, protein, carb, and fat totals.
- Finished-dish pictures for every recipe.

### Cultural personalization (all optional, chosen by the user)
- Heritage cuisines (16): recipes are flagged "From your heritage", ranked first when matches tie, and filterable.
- Heritage pantry shelf: staples from those cuisines (fish sauce, berbere, tortillas, tahini...) are one tap away.
- Dietary needs: vegetarian, vegan, no pork, no beef, no shellfish. Non-fitting recipes are hidden, with a "show anyway" link.
- A one-line "food story" shown on the recipes page.
The site never guesses anyone's background; it only uses what the person selects.

## Dish pictures
`npm run art` regenerates the illustrations in public/img/dishes/ from each recipe's ingredients.
To use a real photo, save it as public/img/dishes/<recipe-slug>.jpg (or .png/.webp). Photos win over illustrations automatically.
Slug example: "Jollof Rice" -> jollof-rice.

## Notes
- Nutrition values are estimates. "No pork" is an ingredient filter, not halal certification.
- Passwords are bcrypt-hashed, SQL is parameterized, and page text is written with textContent.
