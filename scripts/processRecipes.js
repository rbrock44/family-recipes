const fs = require('fs');
const path = require('path');
const prettier = require('prettier');
const { combineRecipes, outputPath } = require('./combineRecipes');
const { splitIngredientUnits } = require('./splitIngredientUnits');
// Same checks the specs cover; Node strips the types when it loads the .ts files.
const { canonicalUnit } = require('../src/app/utils/ingredient-unit.util.ts');
const { recipePayloadErrors } = require('../src/app/utils/recipe-payload.util.ts');

function resolveProjectRoot() {
	const candidateRoots = [
		path.resolve(__dirname, '..'),
		process.cwd(),
	];

	for (const root of candidateRoots) {
		const recipesDir = path.join(root, 'src', 'assets', 'recipes');
		if (fs.existsSync(recipesDir)) {
			return root;
		}
	}

	throw new Error('Unable to resolve project root. Expected to find src/assets/recipes');
}

const projectRoot = resolveProjectRoot();
const assetDirectory = path.join(projectRoot, 'src', 'assets', 'recipes');
const jsonExtension = '.json';

async function getCurrentRecipeNumber() {
	await combineRecipes();

	const combined = JSON.parse(fs.readFileSync(outputPath, 'utf8'));
	if (combined.length === 0) {
		return 0;
	}

	const lastFilename = combined[combined.length - 1].filename;
	const lastNumber = Number.parseInt(lastFilename, 10);
	if (!Number.isInteger(lastNumber)) {
		throw new Error(`Unable to parse recipe number from filename "${lastFilename}"`);
	}

	return lastNumber;
}

/** Parses every submission, throwing one error that lists all the bad ones by API id. */
function parseSubmissions(submissions) {
	const problems = [];
	const recipes = submissions.map(({ id, jsonPayload }) => {
		try {
			// home-page-api stores each submission as JSON text
			const recipe = JSON.parse(jsonPayload);
			const errors = recipePayloadErrors(recipe, (unit) => canonicalUnit(unit) === unit);
			problems.push(...errors.map((error) => `recipe ${id}: ${error}`));
			return recipe;
		} catch (error) {
			problems.push(`recipe ${id}: ${error.message}`);
			return null;
		}
	});

	if (problems.length > 0) {
		throw new Error(`Approved recipes failed validation, nothing was written:\n${problems.join('\n')}`);
	}

	return recipes;
}

async function processRecipes() {
	try {
		if (typeof fetch !== 'function') {
			throw new Error('Global fetch is not available. Use Node.js 18+ for this script.');
		}

		const startId = await getCurrentRecipeNumber();

		// Fetch only the recipes approved from home-page; unreviewed submissions stay in the API.
		const response = await fetch('https://home-page-api.ryan-brock.com/recipe/pending?status=APPROVED', {
			method: 'GET',
			headers: {
				'X-API-Key': process.env.RECIPE_API_TOKEN ?? '',
			},
		});

		if (!response.ok) {
			throw new Error(`HTTP error! Status: ${response.status}`);
		}

		const data = await response.json();
		if (!Array.isArray(data)) {
			throw new Error('Expected pending recipes response to be an array');
		}

		// Checked up front so one bad recipe can't leave a half-written batch.
		const recipes = parseSubmissions(data);

		// Create new numbered files in assetDirectory, continuing after startId.
		for (const [index, recipePayload] of recipes.entries()) {
			splitIngredientUnits(recipePayload);
			const newRecipeNumber = startId + (index + 1);
			const filename = `${String(newRecipeNumber).padStart(4, '0')}${jsonExtension}`;
			const filepath = path.join(assetDirectory, filename);

			const formattedData = await prettier.format(JSON.stringify(recipePayload), {
				filepath: filename,
			});

			fs.writeFileSync(filepath, formattedData);
			console.log(`Created file: ${filename}`);
		}

		// Record exactly which ids were written so only those get deleted from the API.
		if (process.env.PROCESSED_IDS_FILE) {
			fs.writeFileSync(process.env.PROCESSED_IDS_FILE, JSON.stringify(data.map(recipe => recipe.id)));
		}

		if (data.length === 0) {
			console.log('No approved recipes to process.');
		} else {
			console.log(`Wrote ${data.length} recipe(s), starting at #${startId + 1}.`);
		}
	} catch (error) {
		console.error('Error processing recipe:', error);
		// Fail the workflow run so a broken payload or API change shows up instead of passing quietly
		process.exitCode = 1;
	}
}

processRecipes();
