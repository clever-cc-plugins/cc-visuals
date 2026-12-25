import { existsSync, readdirSync } from "node:fs";

const MOST = 20;

// How well one word fits an icon: its name, a part of the name, one of its tags, the beginning of one.
function score(word, name, tags) {
  if (name === word) return 8;
  if (name.split("-").includes(word)) return 6;
  if (tags.includes(word)) return 4;
  return [name, ...tags].some((text) => text.startsWith(word)) ? 1 : 0;
}

// Icons of the kit for any of the words, the best ones first.
export function findIcons({ iconsDir, iconTags }, words) {
  if (!iconsDir || !existsSync(iconsDir)) return [];
  const wanted = [...new Set(words.map((word) => word.toLowerCase()))];
  return readdirSync(iconsDir)
    .filter((file) => file.endsWith(".svg"))
    .map((file) => {
      const name = file.slice(0, -".svg".length);
      const tags = (Object.hasOwn(iconTags ?? {}, name) ? iconTags[name] : []).map((tag) => tag.toLowerCase());
      const scores = wanted.map((word) => score(word, name, tags));
      return { name, matches: wanted.filter((_, i) => scores[i]).sort(), total: scores.reduce((sum, n) => sum + n, 0) };
    })
    .filter((icon) => icon.total)
    .sort((a, b) => b.total - a.total || a.name.localeCompare(b.name))
    .slice(0, MOST)
    .map(({ name, matches }) => ({ name, matches }));
}
