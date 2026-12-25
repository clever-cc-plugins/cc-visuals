import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { after, before, describe, test } from "node:test";
import { launch } from "../../plugins/cc-visuals/skills/_shared/scripts/lib/browser.mjs";
import { loadKit } from "../../plugins/cc-visuals/skills/_shared/scripts/lib/kit.mjs";
import { changeKit, copyProject, graphicFindings, graphicWith, kitNames, pluginRoot } from "./helpers.mjs";

const read = (file) => readFileSync(join(pluginRoot, "skills/_shared", file), "utf8");
const examples = [...read("svg-format.md").matchAll(/^#{2,3} (.+)$|^```svg\n([\s\S]*?)^```$/gm)].reduce((list, [, heading, svg]) => (heading ? [...list, { heading }] : [...list.slice(0, -1), { ...list.at(-1), svg }]), []).filter((e) => e.svg);

let browser;
before(async () => ({ browser } = await launch()));
after(() => browser?.close());

describe("examples of the format", { concurrency: 3 }, () => {
  test("there is a whole file and a set of building blocks", () => {
    assert.equal(examples.filter((e) => e.svg.startsWith("<svg")).length, 1);
    assert.ok(examples.length >= 10, `${examples.length} examples`);
  });

  for (const { heading, svg } of examples)
    test(heading, async () => {
      for (const kit of kitNames) {
        const [placement] = Object.keys(JSON.parse(readFileSync(join(pluginRoot, `../../tests/visuals/fixtures/kits/${kit}/kit/kit.json`), "utf8")).graphics.placements);
        const source = svg.startsWith("<svg") ? svg.replace(/data-placements="[^"]*"/, `data-placements="${placement}"`) : graphicWith(kit, svg);
        const findings = (await graphicFindings(browser, kit, source)).filter((f) => !f.code.startsWith("number-"));
        assert.deepEqual(findings.map((f) => `${kit}: ${f.code} ${f.slot ?? ""} ${f.text ?? ""} ${f.detail}`), []);
      }
    });
});

test("every attribute the tool reads is explained", () => {
  const text = read("svg-format.md");
  for (const name of ["width", "valign", "line-height", "fill", "stroke", "icon", "box", "color", "header", "kicker", "placements", "form", "world", "shift", "chart", "axis", "value", "connector", "item", "decor", "structural", "line", "break", "fallback"])
    assert.ok(text.includes(`\`data-${name}\``), `data-${name}`);
});

test("the example of the part for graphics is a valid kit", async () => {
  const example = JSON.parse([...read("kit-format.md").matchAll(/^```json\n([\s\S]*?)^```$/gm)].map((m) => m[1]).find((json) => json.includes('"placements"')));
  const names = { night: "charcoal", signal: "forest", mist: "haze", paper: "white" };
  const own = JSON.parse(JSON.stringify(example).replace(/\{color\.(\w+)\}/g, (_, name) => `{color.${names[name]}}`).replaceAll("Kit Sans", "Space Grotesk"));
  const { project, kit: path } = copyProject("harbor");
  changeKit(path, { json: (k) => Object.assign(k, own, { fallbackFonts: [] }) });
  const { errors } = await loadKit(path, project);
  assert.deepEqual(errors, []);
});
