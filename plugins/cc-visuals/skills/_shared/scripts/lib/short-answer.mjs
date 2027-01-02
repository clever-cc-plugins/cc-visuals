// Makes the answer of an audit, or of another command, short enough to be read, whatever the project holds. A model sees only the beginning of a
// longer one.

const LIMIT = 19_500; // Bytes of the whole answer.
const [MOST_FINDINGS, MOST_ENTRIES] = [20, 50]; // Of each code, and of each other list.
const [LONGEST_TEXT, LONGEST_NAME] = [800, 160];
const [MOST_WRITTEN, MOST_PLACES, MOST_FOLDERS] = [5, 2, 3]; // Of each color or font.

const textOf = (value) => JSON.stringify(value, null, 2);
const sizeOf = (value) => Buffer.byteLength(textOf(value));
const sizeInside = (entry) => sizeOf(entry) + 8 * textOf(entry).split("\n").length; // With its indentation.

// Takes signs out of the middle: a detail says at its beginning what is wrong, and at its end what to do.
function shortened(text, longest) {
  const signs = [...text];
  if (signs.length <= longest) return text;
  const half = Math.floor(longest / 2) - 20; // The note needs room as well.
  const start = signs.slice(0, half).join("").replace(/(?<=\s)\S*$/, "").trimEnd();
  const end = signs.slice(-half).join("").replace(/^\S*(?=\s)/, "").trimStart();
  return `${start} (... ${(signs.length - [...start].length - [...end].length).toLocaleString("en")} signs are missing here ...) ${end}`;
}

function clip(value, longest = LONGEST_NAME) {
  if (typeof value === "string") return shortened(value, longest);
  if (Array.isArray(value)) return value.map((each) => clip(each, longest));
  if (value === null || typeof value !== "object") return value;
  return Object.fromEntries(Object.entries(value).map(([key, each]) => [key, clip(each, ["detail", "message"].includes(key) ? LONGEST_TEXT : longest)]));
}

// A list that may be cut. `share` are the bytes that it gets in any case, and `hasMore` says of an entry by its number
// whether it was made shorter before.
const listOf = (all, share, { most = MOST_ENTRIES, hasMore = () => false } = {}) => ({ entries: all.slice(0, most), total: all.length, share, hasMore, taken: 0, isClipped: [] });
const shownOf = ({ entries, taken }) => entries.slice(0, taken);
const isCut = ({ taken, total }) => taken < total;
const isShort = (list) => isCut(list) || shownOf(list).some((_, i) => list.isClipped[i] || list.hasMore(i));
const listed = (name, rest, list) => ({ [name]: shownOf(list), ...(isCut(list) && { [rest]: list.total - list.taken }) });

// Fills the lists, the most important first, until `build` makes an answer of the longest size. Long texts are shortened only
// if not everything has room.
function fill(lists, build) {
  for (const list of lists) list.taken = list.entries.length;
  if (sizeOf(build()) <= LIMIT) return build();
  for (const list of lists) {
    const clipped = list.entries.map((entry) => clip(entry));
    list.isClipped = clipped.map((entry, i) => textOf(entry) !== textOf(list.entries[i]));
    Object.assign(list, { entries: clipped, taken: 0 });
  }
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
    return { ...listOf(same.map(({ tokens, ...finding }) => finding), isBlock ? 1200 : 500, { most: MOST_FINDINGS }), code, severity: same[0].severity };
  });
const findingsOf = (groups) => groups.flatMap((list) => [...shownOf(list), ...(isCut(list) ? [{ code: list.code, severity: list.severity, page: 0, text: "", detail: `${(list.total - list.taken).toLocaleString("en")} more with this code.` }] : [])]);

// A color has `written` only if it stands somewhere in another form.
const shortColor = ({ written, folders, places, nearest, ...color }) => ({
  ...color,
  ...(written.some((form) => form !== color.hex) && { written: written.length > MOST_WRITTEN ? [...written.slice(0, MOST_WRITTEN), `and ${written.length - MOST_WRITTEN} more`] : written }),
  folders: [...folders.slice(0, MOST_FOLDERS).map(({ folder, count }) => `${folder} (${count})`), ...(folders.length > MOST_FOLDERS ? [`and ${folders.length - MOST_FOLDERS} more folders`] : [])],
  places: places.slice(0, MOST_PLACES),
  nearest: nearest && `${nearest.token} ${nearest.hex}, ${Number(nearest.distance.toFixed(1))} away`,
});

const cutNote = (file) => `Not everything stands here. Lists and long texts are shortened, with the number of what is missing: in "more...", in a finding without a text, or at the place itself; of a color or font, "count" has the number of all places. ${file ? `All of it is in ${file}` : "--out <file.json> writes all of it into a file, and --only takes one part at a time"}.`;

// `file` is where the whole answer was written, if it was.
export function shorten({ version, exceptions, warnings, system, work }, file) {
  const ofExceptions = byCode(exceptions?.findings ?? []);
  const ofSystem = byCode(system?.findings ?? []);
  const list = {
    warnings: listOf(warnings, 800),
    colors: listOf((work?.colors ?? []).map(shortColor), 4500, { hasMore: (i) => work.colors[i].places.length > MOST_PLACES || work.colors[i].folders.length > MOST_FOLDERS || work.colors[i].written.length > MOST_WRITTEN }),
    fonts: listOf((work?.fonts ?? []).map((font) => ({ ...font, places: font.places.slice(0, MOST_PLACES) })), 900, { hasMore: (i) => work.fonts[i].places.length > MOST_PLACES }),
    copies: listOf((exceptions?.copies ?? []).toSorted((a, b) => a.equal - b.equal), 500),
    skipped: listOf(work?.skipped ?? [], 600),
    rules: listOf(system?.rules ?? [], 250),
    notLookedAt: listOf(system?.skipped ?? [], 600),
    kits: listOf(system?.kits ?? [], 250),
    sources: listOf(work?.sources ?? [], 250),
    leftOut: listOf(work?.leftOut ?? [], 400),
  };
  const all = [...ofExceptions, list.warnings, ...ofSystem, ...Object.values(list).slice(1)];
  return fill(all, () => ({
    ...(file && { file }),
    ...(all.some(isShort) && { cut: cutNote(file) }),
    version: shortened(version, LONGEST_NAME),
    ...(exceptions && { exceptions: { findings: findingsOf(ofExceptions), ...listed("copies", "moreCopies", list.copies) } }),
    ...listed("warnings", "moreWarnings", list.warnings),
    ...(system && { system: { findings: findingsOf(ofSystem), ...listed("rules", "moreRules", list.rules), ...listed("kits", "moreKits", list.kits), ...listed("skipped", "moreSkipped", list.notLookedAt), notSearched: system.notSearched } }),
    ...(work && { work: { ...listed("colors", "more", list.colors), ...listed("fonts", "moreFonts", list.fonts), searched: work.searched, ...listed("skipped", "moreSkipped", list.skipped), ...listed("sources", "moreSources", list.sources), ...listed("leftOut", "moreLeftOut", list.leftOut), notSearched: work.notSearched } }),
  }));
}

export function shortErrors(errors) {
  const list = listOf(errors, LIMIT);
  return fill([list], () => listed("errors", "moreErrors", list));
}

// The answer of join-tokens, in which every token can have a note and a reason.
export function shortJoin({ deviations, notes, ...answer }) {
  const list = { notes: listOf(notes, 9000), deviations: listOf(deviations, 7000) };
  return fill([list.notes, list.deviations], () => ({ ...answer, ...listed("deviations", "moreDeviations", list.deviations), ...listed("notes", "moreNotes", list.notes) }));
}
