import { writeFile } from "node:fs/promises";
import { collectTvCatalog } from "../functions/api/tv.js";

const target = process.argv[2];
if (!target) throw new Error("Specify an output file.");
const films = await collectTvCatalog();
if (films.length < 90 || new Set(films.map(film => film.sourceKind)).size < 3) {
  throw new Error(`Expected an open catalog with at least 90 playable works from all three sources. Kept the last catalog. Found ${films.length}.`);
}
await writeFile(target, JSON.stringify(films) + "\n");
const counts = Object.groupBy(films, film => film.sourceKind);
console.log("Published catalog:", films.length, Object.fromEntries(Object.entries(counts).map(([key, rows]) => [key, rows.length])));
