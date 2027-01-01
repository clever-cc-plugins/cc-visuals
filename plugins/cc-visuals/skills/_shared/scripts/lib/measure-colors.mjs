// The colors of an image with their share, so that nobody has to guess them by eye.

import { readRegular } from "./assets.mjs";
import { MOST_BYTES, TOO_LARGE } from "./browser.mjs";
import { oklab } from "./color.mjs";

const MOST = 12;
const LEAST_SHARE = 0.5; // Percent.
const SAME = 3; // Colors closer than this count as one,
const STEPS = 2; // and so do colors whose sRGB channels differ by no more. Near black, OKLab tells apart what nobody can.
const TILE = 1024; // Pixels are read in squares of this side, which bounds the memory beside the picture itself.
const VECTOR_SIDE = 1000; // Drawings are drawn this long, or a small one would be mostly edges.

// Runs in an empty page and gets the picture as a data address. An SVG taken this way is only drawn: nothing of it
// runs or loads, and unlike one opened from a file, its HTML parts leave the canvas readable. Returns every color as a
// number, followed by the count of its pixels. A typed array, because a photograph has too many colors for an ordinary
// list to get out of the page quickly.
async function countPixels({ url, vector, vectorSide, tile }) {
  let picture;
  if (vector) {
    picture = new Image();
    picture.src = url;
    await picture.decode();
  } else picture = await createImageBitmap(await (await fetch(url)).blob()); // Unlike decode(), this refuses half a picture.
  const own = [picture.width || 1, picture.height || 1];
  const scale = vector ? vectorSide / Math.max(...own) : 1;
  const [width, height] = own.map((side) => Math.max(1, Math.floor(side * scale)));
  const context = new OffscreenCanvas(tile, tile).getContext("2d", { willReadFrequently: true });
  context.imageSmoothingEnabled = false; // Smoothing would mix colors that are not in the picture.
  const counts = new Map();
  for (let top = 0; top < height; top += tile)
    for (let left = 0; left < width; left += tile) {
      context.clearRect(0, 0, tile, tile);
      context.drawImage(picture, -left, -top, width, height);
      const { data } = context.getImageData(0, 0, Math.min(tile, width - left), Math.min(tile, height - top));
      for (let i = 0; i < data.length; i += 4) {
        if (data[i + 3] < 128) continue; // More transparent than not: the ground of a logo, its soft edges, faint areas.
        const color = (data[i] << 16) | (data[i + 1] << 8) | data[i + 2];
        counts.set(color, (counts.get(color) ?? 0) + 1);
      }
    }
  const pairs = new Uint32Array(2 * counts.size);
  let i = 0;
  for (const [color, count] of counts) {
    pairs[i++] = color;
    pairs[i++] = count;
  }
  return pairs;
}

// Each color joins the most frequent one that is nearly equal to it, by either measure. Those are looked up in two
// grids, one of OKLab and one of sRGB, because a photograph has too many colors to compare each with all.
function group(pairs) {
  const groups = [];
  const [looks, values] = [new Map(), new Map()];
  const key = (x, y, z) => (x * 1000 + y) * 1000 + z;
  const put = (cells, cell, leader) => (cells.has(cell) ? cells.get(cell).push(leader) : cells.set(cell, [leader]));
  // The most frequent of `found` and the leaders that fit, in the cells that reach `reach` to each side of `at`.
  const search = (cells, size, at, reach, fits, found) => {
    const [from, to] = [at.map((v) => Math.floor((v - reach) / size)), at.map((v) => Math.floor((v + reach) / size))];
    for (let x = from[0]; x <= to[0]; x++)
      for (let y = from[1]; y <= to[1]; y++)
        for (let z = from[2]; z <= to[2]; z++) for (const leader of cells.get(key(x, y, z)) ?? []) if ((!found || leader.rank < found.rank) && fits(leader)) found = leader;
    return found;
  };
  const CELL = 8; // Of sRGB.
  let total = 0;
  const mostFirst = Uint32Array.from({ length: pairs.length / 2 }, (_, i) => 2 * i).sort((x, y) => pairs[y + 1] - pairs[x + 1]);
  for (const i of mostFirst) {
    const [number, count] = [pairs[i], pairs[i + 1]];
    total += count;
    const color = `#${number.toString(16).padStart(6, "0")}`;
    const at = oklab(color);
    const rgb = [number >> 16, (number >> 8) & 255, number & 255];
    let found = search(looks, SAME, at, SAME, (leader) => Math.hypot(at[0] - leader.at[0], at[1] - leader.at[1], at[2] - leader.at[2]) < SAME);
    found = search(values, CELL, rgb, STEPS, (leader) => rgb.every((v, c) => Math.abs(v - leader.rgb[c]) <= STEPS), found);
    if (found) found.count += count;
    else {
      const leader = { color, at, rgb, count, rank: groups.length };
      groups.push(leader);
      put(looks, key(...at.map((v) => Math.floor(v / SAME))), leader);
      put(values, key(...rgb.map((v) => Math.floor(v / CELL))), leader);
    }
  }
  return groups
    .map(({ color, count }) => ({ color, share: (100 * count) / total }))
    .filter(({ share }) => share >= LEAST_SHARE)
    .sort((x, y) => y.share - x.share)
    .slice(0, MOST)
    .map(({ color, share }) => ({ color, share: Number(share.toFixed(1)) }));
}

// `share` is the percentage of the pixels that are not transparent.
export async function measureColors(browser, file) {
  if (!/\.(png|jpe?g|webp|svg)$/i.test(file)) throw new Error(`${file} is not a PNG, JPEG, WebP or SVG file`);
  let read;
  try {
    read = readRegular(file, MOST_BYTES);
  } catch (error) {
    throw new Error(`${file} cannot be read: ${error.code}`); // Its message would name the file a second time.
  }
  if (read.isTooLarge) throw new Error(`${file} cannot be measured: it has ${TOO_LARGE}. Use a smaller copy.`);
  if (!read.data) throw new Error(`${file} cannot be read: it is not a file`);
  const vector = /\.svg$/i.test(file);
  const url = `data:${vector ? "image/svg+xml" : "application/octet-stream"};base64,${read.data.toString("base64")}`;
  let context;
  try {
    context = await browser.newContext();
    const page = await context.newPage();
    return group(await page.evaluate(countPixels, { url, vector, vectorSide: VECTOR_SIDE, tile: TILE }));
  } catch (error) {
    throw new Error(`${file} cannot be measured: ${error.message.split("\n")[0]}`);
  } finally {
    await context?.close().catch(() => {}); // Without a browser this fails too, and would hide the error above.
  }
}
