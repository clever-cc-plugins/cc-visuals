// Where the elements of a page are, and which of them moved between two records.

const TOLERANCE = 2;
export const SIDES = ["x", "y", "width", "height"];

// Runs in the page. Position and size of every element, named by its place in the tree and its text.
export function measureLayout() {
  const entries = [];
  const visit = (parent, path) => {
    // One after the other, because a field with the id "children" takes the place of that list in its form.
    for (let el = parent.firstElementChild, i = 0; el; el = el.nextElementSibling, i++) {
      const own = `${path}/${el.tagName.toLowerCase()}[${i}]`;
      if (el.tagName !== "STYLE" && el.checkVisibility()) {
        const r = el.getBoundingClientRect();
        const text = [...el.childNodes].filter((n) => n.nodeType === Node.TEXT_NODE).map((n) => n.data).join("").trim();
        const round = (n) => Math.round(n * 10) / 10;
        entries.push({ key: `${own} ${text.slice(0, 30)}`.trim(), x: round(r.x), y: round(r.y), width: round(r.width), height: round(r.height) });
      }
      visit(el, own);
      if (el.shadowRoot) visit(el.shadowRoot, own);
    }
  };
  visit(document.body, "");
  return entries;
}

// The elements that moved, are gone or are new. Two pixels are no difference anybody sees.
export function compareLayout(before, after) {
  const now = new Map(after.map((e) => [e.key, e]));
  const known = new Set(before.map((e) => e.key));
  const position = (e) => SIDES.map((s) => `${s} ${e[s]}`).join(", ");
  const finding = (code, text, detail) => ({ code, severity: "block", page: 0, text, detail });
  return [
    ...before.flatMap((old) => {
      const current = now.get(old.key);
      if (!current) return [finding("sample-changed", old.key, "This element is gone.")];
      if (SIDES.every((s) => Math.abs(old[s] - current[s]) <= TOLERANCE)) return [];
      return [finding("sample-shifted", old.key, `Approved: ${position(old)}. Now: ${position(current)}.`)];
    }),
    ...after.filter((e) => !known.has(e.key)).map((e) => finding("sample-changed", e.key, "This element is new.")),
  ];
}
