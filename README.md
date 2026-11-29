# Family Recipes

> This project holds all the family recipes (and more) <br/>
> [Live - Family Recipes](https://family-recipes.ryan-brock.com/) <br/>
 
![Main](/pics/main.png)

---

## Table of Contents

- [What's My Purpose?](#whats-my-purpose)
- [How to Use](#how-to-use)
- [Import Recipes From Images](#import-recipes-from-images)
- [Recipe Data Bundle](#recipe-data-bundle)
- [Technologies](#technologies)
- [Getting Started (Local Setup)](#getting-started-local-setup)
  - [Run Locally](#run-locally)
  - [Test](#test)
  - [Lint](#lint)
  - [GitHub Actions](#github-actions)
  - [Build](#build)
  - [Deploy](#deploy)
- [How to Contribute](#how-to-contribute)

---

## What's My Purpose?

This wesbite was created for my grandma (and family) to hold our family recipes. The benefit the website provides over a cookbook is quicker search access and the ability to easily change the number of batches.

<br/><br/>
To add a recipe use [Add Recipe](https://github.com/rbrock44/add-recipe)

To bulk-import recipes from photos, see [Import Recipes From Images](#import-recipes-from-images) below.

---

## How to Use

### Search

![Search](/pics/basic-search.png)

A search fires off for every typed character. Every word seperated by a space in the search bar has to be found in either the title, author or number. 

### Advanced Search

![Advanced Search](/pics/advanced-search.png)

Advanced search allows the option to only show the Hooper family or select a specific category

### Results

![Results](/pics/results.png)

The results are shown below in a table. The table can be sorted by any column. Click on a recipe to see more details

### Recipe Page 

![Recipe page](/pics/recipe.png)

The recipe page shows the title, author, ingredients and instructions for the recipe. The batch control allows the ability to alter the number of batches. The heart favorites the recipe. The top left navigation bar can be used to quickly go forward or backward through results.

### Favorites 

![Favorites](/pics/favorites.png)

The favorites table contain all recipes that have been hearted. Can be sorted by any column

Use the share button next to Favorites to copy a link to your favorites. Opening someone else's link shows their favorites on the home page, with an option to merge them into yours

### Lists

![List](/pics/list.png)

Use the "Add to list" icon on a recipe (search results, favorites, recently
visited, or the recipe's own page) to add it to a new or existing list, and
set how many batches to make. Each list auto-aggregates the ingredients for
every recipe in it, scaled by batches, into a single checkable shopping list.
Ingredients that appear in multiple recipes are combined into one line. Add
your own items under "Other Ingredients" for anything not covered by a
recipe. Lists can be renamed, deleted, or shared with a link (via the share
icon) that lets anyone import a read-only copy of the list.

---

## Import Recipes From Images

`scripts/recipesFromImages.js` scans a folder of recipe photos, cleans up each
image (auto-rotates via EXIF, trims borders, boosts contrast, downscales), reads
the recipe out of it with Claude vision, writes each result as a new numbered
file in `src/assets/recipes/`, and bumps `recipeTotal` in
`recipe-reader.service.ts` so the new recipes load.

### Setup

```
npm install                      # installs @anthropic-ai/sdk and sharp
export ANTHROPIC_API_KEY=sk-...  # PowerShell: $env:ANTHROPIC_API_KEY="sk-..."
```

### Run

```
npm run recipes:from-images -- --folder ./photos --author "Ryan Brock"
```

Every recipe is credited to the `--author`. If a photo has its own attribution
printed on it (a website, cookbook, or original author), that source is kept and
the author is appended, e.g. `www.recipe.com - Ryan Brock`. When no source is on
the page, the author is just `Ryan Brock`.

### Images Repo and Link Field

Each recipe gets a `link` field pointing at its photo in the
[`family-recipes-images`](https://github.com/rbrock44/family-recipes-images) repo
via raw GitHub, keyed by recipe number so `0925.json` lines up with `0925.jpg`:

```
https://raw.githubusercontent.com/rbrock44/family-recipes-images/master/0925.jpg
```

The trimmed photos are staged in a `processed/` folder next to the source
images, already renamed to their recipe number (`0925.jpg`, `0926.jpg`, …).
Drop those into the images repo and the links resolve. Override the target with
`--image-owner`, `--image-repo`, `--image-branch`, and `--image-subpath`.

Optional fields are written only when they have a value. `link` (the staged
photo) is always set. `url` is added only when the photo is a printout from
another website and that original web address is on the page. Instruction line
breaks are preserved as written (`\n` between steps, `\n\n` between sections).

Useful flags: `--dry-run` (parse and print, write nothing), `--effort` (`low`…`max`),
`--no-preprocess` (send raw images), `--help`.

---

## Recipe Data Bundle

The app reads recipes from a single combined `src/assets/recipes.json`,
generated by `scripts/combineRecipes.js` from every file in
`src/assets/recipes/`. This means the app makes one HTTP request for the full
recipe list instead of one request per recipe. The combined file is
gitignored and not committed, it's regenerated:

- locally, automatically before `npm start` if it's missing (via the
  `prestart` hook), or manually with `npm run recipes:combine` after
  adding/editing recipe files
- in CI, as a build step before every deploy, so the packaged site always
  ships with the latest recipes

---

## Technologies

- Framework: `Angular 22`
- Language: `TypeScript 6`
- UI: `Angular Material 22`
- Testing: `Vitest 5`
- Runtime: `Node 24`
- Deployment: `GitHub Pages`

---

## Getting Started (Local Setup)

- Install [Node](https://nodejs.org/en) 24 (pinned in `.nvmrc`)
- Clone the [repo](https://github.com/rbrock44/family-recipes)

### Run Locally

```
npm install
npm start
```

Opens at `http://localhost:4200`. Each start regenerates `src/assets/recipes.json` (see
[Recipe Data Bundle](#recipe-data-bundle)), since it isn't committed to git.

### Test

```
npm test
```

Unit tests run with Vitest.

### Lint

`npm run lint` isn't run in CI, but a local pre-commit hook can run it before every commit:

```
git config core.hooksPath .githooks
```

That points git at the `.githooks/pre-commit` script committed in this repo.

### GitHub Actions

- `deploy.yml`
    - Trigger: push to `master`, or started by Recipe Processing
    - Steps: installs dependencies, combines recipes into `src/assets/recipes.json`, runs unit tests, builds with `npm run deploy`, adds the `CNAME`, publishes `dist/family-recipes` to GitHub Pages
- `recipe_processing.yml`
    - Trigger: hourly, manual, or a `recipe-submitted` dispatch (sent by home-page-api when a recipe is approved)
    - Steps: pulls approved recipes from the API, commits any new ones, starts `deploy.yml`, then deletes the processed recipes from the API. Fails the run on any error
    - Required secrets:
        - `RECIPE_API_TOKEN`: the recipe admin key (`API_KEY` on home-page-api)

### Build

```
npm run build
```

Output goes to `dist/family-recipes/`.

### Deploy

Pushing to `master` deploys through GitHub Actions.

---

## How to Contribute

Found a typo or a small, obvious fix? Open a PR directly.
Want to change behavior or add something bigger? Open an issue first so we can talk it through before you put in the work.
