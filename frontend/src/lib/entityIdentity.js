export function entityIdentity(id, name = "") {
  const palette = [["#e8e3fa", "#6355bd"], ["#dcefe8", "#367d65"], ["#eae2f8", "#7753ad"], ["#f8ead8", "#a86b31"]];
  let hash = 0;
  for (const letter of String(id ?? name)) hash = (Math.imul(hash, 31) + letter.codePointAt(0)) >>> 0;
  const [tile, ink] = palette[hash % palette.length];
  const words = name.trim().split(/\s+/).filter(Boolean);
  const initials = (words.length === 1 ? Array.from(words[0]).slice(0, 2) : words.slice(0, 2).map((word) => Array.from(word)[0])).join("").toUpperCase();
  return { initials, style: { "--entity-tile": tile, "--entity-ink": ink } };
}
