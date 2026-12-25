import assert from "node:assert/strict";
import { test } from "node:test";
import { launch } from "../../plugins/cc-visuals/skills/_shared/scripts/lib/browser.mjs";
import { contrast, distance, parseColor, toHex } from "../../plugins/cc-visuals/skills/_shared/scripts/lib/color.mjs";

const colors = [
  "hsl(210 50% 40%)", "hsl(210, 50%, 40%)", "hsl(-30deg 80% 60%)", "hsl(0.25turn 100% 25%)", "hsl(3.5rad 40% 70%)", "hsl(none 0% 50%)", "HSL(400 20 30)",
  "oklch(0.7 0.1 200)", "oklch(70% 25% 200deg)", "oklch(0.45 0.18 264)", "oklch(0.97 0.02 95)", "oklch(0.7 0.4 140)", "oklch(0.2 0.3 30)",
  "oklab(0.5 0.1 -0.1)", "oklab(60% -25% 40%)", "rgb(10% 20% 30%)", "rgb(12 34 56)", "rgb(300 -20 56.4)", "#abc", "#a1b2c3",
];

test("colors are converted as the browser does it", async () => {
  const { browser } = await launch();
  try {
    const page = await browser.newPage();
    const expected = await page.evaluate(
      (list) =>
        list.map((color) => {
          const context = new OffscreenCanvas(1, 1).getContext("2d");
          context.fillStyle = color;
          context.fillRect(0, 0, 1, 1);
          return [...context.getImageData(0, 0, 1, 1).data.slice(0, 3)];
        }),
      colors,
    );
    colors.forEach((color, i) => {
      const { colorSpace, components } = parseColor(color);
      const own = toHex(colorSpace, components).match(/[0-9a-f]{2}/g).map((h) => parseInt(h, 16));
      assert.ok(own.every((c, k) => Math.abs(c - expected[i][k]) <= 1), `${color}: ${own} instead of ${expected[i]}`);
    });
  } finally {
    await browser.close();
  }
});

test("alpha in both notations, and no guesses", () => {
  assert.equal(parseColor("oklch(0.7 0.1 200 / 25%)").alpha, 0.25);
  assert.equal(parseColor("hsla(1, 2%, 3%, .5)").alpha, 0.5);
  assert.equal(parseColor("#11223380").alpha, 0.502);
  assert.equal(parseColor("hsl(1 2% 3%)").alpha, undefined);
  for (const text of ["hsl(1 2%)", "oklch(from red l c h)", "hsl(var(--h) 2% 3%)", "reddish", "#12345", "rgb(1 2 3 4)"]) assert.equal(parseColor(text), null, text);
});

test("contrast follows WCAG", () => {
  assert.equal(contrast("#000000", "#ffffff"), 21);
  assert.equal(contrast("#777777", "#777777"), 1);
  assert.ok(Math.abs(contrast("#767676", "#ffffff") - 4.54) < 0.01);
});

test("red and green of the same lightness move together with a color vision deficiency", () => {
  const [red, green] = ["#c8553d", "#6b8e23"];
  const normal = distance(red, green);
  assert.ok(distance(red, green, "deutan") < normal / 4);
  assert.ok(distance(red, green, "protan") < normal * 0.7); // Red also looks darker, which helps a little.
  assert.ok(distance("#1f4e9e", "#e0a030", "deutan") > 20);
  assert.equal(distance(red, red), 0);
});
