// Makes the answer of an audit short enough to be read, whatever the project holds. A model sees only the beginning of a
// longer one.

const LIMIT = 19_500; // Bytes of the whole answer.
const [MOST_FINDINGS, MOST_ENTRIES] = [20, 50]; // Of each code, and of each other list.
const [LONGEST_TEXT, LONGEST_NAME] = [800, 160];
const [MOST_WRITTEN, MOST_PLACES, MOST_FOLDERS] = [5, 2, 3]; // Of each color or font.

const textOf = (value) => JSON.stringify(value, null, 2);
const sizeOf = (value) => Buffer.byteLength(textOf(value));
const sizeInside = (entry) => sizeOf(entry) + 8 * textOf(entry).split("\n").length; // With its indentation.

function clip(value, longest = LONGEST_NAME) {
  if (typeof value === "string") return value.length > longest ? `${value.slice(0, longest - 3)}...` : value;
  if (Array.isArray(value)) return value.map((each) => clip(each, longest));
  if (value === null || typeof value !== "object") return value;
  return Object.fromEntries(Object.entries(value).map(([key, each]) => [key, clip(each, ["detail", "message"].includes(key) ? LONGEST_TEXT : longest)]));
}

// A list that may be cut. `share` are the bytes that it gets in any case.
const listOf = (entries, share, most = MOST_ENTRIES) => ({ entries: entries.slice(0, most).map((entry) => clip(entry)), total: entries.length, share, taken: 0 });
const shownOf = ({ entries, taken }) => entries.slice(0, taken);
const isCut = ({ taken, total }) => taken < total;
const listed = (name, rest, list) => ({ [name]: shownOf(list), ...(isCut(list) && { [rest]: list.total - list.taken }) });

// Fills the lists, the most important first, until `build` makes an answer of the longest size.
function fill(lists, build) {
  for (const list of lists)
    for (let size = 0; list.taken < list.entries.length; list.taken++) {
      size += sizeInside(list.entries[list.taken]);
      if (list.taken && size > list.share) break;
    }
  let size = sizeOf(build());
  for (const list of lists)
    for (; list.taken < list.entries.length; list.taken++) {
      const more = sizeInside(list.entries[list.taken]);
      if (size + more > LIMIT) break;
      size += more;
    }
  for (const list of lists.toReversed()) while (list.taken && sizeOf(build()) > LIMIT) list.taken--;
  return build();
}

// Findings with the same code are a list of their own, so that none hides another.
const byCode = (findings) =>
  [...Map.groupBy(findings, ({ code }) => code)].map(([code, same]) => {
    const isBlock = same[0].severity === "block";
    return { ...listOf(same.map(({ tokens, ...finding }) => finding), isBlock ? 1200 : 500, MOST_FINDINGS), code, severity: same[0].severity };
  });
const findingsOf = (groups) => groups.flatMap((list) => [...shownOf(list), ...(isCut(list) ? [{ code: list.code, severity: list.severity, page: 0, text: "", detail: `${(list.total - list.taken).toLocaleString("en")} more with this code.` }] : [])]);

// A color has `written` only if it stands somewhere in another form.
const shortColor = ({ written, folders, places, nearest, ...color }) => ({
  ...color,
  ...(written.some((form) => form !== color.hex) && { written: written.length > MOST_WRITTEN ? [...written.slice(0, MOST_WRITTEN), `and ${written.length - MOST_WRITTEN} more`] : written }),
  folders: folders.slice(0, MOST_FOLDERS).map(({ folder, count }) => `${folder} (${count})`),
  places: places.slice(0, MOST_PLACES),
  nearest: nearest && `${nearest.token} ${nearest.hex}, ${Number(nearest.distance.toFixed(1))} away`,
});

const cutNote = (file) => `Not everything stands here. Lists end early, and "more..." or a finding without a text has the number of the rest. ${file ? `All of it is in ${file}` : "--out <file.json> writes all of it into a file, and --only takes one part at a time"}.`;

// `file` is where the whole answer was written, if it was.
export function shorten({ version, exceptions, warnings, system, work }, file) {
  const ofExceptions = byCode(exceptions?.findings ?? []);
  const ofSystem = byCode(system?.findings ?? []);
  const list = {
    warnings: listOf(warnings, 800),
    colors: listOf((work?.colors ?? []).map(shortColor), 4500),
    fonts: listOf((work?.fonts ?? []).map((font) => ({ ...font, places: font.places.slice(0, MOST_PLACES) })), 900),
    copies: listOf((exceptions?.copies ?? []).toSorted((a, b) => a.equal - b.equal), 500),
    skipped: listOf(work?.skipped ?? [], 600),
    rules: listOf(system?.rules ?? [], 250),
    kits: listOf(system?.kits ?? [], 250),
    sources: listOf(work?.sources ?? [], 250),
    leftOut: listOf(work?.leftOut ?? [], 400),
  };
  const all = [...ofExceptions, list.warnings, ...ofSystem, ...Object.values(list).slice(1)];
  return fill(all, () => ({
    ...(file && { file }),
    ...(all.some(isCut) && { cut: cutNote(file) }),
    version: clip(version),
    ...(exceptions && { exceptions: { findings: findingsOf(ofExceptions), ...listed("copies", "moreCopies", list.copies) } }),
    ...listed("warnings", "moreWarnings", list.warnings),
    ...(system && { system: { findings: findingsOf(ofSystem), ...listed("rules", "moreRules", list.rules), ...listed("kits", "moreKits", list.kits), notSearched: system.notSearched } }),
    ...(work && { work: { ...listed("colors", "more", list.colors), ...listed("fonts", "moreFonts", list.fonts), searched: work.searched, ...listed("skipped", "moreSkipped", list.skipped), ...listed("sources", "moreSources", list.sources), ...listed("leftOut", "moreLeftOut", list.leftOut), notSearched: work.notSearched } }),
  }));
}

export function shortErrors(errors) {
  const list = listOf(errors, LIMIT);
  return fill([list], () => listed("errors", "moreErrors", list));
}
