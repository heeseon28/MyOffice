// FNV-1a, 32-bit: for each UTF-8 byte, xor it in and multiply by the FNV prime (mod 2^32).
// The same name always gives the same number, so it can pick a stable look for a new advisor.
export function fnv1a(text) {
  let h = 0x811c9dc5;
  for (const byte of new TextEncoder().encode(text)) {
    h ^= byte;
    h = Math.imul(h, 0x01000193);
  }
  return h >>> 0;
}
