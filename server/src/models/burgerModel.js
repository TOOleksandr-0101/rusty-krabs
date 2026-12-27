const initialBurgers = [
  {
    id: 1,
    name: 'Rusty Classic',
    description: 'Double beef, melted cheddar, pickles, tomato and our house sauce on a sesame bun.',
    price: 2490,
    category: 'Beef',
    available: true,
    image: 'assets/classic.webp',
  },
  {
    id: 2,
    name: 'Midnight Catch',
    description: 'Crispy white fish, purple slaw and lemon tartar sauce in a charcoal bun.',
    price: 2890,
    category: 'Seafood',
    available: true,
    image: 'assets/fish.webp',
  },
  {
    id: 3,
    name: 'Volcano Chick',
    description: 'Crunchy fried chicken, crisp lettuce and a fiery red chili glaze.',
    price: 2290,
    category: 'Chicken',
    available: true,
    image: 'assets/chicken.webp',
  },
  {
    id: 4,
    name: 'Kelp Garden',
    description: 'A garden patty, ripe avocado, tomato and red onion on a spinach bun.',
    price: 2190,
    category: 'Veggie',
    available: true,
    image: 'assets/garden.webp',
  },
  {
    id: 5,
    name: 'Shrimp Ahoy',
    description: 'Grilled shrimp, crunchy slaw and a drizzle of lime mayo on toasted brioche.',
    price: 3190,
    category: 'Seafood',
    available: false,
    image: 'assets/shrimp.webp',
  },
  {
    id: 6,
    name: 'Captain’s BBQ',
    description: 'Two beef patties, smoky bacon, onion rings, cheddar and a pickle on top.',
    price: 3490,
    category: 'Beef',
    available: true,
    image: 'assets/bbq.webp',
  },
];

export let array = initialBurgers.map((burger) => ({ ...burger }));

export function getBurgers(search = '') {
  const normalizedSearch = search.trim().toLowerCase();

  if (!normalizedSearch) {
    return array;
  }

  return array.filter((burger) =>
    burger.name.toLowerCase().includes(normalizedSearch) ||
    burger.description.toLowerCase().includes(normalizedSearch)
  );
}

export function getBurgerById(id) {
  return array.find((burger) => burger.id === id);
}

export function createBurger(data) {
  const nextId = array.reduce((maxId, burger) => Math.max(maxId, burger.id), 0) + 1;
  const burger = { ...data, id: nextId };

  array = [...array, burger];
  return burger;
}

export function updateBurger(id, data) {
  const index = array.findIndex((burger) => burger.id === id);

  if (index === -1) {
    return undefined;
  }

  const updatedBurger = { ...data, id };
  array = array.map((burger, burgerIndex) =>
    burgerIndex === index ? updatedBurger : burger
  );
  return updatedBurger;
}

export function deleteBurger(id) {
  const index = array.findIndex((burger) => burger.id === id);

  if (index === -1) {
    return false;
  }

  array = array.filter((_, burgerIndex) => burgerIndex !== index);
  return true;
}
