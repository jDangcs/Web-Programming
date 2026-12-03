// Seed data: ingredient catalog + recipes (per-serving nutrition values are estimates)
const CUISINES = ['American', 'Southern US', 'Mexican', 'Caribbean', 'Italian', 'Mediterranean', 'Middle Eastern', 'West African', 'Ethiopian',
  'Indian', 'Chinese', 'Vietnamese', 'Thai', 'Filipino', 'Japanese', 'Korean'];

const CATALOG = {
  Proteins: ['chicken breast', 'chicken thighs', 'beef', 'ground pork', 'salmon', 'shrimp', 'eggs', 'ground turkey', 'tofu', 'bacon',
    'black beans', 'kidney beans', 'chickpeas', 'red lentils'],
  Produce: ['broccoli', 'bell pepper', 'garlic', 'asparagus', 'lemon', 'lime', 'spinach', 'tomato', 'onion', 'avocado', 'blueberries', 'potatoes',
    'sweet potato', 'carrot', 'green onion', 'lettuce', 'ginger', 'basil', 'mushrooms', 'zucchini', 'peas', 'cucumber', 'cilantro', 'lemongrass',
    'mint', 'parsley', 'jalapeno', 'chili pepper', 'kimchi'],
  Dairy: ['butter', 'cheese', 'cream', 'parmesan', 'greek yogurt', 'mozzarella', 'milk', 'feta', 'paneer'],
  Pantry: ['rice', 'pasta', 'rice noodles', 'rice paper', 'tortillas', 'pita', 'bread', 'grits', 'oats', 'flour', 'soy sauce', 'fish sauce', 'sesame oil',
    'vinegar', 'balsamic vinegar', 'honey', 'coconut milk', 'tomato paste', 'red curry paste', 'miso paste', 'peanut butter', 'tahini', 'olives', 'olive oil'],
  Spices: ['cumin', 'thyme', 'curry powder', 'garam masala', 'turmeric', 'berbere', 'allspice', 'bay leaves', 'chili powder', 'chili flakes', 'paprika',
    'oregano', 'salt', 'black pepper']
};

// [title, cuisine, description, prep, cook, servings, [kcal, protein, carbs, fat], tonehex, steps[], ingredients[[name, amount, unit, staple?]]]
const RECIPES = [
  ['Chicken & Broccoli Stir-Fry', 'Chinese', 'A weeknight classic with a garlicky soy glaze.', 10, 15, 2, [480, 38, 45, 14], '#F2D9A0',
    ['Cook the rice and keep it warm.', 'Slice the chicken and pepper; cut the broccoli into florets.', 'Sear the chicken in a hot pan for 6 minutes.', 'Add the vegetables and garlic and cook 5 minutes.', 'Stir in the soy sauce, toss, and serve over rice.'],
    [['chicken breast', 300, 'g'], ['broccoli', 200, 'g'], ['bell pepper', 1, ''], ['garlic', 2, 'cloves'], ['soy sauce', 2, 'tbsp'], ['rice', 1, 'cup'], ['olive oil', 1, 'tbsp', 1]]],
  ['Garlic Butter Salmon & Asparagus', 'American', 'One pan, lemon-bright, and done in 25 minutes.', 10, 15, 2, [430, 36, 6, 29], '#F4C9C0',
    ['Heat the oven to 200 C (400 F).', 'Place salmon and asparagus on a tray.', 'Melt the butter with garlic and lemon juice and spoon it over everything.', 'Roast 12 to 15 minutes until the salmon flakes.'],
    [['salmon', 2, 'fillets'], ['asparagus', 200, 'g'], ['butter', 2, 'tbsp'], ['garlic', 2, 'cloves'], ['lemon', 1, ''], ['salt', 1, 'pinch', 1], ['black pepper', 1, 'pinch', 1]]],
  ['Spinach & Cheese Omelette', 'American', 'High-protein breakfast that works for any meal.', 5, 8, 2, [330, 24, 5, 24], '#F6E49A',
    ['Whisk the eggs with salt and pepper.', 'Soften the onion and tomato in a buttered pan.', 'Add spinach until just wilted.', 'Pour in the eggs, add the cheese when nearly set, fold, and serve.'],
    [['eggs', 4, ''], ['spinach', 50, 'g'], ['tomato', 1, ''], ['cheese', 40, 'g'], ['onion', 0.5, ''], ['butter', 1, 'tbsp'], ['salt', 1, 'pinch', 1]]],
  ['Black Bean Burrito Bowl', 'Mexican', 'Fiber-heavy, filling, and fully plant-based.', 10, 15, 2, [540, 18, 82, 16], '#CFE3B8',
    ['Cook the rice.', 'Warm the beans with cumin and a splash of water.', 'Dice the tomato, onion, and avocado.', 'Layer rice, beans, and toppings; finish with lime.'],
    [['black beans', 1, 'can'], ['rice', 1, 'cup'], ['avocado', 1, ''], ['tomato', 1, ''], ['onion', 0.5, ''], ['lime', 1, ''], ['cumin', 1, 'tsp']]],
  ['Creamy Tomato Pasta', 'Italian', 'Silky sauce built from fresh tomatoes and a little cream.', 10, 20, 2, [560, 19, 78, 18], '#F2B9A5',
    ['Boil the pasta until al dente.', 'Saute garlic, add chopped tomatoes, and simmer 10 minutes.', 'Stir in cream and parmesan.', 'Toss with the pasta and torn basil.'],
    [['pasta', 200, 'g'], ['tomato', 3, ''], ['garlic', 2, 'cloves'], ['cream', 0.25, 'cup'], ['parmesan', 30, 'g'], ['basil', 1, 'handful'], ['olive oil', 1, 'tbsp', 1]]],
  ['Greek Yogurt Berry Parfait', 'American', 'No cooking, 5 minutes, 22 g of protein.', 5, 0, 1, [340, 22, 52, 6], '#CBD3F2',
    ['Layer yogurt, blueberries, and oats in a glass.', 'Drizzle with honey and serve.'],
    [['greek yogurt', 1, 'cup'], ['blueberries', 0.5, 'cup'], ['oats', 0.5, 'cup'], ['honey', 1, 'tbsp']]],
  ['Lemon Herb Chicken & Potatoes', 'Mediterranean', 'Sheet-pan dinner with crisp edges and zero babysitting.', 15, 35, 2, [520, 45, 42, 17], '#F5E6A8',
    ['Heat the oven to 210 C (410 F).', 'Toss cubed potatoes with oil, garlic, thyme, salt, and pepper.', 'Add the chicken and squeeze lemon over everything.', 'Roast 30 to 35 minutes, turning once.'],
    [['chicken breast', 400, 'g'], ['potatoes', 400, 'g'], ['lemon', 1, ''], ['garlic', 3, 'cloves'], ['thyme', 1, 'tsp'], ['olive oil', 2, 'tbsp', 1], ['salt', 1, 'pinch', 1]]],
  ['Chickpea Spinach Curry', 'Indian', 'Creamy coconut curry that scales easily for meal prep.', 10, 20, 3, [460, 15, 62, 17], '#F0C98B',
    ['Saute onion and garlic until soft.', 'Add curry powder and cook 1 minute.', 'Pour in coconut milk and chickpeas; simmer 12 minutes.', 'Stir in spinach and serve over rice.'],
    [['chickpeas', 1, 'can'], ['spinach', 100, 'g'], ['onion', 1, ''], ['garlic', 2, 'cloves'], ['coconut milk', 200, 'ml'], ['curry powder', 2, 'tsp'], ['rice', 1, 'cup']]],
  ['Beef & Broccoli', 'Chinese', 'Takeout flavor, a fraction of the oil.', 10, 15, 2, [510, 37, 48, 17], '#E7C3A4',
    ['Cook the rice.', 'Slice the beef thinly and sear in a hot pan.', 'Add broccoli, garlic, and ginger; cook 5 minutes.', 'Add the soy sauce, toss, and serve over rice.'],
    [['beef', 300, 'g'], ['broccoli', 250, 'g'], ['garlic', 2, 'cloves'], ['soy sauce', 2, 'tbsp'], ['ginger', 1, 'tsp'], ['rice', 1, 'cup'], ['olive oil', 1, 'tbsp', 1]]],
  ['Egg Fried Rice', 'Chinese', 'The best use for leftover rice.', 5, 10, 2, [420, 15, 60, 12], '#F6DE8D',
    ['Scramble the eggs and set aside.', 'Stir-fry carrot and peas 3 minutes.', 'Add cold rice and soy sauce and fry until hot.', 'Fold in the eggs and green onion.'],
    [['rice', 2, 'cups'], ['eggs', 2, ''], ['peas', 0.5, 'cup'], ['carrot', 1, ''], ['soy sauce', 1, 'tbsp'], ['green onion', 2, ''], ['olive oil', 1, 'tbsp', 1]]],
  ['Caprese Toast', 'Italian', 'Five-minute lunch with fresh basil and balsamic.', 5, 5, 2, [300, 16, 30, 13], '#F2C3B4',
    ['Toast the bread.', 'Top with sliced tomato and mozzarella.', 'Add basil and a drizzle of balsamic vinegar.'],
    [['bread', 4, 'slices'], ['tomato', 2, ''], ['mozzarella', 100, 'g'], ['basil', 1, 'handful'], ['balsamic vinegar', 1, 'tbsp']]],
  ['Turkey Taco Lettuce Wraps', 'Mexican', 'Lean, crunchy, and ready in 20 minutes.', 10, 12, 2, [360, 36, 10, 20], '#CDE3C0',
    ['Brown the turkey with onion and chili powder.', 'Separate lettuce leaves.', 'Spoon in the turkey and top with tomato and cheese.'],
    [['ground turkey', 300, 'g'], ['lettuce', 1, 'head'], ['tomato', 1, ''], ['onion', 0.5, ''], ['cheese', 40, 'g'], ['chili powder', 1, 'tbsp'], ['salt', 1, 'pinch', 1]]],

  // ---- Vietnamese
  ['Lemongrass Chicken Rice Bowl', 'Vietnamese', 'Charred lemongrass chicken over rice with cucumber and a lime-fish sauce dressing.', 15, 15, 2, [470, 38, 50, 12], '#F3E2A3',
    ['Mince the lemongrass and garlic; marinate the sliced chicken with fish sauce and honey for 10 minutes.', 'Cook the rice.', 'Sear the chicken in a hot pan until charred at the edges.', 'Serve over rice with sliced cucumber and a squeeze of lime.'],
    [['chicken breast', 300, 'g'], ['lemongrass', 2, 'stalks'], ['garlic', 2, 'cloves'], ['fish sauce', 2, 'tbsp'], ['honey', 1, 'tbsp'], ['rice', 1, 'cup'], ['cucumber', 1, ''], ['lime', 1, '']]],
  ['Fresh Shrimp Summer Rolls', 'Vietnamese', 'Cold, crunchy rice-paper rolls packed with herbs. No oil needed.', 20, 5, 2, [280, 20, 42, 3], '#D5ECC4',
    ['Boil the shrimp 3 minutes and halve them; soak the rice noodles.', 'Dip a rice-paper sheet in warm water until pliable.', 'Layer lettuce, noodles, carrot, cucumber, mint, and shrimp; roll tightly.', 'Serve with a dipping sauce of your choice.'],
    [['shrimp', 200, 'g'], ['rice paper', 8, 'sheets'], ['rice noodles', 100, 'g'], ['lettuce', 4, 'leaves'], ['carrot', 1, ''], ['cucumber', 1, ''], ['mint', 1, 'handful']]],

  // ---- Japanese
  ['Teriyaki Salmon Rice Bowl', 'Japanese', 'Glossy homemade teriyaki with just soy sauce, honey, and ginger.', 10, 12, 2, [520, 36, 52, 17], '#F2C9B0',
    ['Cook the rice.', 'Mix soy sauce, honey, and grated ginger.', 'Sear the salmon 3 minutes per side, then pour in the sauce and glaze for 2 minutes.', 'Serve over rice with green onion and a drop of sesame oil.'],
    [['salmon', 2, 'fillets'], ['soy sauce', 3, 'tbsp'], ['honey', 1, 'tbsp'], ['ginger', 1, 'tsp'], ['rice', 1, 'cup'], ['green onion', 2, ''], ['sesame oil', 1, 'tsp']]],
  ['Miso Tofu Soup', 'Japanese', 'A light, savory bowl in ten minutes.', 5, 10, 2, [140, 12, 8, 6], '#E9D7A8',
    ['Simmer sliced mushrooms and ginger in 3 cups of water for 5 minutes.', 'Add cubed tofu and warm through.', 'Turn off the heat, whisk in the miso, and top with green onion.'],
    [['tofu', 200, 'g'], ['miso paste', 2, 'tbsp'], ['green onion', 2, ''], ['mushrooms', 100, 'g'], ['ginger', 1, 'tsp']]],

  // ---- Korean
  ['Kimchi Fried Rice', 'Korean', 'Tangy, spicy, and crowned with a fried egg.', 5, 10, 2, [440, 16, 62, 13], '#F0B9A0',
    ['Stir-fry chopped kimchi 2 minutes.', 'Add cold rice and soy sauce and fry until hot.', 'Fry the eggs sunny-side up.', 'Top the rice with eggs, green onion, and sesame oil.'],
    [['kimchi', 1, 'cup'], ['rice', 2, 'cups'], ['eggs', 2, ''], ['green onion', 2, ''], ['sesame oil', 1, 'tsp'], ['soy sauce', 1, 'tbsp']]],
  ['Bulgogi-Style Beef Bowl', 'Korean', 'Sweet-savory marinated beef over rice.', 15, 10, 2, [530, 38, 50, 18], '#E9C0A0',
    ['Slice the beef thinly and marinate with soy sauce, garlic, honey, and sesame oil for 10 minutes.', 'Cook the rice.', 'Sear the beef in a very hot pan for 3 to 4 minutes.', 'Serve over rice with green onion.'],
    [['beef', 300, 'g'], ['soy sauce', 3, 'tbsp'], ['garlic', 3, 'cloves'], ['honey', 1, 'tbsp'], ['sesame oil', 1, 'tsp'], ['rice', 1, 'cup'], ['green onion', 2, '']]],

  // ---- Thai
  ['Thai Basil Chicken', 'Thai', 'Fiery, fragrant, and on the table in 20 minutes.', 10, 10, 2, [450, 38, 46, 12], '#E7D49A',
    ['Pound the garlic and chili into a rough paste.', 'Stir-fry the chicken with the paste on high heat 5 minutes.', 'Add soy sauce and fish sauce, then toss in the basil until wilted.', 'Serve over rice.'],
    [['chicken breast', 300, 'g'], ['basil', 1, 'cup'], ['garlic', 4, 'cloves'], ['chili pepper', 2, ''], ['soy sauce', 2, 'tbsp'], ['fish sauce', 1, 'tbsp'], ['rice', 1, 'cup']]],
  ['Thai Coconut Tofu Curry', 'Thai', 'Creamy red curry that happens to be vegetarian-friendly if you use a veggie paste.', 10, 15, 3, [430, 16, 45, 22], '#F4BE8A',
    ['Cook the rice.', 'Fry the curry paste in a spoon of the coconut cream 1 minute.', 'Add the rest of the coconut milk, pepper strips, and tofu; simmer 10 minutes.', 'Finish with basil and serve over rice.'],
    [['tofu', 250, 'g'], ['coconut milk', 400, 'ml'], ['red curry paste', 2, 'tbsp'], ['bell pepper', 1, ''], ['rice', 1, 'cup'], ['basil', 1, 'handful']]],

  // ---- Filipino
  ['Chicken Adobo', 'Filipino', 'Soy-vinegar braise with garlic and bay leaf. Better the next day.', 10, 35, 2, [560, 42, 48, 22], '#D9B889',
    ['Combine chicken, soy sauce, vinegar, crushed garlic, bay leaves, and pepper; marinate 10 minutes.', 'Simmer covered 25 minutes.', 'Uncover and reduce the sauce 8 to 10 minutes until glossy.', 'Serve over rice.'],
    [['chicken thighs', 500, 'g'], ['soy sauce', 4, 'tbsp'], ['vinegar', 3, 'tbsp'], ['garlic', 5, 'cloves'], ['bay leaves', 2, ''], ['black pepper', 1, 'tsp'], ['rice', 1, 'cup']]],

  // ---- Chinese extras
  ['Mapo Tofu', 'Chinese', 'Silky tofu in a spicy, savory sauce.', 10, 15, 3, [380, 22, 32, 18], '#E9B49A',
    ['Brown the ground pork in a hot pan.', 'Add garlic, ginger, and chili and cook 1 minute.', 'Add soy sauce, a splash of water, and cubed tofu; simmer 8 minutes.', 'Top with green onion and serve over rice.'],
    [['tofu', 400, 'g'], ['ground pork', 150, 'g'], ['garlic', 3, 'cloves'], ['soy sauce', 2, 'tbsp'], ['chili pepper', 2, ''], ['green onion', 3, ''], ['ginger', 1, 'tsp'], ['rice', 1, 'cup']]],
  ['Tomato & Egg Stir-Fry', 'Chinese', 'A home-cooking staple: soft eggs in sweet-tart tomato.', 5, 8, 2, [380, 17, 45, 14], '#F4C9A0',
    ['Scramble the eggs until barely set and remove.', 'Cook wedges of tomato until jammy.', 'Return the eggs, add a splash of soy sauce, and top with green onion.', 'Serve over rice.'],
    [['eggs', 4, ''], ['tomato', 3, ''], ['green onion', 2, ''], ['rice', 1, 'cup'], ['soy sauce', 1, 'tbsp']]],

  // ---- Indian
  ['Masoor Dal', 'Indian', 'Red lentils simmered with turmeric and cumin.', 10, 25, 3, [400, 19, 68, 6], '#F2CE7A',
    ['Rinse the lentils and simmer with turmeric in 3 cups of water for 18 minutes.', 'Fry onion, garlic, cumin, and chopped tomato until soft.', 'Stir the fried mixture into the lentils.', 'Serve over rice.'],
    [['red lentils', 1, 'cup'], ['onion', 1, ''], ['garlic', 3, 'cloves'], ['turmeric', 1, 'tsp'], ['cumin', 1, 'tsp'], ['tomato', 1, ''], ['rice', 1, 'cup']]],
  ['Tandoori-Style Chicken', 'Indian', 'Yogurt-marinated chicken with garam masala.', 15, 25, 2, [520, 52, 42, 11], '#EDB98A',
    ['Mix yogurt, garam masala, garlic, ginger, and lemon juice; coat the chicken and rest 15 minutes.', 'Cook the rice.', 'Roast at 220 C (425 F) for 20 to 25 minutes.', 'Serve over rice.'],
    [['chicken breast', 400, 'g'], ['greek yogurt', 0.5, 'cup'], ['garam masala', 2, 'tsp'], ['garlic', 3, 'cloves'], ['ginger', 1, 'tsp'], ['lemon', 1, ''], ['rice', 1, 'cup']]],
  ['Palak Paneer', 'Indian', 'Soft paneer in a creamy spinach sauce.', 10, 20, 2, [430, 22, 14, 32], '#BFD99B',
    ['Blanch and blend the spinach with a little water.', 'Fry onion and garlic with garam masala.', 'Add the spinach puree and cream; simmer 5 minutes.', 'Fold in the cubed paneer and warm through.'],
    [['paneer', 200, 'g'], ['spinach', 200, 'g'], ['onion', 1, ''], ['garlic', 2, 'cloves'], ['cream', 0.25, 'cup'], ['garam masala', 1, 'tsp']]],

  // ---- Mexican extras
  ['Chicken Tinga Tacos', 'Mexican', 'Smoky shredded chicken in a tomato-chili sauce.', 10, 20, 3, [380, 30, 40, 10], '#F2B79A',
    ['Poach the chicken 15 minutes, then shred.', 'Simmer blended tomato, onion, and chili powder 5 minutes.', 'Stir in the chicken.', 'Warm the tortillas and fill; top with cilantro and lime.'],
    [['chicken breast', 300, 'g'], ['tortillas', 6, ''], ['tomato', 2, ''], ['onion', 1, ''], ['chili powder', 1, 'tbsp'], ['lime', 1, ''], ['cilantro', 1, 'handful']]],
  ['Huevos Rancheros', 'Mexican', 'Fried eggs on tortillas with beans and salsa.', 10, 15, 2, [520, 28, 50, 22], '#F4D08A',
    ['Simmer chopped tomato, onion, and jalapeno into a quick salsa.', 'Warm the beans.', 'Fry the eggs.', 'Stack tortillas, beans, eggs, salsa, and cheese.'],
    [['eggs', 4, ''], ['tortillas', 4, ''], ['black beans', 1, 'can'], ['tomato', 2, ''], ['onion', 0.5, ''], ['jalapeno', 1, ''], ['cheese', 40, 'g']]],

  // ---- Middle Eastern
  ['Shakshuka', 'Middle Eastern', 'Eggs poached in spiced tomato and pepper sauce.', 10, 20, 2, [360, 20, 32, 18], '#F0A98A',
    ['Soften onion and pepper; add garlic, cumin, and paprika.', 'Add chopped tomatoes and simmer 10 minutes.', 'Make wells and crack in the eggs; cover until set.', 'Serve with warm pita.'],
    [['eggs', 4, ''], ['tomato', 4, ''], ['bell pepper', 1, ''], ['onion', 1, ''], ['garlic', 3, 'cloves'], ['cumin', 1, 'tsp'], ['paprika', 1, 'tsp'], ['pita', 2, '']]],
  ['Hummus Chickpea Bowl', 'Middle Eastern', 'Blend-and-assemble lunch with tahini and fresh vegetables.', 10, 5, 2, [520, 19, 60, 24], '#EAD6A4',
    ['Blend half the chickpeas with tahini, lemon, garlic, and water until smooth.', 'Spread in bowls.', 'Top with remaining chickpeas, cucumber, tomato, and parsley.', 'Serve with warm pita.'],
    [['chickpeas', 1, 'can'], ['tahini', 3, 'tbsp'], ['lemon', 1, ''], ['garlic', 1, 'clove'], ['cucumber', 1, ''], ['tomato', 1, ''], ['pita', 2, ''], ['parsley', 1, 'handful']]],

  // ---- Mediterranean
  ['Greek Salad with Feta', 'Mediterranean', 'Crisp, salty, and no cooking.', 10, 0, 2, [330, 10, 14, 27], '#F3B9A0',
    ['Cut the tomato, cucumber, and onion into chunks.', 'Toss with olives and oregano.', 'Top with feta and olive oil.'],
    [['tomato', 3, ''], ['cucumber', 1, ''], ['feta', 100, 'g'], ['onion', 0.5, ''], ['olives', 0.5, 'cup'], ['oregano', 1, 'tsp'], ['olive oil', 2, 'tbsp', 1]]],

  // ---- West African
  ['Jollof Rice', 'West African', 'Smoky tomato-pepper rice, the star of every party table.', 15, 35, 4, [380, 8, 72, 6], '#F0A97A',
    ['Blend tomato, bell pepper, and half the onion into a puree.', 'Fry the remaining onion with tomato paste, thyme, curry powder, and paprika 5 minutes.', 'Add the puree and cook down 10 minutes.', 'Stir in the rice and 2 cups water; cover on low heat 25 minutes.'],
    [['rice', 2, 'cups'], ['tomato', 3, ''], ['tomato paste', 2, 'tbsp'], ['onion', 1, ''], ['bell pepper', 1, ''], ['garlic', 3, 'cloves'], ['thyme', 1, 'tsp'], ['curry powder', 1, 'tsp'], ['paprika', 1, 'tsp']]],
  ['Groundnut (Peanut) Stew', 'West African', 'Rich peanut-tomato stew with sweet potato.', 15, 35, 3, [560, 36, 48, 24], '#E0B27A',
    ['Brown the chicken, then the onion, garlic, and ginger.', 'Add chopped tomato and cubed sweet potato with 2 cups water; simmer 15 minutes.', 'Whisk in the peanut butter and simmer 10 more minutes.', 'Serve over rice.'],
    [['chicken thighs', 400, 'g'], ['peanut butter', 0.25, 'cup'], ['tomato', 2, ''], ['onion', 1, ''], ['sweet potato', 1, ''], ['garlic', 3, 'cloves'], ['ginger', 1, 'tsp'], ['rice', 1, 'cup']]],

  // ---- Ethiopian
  ['Spiced Red Lentil Stew (Misir Wot-style)', 'Ethiopian', 'Deeply spiced lentils with berbere.', 10, 30, 3, [330, 18, 52, 5], '#E59A78',
    ['Cook the onion slowly until deeply golden, about 10 minutes.', 'Add garlic, ginger, berbere, and tomato paste and cook 2 minutes.', 'Add the lentils and 3 cups water; simmer 20 minutes, stirring often.'],
    [['red lentils', 1, 'cup'], ['onion', 2, ''], ['garlic', 4, 'cloves'], ['berbere', 2, 'tbsp'], ['tomato paste', 2, 'tbsp'], ['ginger', 1, 'tsp']]],

  // ---- Caribbean
  ['Jamaican Rice & Peas', 'Caribbean', 'Coconut rice with kidney beans, thyme, and allspice.', 10, 30, 4, [460, 12, 66, 16], '#EFD4A2',
    ['Combine rice, beans, coconut milk, and 1 cup water.', 'Add crushed garlic, thyme, allspice, and whole green onions.', 'Bring to a boil, cover, and cook on low 25 minutes.', 'Fluff and remove the green onions.'],
    [['kidney beans', 1, 'can'], ['coconut milk', 400, 'ml'], ['rice', 1.5, 'cups'], ['thyme', 1, 'tsp'], ['garlic', 2, 'cloves'], ['green onion', 3, ''], ['allspice', 1, 'tsp']]],
  ['Jerk Chicken', 'Caribbean', 'Warm-spiced, citrusy, and hot.', 15, 30, 2, [500, 48, 8, 30], '#D9A06A',
    ['Blend allspice, thyme, garlic, lime juice, chili pepper, green onion, and soy sauce into a paste.', 'Coat the chicken and marinate at least 15 minutes.', 'Roast at 210 C (410 F) for 30 minutes, turning once.'],
    [['chicken thighs', 500, 'g'], ['allspice', 2, 'tsp'], ['thyme', 1, 'tsp'], ['garlic', 3, 'cloves'], ['lime', 1, ''], ['chili pepper', 1, ''], ['green onion', 3, ''], ['soy sauce', 2, 'tbsp']]],

  // ---- Southern US
  ['Shrimp & Grits', 'Southern US', 'Creamy cheese grits topped with garlicky shrimp and bacon.', 10, 20, 3, [520, 32, 40, 25], '#F0D6A0',
    ['Cook the grits in 4 cups of water, then stir in butter and cheese.', 'Crisp the bacon and set aside.', 'Cook garlic and shrimp in the bacon fat 3 minutes.', 'Spoon shrimp over grits and crumble bacon on top.'],
    [['shrimp', 300, 'g'], ['grits', 1, 'cup'], ['butter', 2, 'tbsp'], ['garlic', 2, 'cloves'], ['bacon', 3, 'slices'], ['cheese', 60, 'g']]],
  ['Red Beans & Rice', 'Southern US', 'Slow-simmered beans with the holy trinity of peppers, onion, and garlic.', 10, 30, 4, [410, 16, 70, 6], '#E7B08A',
    ['Soften onion, pepper, and garlic.', 'Add beans, paprika, thyme, and 1 cup water; simmer 25 minutes, mashing some beans to thicken.', 'Cook the rice.', 'Serve beans over rice.'],
    [['kidney beans', 2, 'cans'], ['rice', 1.5, 'cups'], ['onion', 1, ''], ['bell pepper', 1, ''], ['garlic', 3, 'cloves'], ['paprika', 2, 'tsp'], ['thyme', 1, 'tsp']]],

  // ---- Italian extra
  ['Spaghetti Aglio e Olio', 'Italian', 'Garlic, olive oil, and chili. Five ingredients, ten minutes.', 5, 12, 2, [520, 15, 75, 18], '#F4E0A0',
    ['Boil the pasta in well-salted water.', 'Gently warm sliced garlic and chili flakes in olive oil.', 'Toss the pasta with the oil and a splash of pasta water.', 'Finish with parsley and parmesan.'],
    [['pasta', 200, 'g'], ['garlic', 5, 'cloves'], ['olive oil', 3, 'tbsp'], ['chili flakes', 1, 'tsp'], ['parsley', 1, 'handful'], ['parmesan', 20, 'g']]]
];

module.exports = { CUISINES, CATALOG, RECIPES };

module.exports.slugify = t => t.toLowerCase().replace(/&/g, 'and').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
