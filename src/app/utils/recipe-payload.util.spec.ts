import { canonicalUnit } from './ingredient-unit.util';
import { recipePayloadErrors } from './recipe-payload.util';

const isKnownUnit = (unit: string) => canonicalUnit(unit) === unit;
const errorsFor = (payload: unknown) => recipePayloadErrors(payload, isKnownUnit);

function payload(overrides: Record<string, unknown> = {}): Record<string, unknown> {
  return {
    name: 'Biscuits',
    author: 'Anne Brock',
    category: 5,
    instructions: 'Mix and bake.',
    ingredients: [
      { amount: 2, unit: 'cup', name: 'flour' },
      { amount: 1, name: 'egg' },
    ],
    yield: { amount: 12, name: 'biscuits' },
    ...overrides,
  };
}

describe('recipePayloadErrors', () => {
  it('accepts a recipe with and without the optional fields', () => {
    expect(errorsFor(payload())).toEqual([]);
    expect(
      errorsFor(
        payload({
          link: 'https://example.com/1.jpg',
          additionalLinks: ['https://example.com/2.jpg'],
          yield: { amount: 12, upperAmount: 14, name: '' },
        }),
      ),
    ).toEqual([]);
  });

  it('rejects anything that is not an object', () => {
    for (const value of [null, undefined, 'recipe', 3, []]) {
      expect(errorsFor(value)).toEqual(['recipe is not an object']);
    }
  });

  it('reports every missing field at once', () => {
    expect(errorsFor({})).toEqual([
      'name is missing or blank',
      'author is missing or blank',
      'instructions is missing or blank',
      'category undefined is not 1-9',
      'ingredients is missing or empty',
      'yield is not an object',
    ]);
  });

  it('rejects blank text, a category sent as text and one out of range', () => {
    expect(errorsFor(payload({ name: '  ' }))).toEqual(['name is missing or blank']);
    expect(errorsFor(payload({ category: '5' }))).toEqual(['category "5" is not 1-9']);
    expect(errorsFor(payload({ category: 10 }))).toEqual(['category 10 is not 1-9']);
  });

  it('names the ingredient that is wrong', () => {
    const ingredients = [
      { amount: 2, unit: 'cup', name: 'flour' },
      { amount: null, name: 'egg' },
      { amount: 1, unit: 'c.', name: '' },
      'salt',
    ];

    expect(errorsFor(payload({ ingredients }))).toEqual([
      'ingredients[1].amount null is not a number of 0 or more',
      'ingredients[2].name is missing or blank',
      'ingredients[2].unit "c." is not a known unit',
      'ingredients[3] is not an object',
    ]);
  });

  it('rejects bad yields and links', () => {
    expect(errorsFor(payload({ yield: { amount: '12', upperAmount: null } }))).toEqual([
      'yield.name is not text',
      'yield.amount "12" is not a number of 0 or more',
      'yield.upperAmount null is not a number of 0 or more',
    ]);
    expect(errorsFor(payload({ link: '', additionalLinks: [1] }))).toEqual([
      'link is not text',
      'additionalLinks is not a list of text',
    ]);
  });

  it('rejects fields it does not know', () => {
    expect(errorsFor(payload({ notes: 'x', yield: { amount: 1, name: 'pan', size: 9 } }))).toEqual([
      'notes is not a recipe field',
      'yield.size is not a recipe field',
    ]);
  });
});
