// Explicit browser preview only. This module never runs against the live menu.
const samples = [
  [
    'Rusty Classic',
    'Double beef, melted cheddar, pickles, tomato and our house sauce on a sesame bun.',
    2490,
    'Beef',
    'classic',
  ],
  [
    'Midnight Catch',
    'Crispy white fish, purple slaw and lemon tartar sauce in a charcoal bun.',
    2890,
    'Seafood',
    'fish',
  ],
  [
    'Volcano Chick',
    'Crunchy fried chicken, crisp lettuce and a fiery red chili glaze.',
    2290,
    'Chicken',
    'chicken',
  ],
  [
    'Kelp Garden',
    'A garden patty, ripe avocado, tomato and red onion on a spinach bun.',
    2190,
    'Veggie',
    'garden',
  ],
  [
    'Shrimp Ahoy',
    'Grilled shrimp, crunchy slaw and a drizzle of lime mayo on toasted brioche.',
    3190,
    'Seafood',
    'shrimp',
  ],
  [
    'Captain’s BBQ',
    'Two beef patties, smoky bacon, onion rings, cheddar and a pickle on top.',
    3490,
    'Beef',
    'bbq',
  ],
];

const initial = samples.map(([name, description, price, category, image], index) => ({
  id: index + 1,
  name,
  description,
  price,
  category,
  available: index !== 4,
  image: 'assets/' + image + '.webp',
}));
const key = 'rustyKrabs.demo';
let items = initial;
try {
  items = JSON.parse(sessionStorage.getItem(key)) ?? initial;
} catch {
  /* Use memory only */
}

function replace(next) {
  items = next;
  try {
    sessionStorage.setItem(key, JSON.stringify(items));
  } catch {
    /* Use memory only */
  }
}

export const demo = {
  list: async () => items,
  get: async (id) => items.find((item) => item.id === id),
  create: async (burger) =>
    replace([...items, { ...burger, id: Math.max(0, ...items.map((item) => item.id)) + 1 }]),
  update: async (id, burger) => replace(items.map((item) => (item.id === id ? { ...burger, id } : item))),
  remove: async (id) => replace(items.filter((item) => item.id !== id)),
};
