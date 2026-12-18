import { execFile } from "node:child_process";
import { readFile, writeFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import { promisify } from "node:util";
import { collectTvCatalog } from "../functions/api/tv.js";

const target = process.argv[2];
if (!target) throw new Error("Specify an output file.");
let existing = [];
try {
  const prev = JSON.parse(await readFile(target, "utf8"));
  if (Array.isArray(prev)) existing = prev;
} catch {}

const collector = fileURLToPath(new URL("./collect-tv-collections.py", import.meta.url));
const { stdout, stderr } = await promisify(execFile)("python3", [collector], { maxBuffer: 8_000_000 });
if (stderr) process.stderr.write(stderr);
const fresh = await collectTvCatalog(JSON.parse(stdout), { deep: true });

// Merge newly verified films with previously verified entries (capped at 1,200) so the catalog deepens over time.
const byKey = new Map();
for (const film of [...fresh, ...existing]) {
  if (!film?.id || !film.workKey) continue;
  if (!byKey.has(film.workKey)) byKey.set(film.workKey, film);
}
const films = [...byKey.values()].slice(0, 1200);

const groups = Object.groupBy(films, film => film.sourceKind);
const counts = Object.fromEntries(Object.entries(groups).map(([key, rows]) => [key, rows.length]));
const floors = {
  prelinger: 65, "open-film-trust": 5, commons: 1, eye: 18,
  "media-art-institute": 3, "sound-and-vision": 10, "celluloid-remix": 8, blender: 5,
};
if (Object.entries(floors).some(([source, floor]) => (counts[source] || 0) < floor)) {
  throw new Error("One or more film collections fell below the publication minimum. Kept the last catalog. " + JSON.stringify(counts));
}
await writeFile(target, JSON.stringify(films) + "\n");
console.log("Published catalog:", films.length, counts);
