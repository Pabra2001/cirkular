import { writeFile } from "node:fs/promises";
import { chicagoSnapshot } from "../functions/_shared/archive-catalog.js";

async function available(work) {
  try {
    const response = await fetch(work.src, {
      method: "HEAD",
      headers: { Origin: "https://cirkular.pages.dev" },
      signal: AbortSignal.timeout(4500),
    });
    return response.ok && response.headers.get("content-type")?.startsWith("image/")
      && response.headers.get("access-control-allow-origin") === "*";
  } catch {
    return false;
  }
}

const target = process.argv[2];
if (!target) throw new Error("Specify a catalog JSON output path");
const candidates = await chicagoSnapshot();
const records = [];
for (let start = 0; start < candidates.length; start += 8) {
  const batch = candidates.slice(start, start + 8);
  const reviewed = await Promise.all(batch.map(async work => await available(work) ? work : null));
  records.push(...reviewed.filter(Boolean));
}
if (records.length < 36) throw new Error("Chicago returned " + records.length + " playable images. Keep the previous snapshot.");
await writeFile(target, JSON.stringify(records) + "\n");
console.log("Chicago Open Access: " + records.length + " verified images from " + candidates.length + " eligible records.");
