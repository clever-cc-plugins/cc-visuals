import assert from "node:assert/strict";
import { readFileSync, statSync, symlinkSync, truncateSync, writeFileSync } from "node:fs";
import { createServer } from "node:net";
import { join } from "node:path";
import { pathToFileURL } from "node:url";
import { after, before, describe, test } from "node:test";
import { MOST_BYTES, launch, loadPlaywright, tryLaunch } from "../../plugins/cc-visuals/skills/_shared/scripts/lib/browser.mjs";
import { distance } from "../../plugins/cc-visuals/skills/_shared/scripts/lib/color.mjs";
import { measureColors } from "../../plugins/cc-visuals/skills/_shared/scripts/lib/measure-colors.mjs";
import { runCli, tempDir } from "./helpers.mjs";

const [blue, orange, green] = ["#2050a0", "#e07020", "#30a060"];
const rect = (x, width, fill, more = "") => `<rect x="${x}" width="${width}" height="100" fill="${fill}" ${more}/>`;
const svg = (content, size = 'width="100" height="100"') => `<svg xmlns="http://www.w3.org/2000/svg" ${size}>${content}</svg>`;
const three = rect(0, 50, blue) + rect(50, 30, orange) + rect(80, 20, green);

let browser;
let dir;
before(async () => {
  ({ browser } = await launch());
  dir = tempDir();
});
after(() => browser?.close());

const save = (name, content) => {
  writeFileSync(join(dir, name), content);
  return join(dir, name);
};

// A picture made by the browser. `draw` is the body of a function of the canvas context `c` with its `width` and `height`.
async function picture(name, type, width, height, draw) {
  const page = await browser.newPage();
  try {
    const bytes = await page.evaluate(
      async ({ type, width, height, draw }) => {
        const canvas = new OffscreenCanvas(width, height);
        new Function("c", "width", "height", draw)(canvas.getContext("2d"), width, height);
        return new Uint8Array(await (await canvas.convertToBlob({ type, quality: 0.95 })).arrayBuffer()); // As a typed array, which is much faster to hand over.
      },
      { type, width, height, draw },
    );
    return save(name, Buffer.from(bytes));
  } finally {
    await page.close();
  }
}

const areas = [[0, 500, blue], [500, 300, orange], [800, 200, green]].map(([x, width, color]) => `c.fillStyle = "${color}"; c.fillRect(${x}, 0, ${width}, height);`).join("");

function assertThree(colors, tolerance = 0) {
  assert.equal(colors.length, 3, JSON.stringify(colors));
  [[blue, 50], [orange, 30], [green, 20]].forEach(([color, share], i) => {
    assert.ok(tolerance ? distance(colors[i].color, color) < tolerance : colors[i].color === color, `${colors[i].color} is not ${color}`);
    assert.ok(Math.abs(colors[i].share - share) <= 1, JSON.stringify(colors));
  });
}

describe("measuring colors", () => {
  test("an SVG gives its colors with their shares", async () => assertThree(await measureColors(browser, save("three.svg", svg(three)))));

  test("an SVG with only a viewBox, a relative size or no size at all", async () => {
    for (const [name, size] of [["box", 'viewBox="0 0 100 100"'], ["relative", 'width="100%" height="100%" viewBox="0 0 100 100"']]) assertThree(await measureColors(browser, save(`${name}.svg`, svg(three, size))));
    assert.deepEqual(await measureColors(browser, save("bare.svg", svg(`<rect width="300" height="150" fill="${blue}"/>`, ""))), [{ color: blue, share: 100 }]);
  });

  test("an SVG with HTML in a foreignObject, as drawing programs export text", async () => {
    const box = `<foreignObject x="50" width="50" height="100"><div xmlns="http://www.w3.org/1999/xhtml" style="width:50px;height:100px;background:${orange}"></div></foreignObject>`;
    assert.deepEqual(await measureColors(browser, save("foreign.svg", svg(rect(0, 50, blue) + box))), [{ color: blue, share: 50 }, { color: orange, share: 50 }]);
  });

  test("an SVG in UTF-8 with umlauts", async () => {
    // The style reaches the shape only if both are read as UTF-8.
    const content = `<title>Gr\u00fcn f\u00fcr \u00c4pfel</title><style>.gr\\FC n { fill: ${green} }</style><rect class="gr\u00fcn" width="100" height="100"/>`;
    assert.deepEqual(await measureColors(browser, save("umlauts.svg", svg(content))), [{ color: green, share: 100 }]);
  });

  test("a tiny SVG is drawn large enough that its edges do not count", async () => {
    const icon = svg(`<circle cx="4" cy="4" r="4" fill="${blue}"/>`, 'width="8" height="8"');
    assert.deepEqual(await measureColors(browser, save("tiny.svg", icon)), [{ color: blue, share: 100 }]);
  });

  test("PNG, JPEG and WebP", async () => {
    assertThree(await measureColors(browser, await picture("three.png", "image/png", 1000, 100, areas)));
    assertThree(await measureColors(browser, await picture("three.jpg", "image/jpeg", 1000, 100, areas)), 3);
    assertThree(await measureColors(browser, await picture("three.webp", "image/webp", 1000, 100, areas)), 3);
  });

  test("a picture reached through a link to another folder", async () => {
    const link = join(tempDir(), "logo.svg");
    symlinkSync(save("linked.svg", svg(three)), link);
    assertThree(await measureColors(browser, link));
  });

  test("a transparent ground does not count, and faint areas and edges add nothing", async () => {
    const logo = await picture("logo.png", "image/png", 200, 200, `c.fillStyle = "${blue}"; c.beginPath(); c.arc(100, 100, 80.5, 0, 7); c.fill(); c.globalAlpha = 0.2; c.fillStyle = "${orange}"; c.fillRect(0, 0, 40, 40);`);
    assert.deepEqual(await measureColors(browser, logo), [{ color: blue, share: 100 }]);
  });

  test("an area more opaque than not counts with its own color", async () => {
    const [first, second] = await measureColors(browser, save("veil.svg", svg(rect(0, 60, blue) + rect(60, 40, orange, 'fill-opacity="0.6"'))));
    assert.equal(first.color, blue);
    assert.ok(distance(second.color, orange) < 3, second.color);
    assert.equal(second.share, 40);
  });

  test("a completely transparent picture has no colors", async () => {
    assert.deepEqual(await measureColors(browser, await picture("clear.png", "image/png", 50, 50, "")), []);
  });

  test("nearly equal colors count as one with the most frequent value", async () => {
    const colors = await measureColors(browser, save("near.svg", svg(rect(0, 30, "#2151a1") + rect(30, 70, blue))));
    assert.deepEqual(colors, [{ color: blue, share: 100 }]);
  });

  test("dark colors that nobody can tell apart count as one, clearly different ones do not", async () => {
    const halves = (name, first, second) => measureColors(browser, save(name, svg(rect(0, 60, first) + rect(60, 40, second))));
    for (const second of ["#010101", "#020202", "#020002"]) assert.deepEqual(await halves("black.svg", "#000000", second), [{ color: "#000000", share: 100 }], second);
    for (const second of ["#030303", "#202020"]) assert.equal((await halves("dark.svg", "#000000", second)).length, 2, second);
  });

  test("at most 12 colors, largest first, none below 0.5%", async () => {
    const palette = Array.from({ length: 15 }, (_, i) => `hsl(${i * 24},70%,50%)`);
    const many = await measureColors(browser, save("many.svg", svg(palette.map((fill, i) => rect(i * 10, 10, fill)).join(""), 'width="150" height="100"')));
    assert.equal(many.length, 12);
    for (const [i, a] of many.entries()) for (const b of many.slice(i + 1)) assert.ok(distance(a.color, b.color) >= 3);
    const small = svg(rect(0, 989, blue) + rect(989, 4, orange) + rect(993, 7, green), 'width="1000" height="100" viewBox="0 0 1000 100"');
    assert.deepEqual((await measureColors(browser, save("small.svg", small))).map((c) => c.color), [blue, green]);
  });

  test("every pixel of a large picture counts", async () => {
    const columns = await picture("columns.png", "image/png", 4000, 4000, `c.fillStyle = "${blue}"; c.fillRect(0, 0, width, height); c.fillStyle = "${orange}"; for (let x = 1; x < width; x += 2) c.fillRect(x, 0, 1, height);`);
    assert.deepEqual((await measureColors(browser, columns)).sort((a, b) => a.color.localeCompare(b.color)), [{ color: blue, share: 50 }, { color: orange, share: 50 }]);
  });

  test("a large picture with a transparent part", async () => {
    const part = await picture("part.png", "image/png", 2500, 1500, `c.fillStyle = "${blue}"; c.fillRect(0, 0, 500, 500);`);
    assert.deepEqual(await measureColors(browser, part), [{ color: blue, share: 100 }]);
  });

  test("a large picture has no new colors", async () => {
    const checks = await picture(
      "checks.png",
      "image/png",
      3001,
      3001,
      `const data = c.createImageData(width, height);
       for (let y = 0; y < height; y++) for (let x = 0; x < width; x++) data.data.set((x + y) % 2 ? [32, 80, 160, 255] : [224, 112, 32, 255], 4 * (y * width + x));
       c.putImageData(data, 0, 0);`,
    );
    assert.deepEqual((await measureColors(browser, checks)).map((c) => c.color).sort(), [blue, orange]);
  });

  test("a photograph with very many colors is grouped quickly", { timeout: 30_000 }, async () => {
    const noise = await picture(
      "noise.png",
      "image/png",
      1600,
      1600,
      `const data = c.createImageData(width, height);
       let seed = 1;
       for (let i = 0; i < data.data.length; i++) data.data[i] = i % 4 === 3 ? 255 : i < data.data.length / 2 ? (seed = (seed * 48271) % 2147483647) % 256 : [32, 80, 160][i % 4];
       c.putImageData(data, 0, 0);`,
    );
    const colors = await measureColors(browser, noise);
    assert.equal(colors[0].color, blue);
    assert.ok(Math.abs(colors[0].share - 50) <= 1, JSON.stringify(colors));
  });

  test("a script does not run and an external address is not loaded", async () => {
    let connections = 0;
    const server = createServer((socket) => {
      connections++;
      socket.destroy();
    });
    await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
    // The tool's browser resolves no address at all, so it could not show that drawing itself loads nothing.
    const { chromium } = await loadPlaywright();
    const { browser: open } = await tryLaunch({ launch: (options) => chromium.launch({ ...options, args: [] }) });
    try {
      const outside = `http://127.0.0.1:${server.address().port}/a.png`;
      const run = `document.querySelector('rect').setAttribute('fill', '${orange}'); fetch('${outside}')`;
      const html = `<foreignObject width="10" height="10"><img xmlns="http://www.w3.org/1999/xhtml" width="10" height="10" alt="" src="${outside}" onerror="${run}"/></foreignObject>`;
      const active = `<style>@import url("${outside}"); circle { fill: url(${outside}#a) }</style><rect width="100" height="100" fill="${blue}" onload="${run}"/><image href="${outside}" width="10" height="10" onerror="${run}"/>${html}<script>${run}</script>`;
      const [first, ...rest] = await measureColors(open, save("active.svg", svg(active, 'width="100" height="100" onload="' + run + '"')));
      assert.deepEqual([first.color, first.share > 98, rest.filter((c) => c.color === orange)], [blue, true, []]); // The sign for the missing picture is small.
      assert.equal(connections, 0);
      // The control: opened as a document, the same file does reach the server, and its script and handlers run.
      const page = await open.newPage();
      await page.goto(pathToFileURL(join(dir, "active.svg")).href);
      await page.waitForTimeout(500);
      const fill = await page.evaluate(() => document.querySelector("rect").getAttribute("fill"));
      assert.deepEqual([connections > 0, fill], [true, orange]);
    } finally {
      await open.close();
      server.close();
    }
  });

  test("a drawing with a picture in a data address is still measured", async () => {
    const inside = readFileSync(await picture("inside.png", "image/png", 40, 40, `c.fillStyle = "${orange}"; c.fillRect(0, 0, width, height);`)).toString("base64");
    const colors = await measureColors(browser, save("embedded.svg", svg(`${rect(0, 100, blue)}<image href="data:image/png;base64,${inside}" width="40" height="40"/>`)));
    assert.deepEqual(colors, [{ color: blue, share: 84 }, { color: orange, share: 16 }]);
  });

  test("a file that is too large for the browser is an error that says what to do", async () => {
    const file = save("large.png", "");
    truncateSync(file, MOST_BYTES + 1);
    await assert.rejects(measureColors(browser, file), (error) => error.message.includes(file) && /50 MB.*smaller copy/.test(error.message));
  });

  test("a missing, damaged or other file is an error that names it", async () => {
    const whole = await picture("whole.png", "image/png", 1000, 100, areas);
    const jpeg = await picture("whole.jpg", "image/jpeg", 1000, 100, areas);
    const half = (from, name) => save(name, readFileSync(from).subarray(0, statSync(from).size >> 1));
    const bad = [join(dir, "nowhere.png"), half(whole, "half.png"), half(jpeg, "half.jpg"), save("junk.webp", "junk"), save("broken.svg", "<svg"), save("notes.txt", "text"), save("page.html", "<p>x</p>")];
    for (const file of bad) await assert.rejects(measureColors(browser, file), (error) => error.message.split(file).length === 2, file); // Named, and only once.
  });
});

describe("the command colors", () => {
  test("gives the colors of every image", async () => {
    const file = save("cli.svg", svg(three));
    const { code, json } = await runCli(["colors", file, file]);
    assert.equal(code, 0);
    assert.deepEqual(json.errors, []);
    assert.deepEqual(json.images.map((image) => image.file), [file, file]);
    assertThree(json.images[0].colors);
  });

  test("keeps the good results beside a bad file", async () => {
    const good = save("good.svg", svg(three));
    const bad = [join(dir, "gone.png"), save("damaged.png", "junk")];
    const { code, json } = await runCli(["colors", bad[0], good, bad[1]]);
    assert.equal(code, 1);
    assert.deepEqual(json.images.map((image) => image.file), [good]);
    assert.deepEqual(json.errors.map((error) => error.field), bad);
    for (const { field, message } of json.errors) assert.ok(message.includes(field), message);
  });

  test("needs an image", async () => {
    assert.equal((await runCli(["colors"])).code, 2);
  });
});
