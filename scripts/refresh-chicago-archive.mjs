import { writeFile } from "node:fs/promises";
import { chicagoSnapshot } from "../functions/_shared/archive-catalog.js";

const target = process.argv[2];
if (!target) throw new Error("Specify a catalog JSON output path");
const records = await chicagoSnapshot();
if (records.length < 36) throw new Error("Chicago returned " + records.length + " eligible works. Keep the previous snapshot.");
await writeFile(target, JSON.stringify(records) + "\n");
console.log("Chicago Open Access: " + records.length + " eligible records.");
