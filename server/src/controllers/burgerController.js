import {
  createBurger,
  deleteBurger,
  getBurgerById as findBurgerById,
  getBurgers,
  updateBurger,
} from '../models/burgerModel.js';

const requiredFields = ['name', 'description', 'price', 'category', 'available', 'image'];
const stringFields = ['name', 'description', 'category', 'image'];

function hasOwn(object, field) {
  return Object.prototype.hasOwnProperty.call(object, field);
}

function validateBurgerBody(body) {
  if (!body || typeof body !== 'object' || Array.isArray(body)) {
    return { error: 'Burger body must be a JSON object' };
  }

  for (const field of requiredFields) {
    if (!hasOwn(body, field)) {
      return { error: `Missing required field: ${field}` };
    }
  }

  for (const field of stringFields) {
    if (typeof body[field] !== 'string' || body[field].trim() === '') {
      return { error: `Field "${field}" must be a non-empty string` };
    }
  }

  if (typeof body.price !== 'number' || !Number.isFinite(body.price) || body.price < 0) {
    return { error: 'Field "price" must be a finite non-negative number' };
  }

  if (typeof body.available !== 'boolean') {
    return { error: 'Field "available" must be a boolean' };
  }

  return {
    data: {
      name: body.name.trim(),
      description: body.description.trim(),
      price: body.price,
      category: body.category.trim(),
      available: body.available,
      image: body.image.trim(),
    },
  };
}

function sendValidationError(res, body) {
  const validation = validateBurgerBody(body);

  if (validation.error) {
    res.status(400).json({ message: validation.error });
    return null;
  }

  return validation.data;
}

export function listBurgers(req, res, next) {
  try {
    const search = req.query.search ?? '';

    if (typeof search !== 'string') {
      return res.status(400).json({ message: 'Search must be a string' });
    }

    return res.status(200).json(getBurgers(search));
  } catch (error) {
    return next(error);
  }
}

export function getBurger(req, res, next) {
  try {
    const burger = findBurgerById(req.burgerID);

    if (!burger) {
      return res.status(404).json({ message: 'Burger not found' });
    }

    return res.status(200).json(burger);
  } catch (error) {
    return next(error);
  }
}

export function createBurgerItem(req, res, next) {
  try {
    const data = sendValidationError(res, req.body);

    if (!data) {
      return;
    }

    return res.status(201).json(createBurger(data));
  } catch (error) {
    return next(error);
  }
}

export function updateBurgerItem(req, res, next) {
  try {
    const data = sendValidationError(res, req.body);

    if (!data) {
      return;
    }

    const burger = updateBurger(req.burgerID, data);

    if (!burger) {
      return res.status(404).json({ message: 'Burger not found' });
    }

    return res.status(200).json(burger);
  } catch (error) {
    return next(error);
  }
}

export function deleteBurgerItem(req, res, next) {
  try {
    if (!deleteBurger(req.burgerID)) {
      return res.status(404).json({ message: 'Burger not found' });
    }

    return res.status(204).send();
  } catch (error) {
    return next(error);
  }
}
