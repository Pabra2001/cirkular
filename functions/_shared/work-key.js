export function normalizeWorkText(text) {
  return String(text || "").normalize("NFKD").replace(/\p{M}/gu, "")
    .toLowerCase().replace(/[^\p{L}\p{N}]+/gu, " ").trim();
}

// FNV-1a keeps work identifiers short enough to send with the existing ID exclusions.
export function workKey(text) {
  let hash = 0xcbf29ce484222325n;
  for (const byte of new TextEncoder().encode(text)) {
    hash = BigInt.asUintN(64, (hash ^ BigInt(byte)) * 0x100000001b3n);
  }
  return "work:" + hash.toString(36);
}
