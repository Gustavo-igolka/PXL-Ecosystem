import test from "node:test";
import assert from "node:assert/strict";
import { generatePxl3Source } from "../src/core/manual-pxl-generator.js";
import { parsePxlSource } from "../src/core/pxl-parser.js";
import { executePxl3 } from "../src/core/pxl3-runtime.js";

function raster(width, height, pixels = {}) {
  const data = new Uint8ClampedArray(width * height * 4);
  for (const [key, color] of Object.entries(pixels)) {
    const [x, y] = key.split(",").map(Number);
    const offset = (y * width + x) * 4;
    data.set([...color, 255], offset);
  }
  return data;
}

test("manual PXL generator: blank raster produces only a canvas", () => {
  const result = generatePxl3Source(2, 2, raster(2, 2));
  assert.equal(result.error, null);
  assert.equal(result.source, "VERSION 3.0\nCANVAS 2, 2");
});

test("manual PXL generator: horizontal same-color runs become RECT", () => {
  const result = generatePxl3Source(3, 1, raster(3, 1, {
    "0,0": [255, 0, 0],
    "1,0": [255, 0, 0],
    "2,0": [255, 0, 0]
  }));
  assert.equal(result.error, null);
  assert.match(result.source, /RECT 0, 0, 2, 0/);
  assert.doesNotMatch(result.source, /PIXEL/);
});

test("manual PXL generator: identical runs merge vertically", () => {
  const pixels = {};
  for (let y = 0; y < 3; y += 1) {
    for (let x = 1; x < 3; x += 1) pixels[x + "," + y] = [18, 52, 86];
  }
  const result = generatePxl3Source(4, 3, raster(4, 3, pixels));
  assert.equal(result.error, null);
  assert.match(result.source, /RECT 1, 0, 2, 2/);
  assert.equal((result.source.match(/RECT/g) || []).length, 1);
});

test("manual PXL generator: transparent pixels are omitted and colors are grouped", () => {
  const result = generatePxl3Source(3, 1, raster(3, 1, {
    "0,0": [255, 0, 0],
    "2,0": [0, 0, 255]
  }));
  assert.equal(result.error, null);
  assert.match(result.source, /COLOR #0000FF/);
  assert.match(result.source, /COLOR #FF0000/);
  assert.equal((result.source.match(/PIXEL/g) || []).length, 2);
});

test("manual PXL generator: rejects unsupported dimensions and malformed RGBA", () => {
  assert.throws(() => generatePxl3Source(513, 1, new Uint8ClampedArray(513 * 4)), RangeError);
  assert.throws(() => generatePxl3Source(1, 1, []), TypeError);
});

test("manual PXL generator: reports output exceeding the PXL source limit", () => {
  const width = 100, height = 100;
  const data = new Uint8ClampedArray(width * height * 4);
  for (let y = 0; y < height; y += 1) {
    for (let x = 0; x < width; x += 1) {
      const offset = (y * width + x) * 4;
      const value = (x + y) % 2 ? 255 : 0;
      data.set([value, value, value, 255], offset);
    }
  }
  const result = generatePxl3Source(width, height, data);
  assert.equal(result.source, null);
  assert.equal(result.error?.code, "E001");
});


test("manual PXL generator: generated source renders byte-identical RGBA", () => {
  const original = raster(5, 3, {
    "0,0": [255, 0, 0], "1,0": [255, 0, 0], "2,0": [255, 0, 0],
    "0,1": [255, 0, 0], "1,1": [255, 0, 0], "2,1": [255, 0, 0],
    "4,1": [0, 0, 255], "4,2": [0, 0, 255],
    "2,2": [0, 255, 0]
  });
  const generated = generatePxl3Source(5, 3, original);
  assert.equal(generated.error, null);
  const parsed = parsePxlSource(generated.source);
  assert.equal(parsed.error, null, JSON.stringify(parsed.error));
  const rendered = executePxl3(parsed.program);
  assert.equal(rendered.error, null, JSON.stringify(rendered.error));
  assert.deepEqual(rendered.pixels, original);
});
