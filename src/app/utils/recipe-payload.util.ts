// Also loaded by scripts/processRecipes.js (via Node's type stripping), so this file must
// stay free of imports and of TypeScript-only syntax such as enums.

const CATEGORY_COUNT = 9;
const RECIPE_KEYS = ['name', 'author', 'category', 'instructions', 'ingredients', 'yield', 'link', 'additionalLinks'];
const INGREDIENT_KEYS = ['name', 'amount', 'unit'];
const YIELD_KEYS = ['name', 'amount', 'upperAmount'];

/**
 * What stops a submitted recipe from being published, or [] when it is fine. Follows the
 * schema add-recipe tests its output against (family-recipes-recipe.schema.json there), so
 * change both together. `isKnownUnit` is passed in because this file can't import the parser.
 */
export function recipePayloadErrors(payload: unknown, isKnownUnit: (unit: string) => boolean): string[] {
  if (!isObject(payload)) {
    return ['recipe is not an object'];
  }

  const errors = unknownKeys(payload, RECIPE_KEYS, '');

  for (const field of ['name', 'author', 'instructions']) {
    if (!isText(payload[field])) {
      errors.push(`${field} is missing or blank`);
    }
  }

  const category = payload['category'];
  if (!Number.isInteger(category) || (category as number) < 1 || (category as number) > CATEGORY_COUNT) {
    errors.push(`category ${JSON.stringify(category)} is not 1-${CATEGORY_COUNT}`);
  }

  const ingredients = payload['ingredients'];
  if (!Array.isArray(ingredients) || ingredients.length === 0) {
    errors.push('ingredients is missing or empty');
  } else {
    ingredients.forEach((ingredient, index) =>
      errors.push(...ingredientErrors(ingredient, `ingredients[${index}]`, isKnownUnit)),
    );
  }

  errors.push(...yieldErrors(payload['yield']));

  if (payload['link'] !== undefined && !isText(payload['link'])) {
    errors.push('link is not text');
  }

  const links = payload['additionalLinks'];
  if (links !== undefined && !(Array.isArray(links) && links.every(isText))) {
    errors.push('additionalLinks is not a list of text');
  }

  return errors;
}

function ingredientErrors(ingredient: unknown, path: string, isKnownUnit: (unit: string) => boolean): string[] {
  if (!isObject(ingredient)) {
    return [`${path} is not an object`];
  }

  const errors = unknownKeys(ingredient, INGREDIENT_KEYS, `${path}.`);
  if (!isText(ingredient['name'])) {
    errors.push(`${path}.name is missing or blank`);
  }
  if (!isAmount(ingredient['amount'])) {
    errors.push(`${path}.amount ${JSON.stringify(ingredient['amount'])} is not a number of 0 or more`);
  }

  const unit = ingredient['unit'];
  if (unit !== undefined && !(typeof unit === 'string' && isKnownUnit(unit))) {
    errors.push(`${path}.unit ${JSON.stringify(unit)} is not a known unit`);
  }
  return errors;
}

function yieldErrors(value: unknown): string[] {
  if (!isObject(value)) {
    return ['yield is not an object'];
  }

  const errors = unknownKeys(value, YIELD_KEYS, 'yield.');
  if (typeof value['name'] !== 'string') {
    errors.push('yield.name is not text');
  }
  if (!isAmount(value['amount'])) {
    errors.push(`yield.amount ${JSON.stringify(value['amount'])} is not a number of 0 or more`);
  }
  if (value['upperAmount'] !== undefined && !isAmount(value['upperAmount'])) {
    errors.push(`yield.upperAmount ${JSON.stringify(value['upperAmount'])} is not a number of 0 or more`);
  }
  return errors;
}

function unknownKeys(value: Record<string, unknown>, allowed: string[], prefix: string): string[] {
  return Object.keys(value)
    .filter((key) => !allowed.includes(key))
    .map((key) => `${prefix}${key} is not a recipe field`);
}

function isObject(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function isText(value: unknown): boolean {
  return typeof value === 'string' && value.trim() !== '';
}

function isAmount(value: unknown): boolean {
  return typeof value === 'number' && Number.isFinite(value) && value >= 0;
}
