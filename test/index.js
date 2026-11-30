import * as Haiku from "./../src/index.js";
import fs from "node:fs";

import { fileURLToPath } from "node:url";
import path from "node:path";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

await Haiku.init();

const testdataDir = path.join(__dirname, "data");

for (const filename of fs.readdirSync(testdataDir)) {
	const filepath = path.join(testdataDir, filename);
	const content = fs.readFileSync(filepath, "utf-8");

	console.log(`Analyzing '${filename}' ...`);

	const haikus = await Haiku.find(content, {
		rule: [5, 7, 5]
	});

	haikus.forEach((haiku) => {
		console.log(`  -> ${haiku}`);
	});
}