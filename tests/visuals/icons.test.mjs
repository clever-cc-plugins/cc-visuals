import assert from "node:assert/strict";
import { test } from "node:test";
import { brokenKit, kitDir, projectDir, runCli } from "./helpers.mjs";
import { findIcons } from "../../plugins/cc-visuals/skills/_shared/scripts/lib/icons.mjs";

const search = async (kitName, ...words) => (await runCli(["icons", ...words, "--kit", kitDir(kitName), "--project", projectDir(kitName)])).json.icons;

test("icons are found by name and by tag", async () => {
  assert.deepEqual(await search("harbor", "ship"), [{ name: "anchor", matches: ["ship"] }]);
  assert.deepEqual(await search("orchard", "ship"), []);
  assert.deepEqual(await search("orchard", "LEAF"), [{ name: "leaf", matches: ["leaf"] }]);
  assert.equal((await runCli(["icons", "--kit", kitDir("harbor"), "--project", projectDir("harbor")])).code, 2);
});

test("the best match comes first", async () => {
  const { kit } = await brokenKit("harbor", () => {}, { "../brand/icon-tags.json": () => JSON.stringify({ anchor: ["plant", "port"], check: ["planting"], leaf: ["plant"], gone: ["plant"] }) });
  assert.deepEqual(findIcons(kit, ["plant"]).map((i) => i.name), ["anchor", "leaf", "check"]);
  assert.deepEqual(findIcons(kit, ["plant", "leaf"])[0], { name: "leaf", matches: ["leaf", "plant"] });
  assert.deepEqual(findIcons(kit, ["port", "plant"])[0].name, "anchor");
  assert.deepEqual(findIcons({ ...kit, iconsDir: null }, ["leaf"]), []);
});
