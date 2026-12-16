import test from "node:test";
import assert from "node:assert/strict";
import { parsePxlSource } from "../src/core/pxl-parser.js";
import { executePxl3 } from "../src/core/pxl3-runtime.js";

function run(source, options) {
  const parsed = parsePxlSource("VERSION 3.0\n" + source);
  assert.equal(parsed.error, null, JSON.stringify(parsed.error));
  return executePxl3(parsed.program, options);
}
function pixel(result, x, y) {
  const i = (y * result.width + x) * 4;
  return Array.from(result.pixels.slice(i, i + 4));
}

test("runtime: CANVAS and PIXEL produce RGBA", () => {
  const result = run("CANVAS 4, 3\nCOLOR #FF0000\nPIXEL 2, 1");
  assert.equal(result.error, null);
  assert.deepEqual(pixel(result, 2, 1), [255, 0, 0, 255]);
  assert.deepEqual(pixel(result, 1, 1), [0, 0, 0, 0]);
});
test("runtime: RECT uses inclusive normalized bounds", () => {
  const result = run("CANVAS 4, 4\nCOLOR #00FF00\nRECT 3, 3, 1, 1");
  assert.equal(result.error, null);
  assert.deepEqual(pixel(result, 1, 1), [0, 255, 0, 255]);
  assert.deepEqual(pixel(result, 3, 3), [0, 255, 0, 255]);
  assert.deepEqual(pixel(result, 0, 0), [0, 0, 0, 0]);
});
test("runtime: CLEAR preserves current color", () => {
  const result = run("CANVAS 2, 1\nCOLOR #123456\nFILL\nCLEAR\nPIXEL 1, 0");
  assert.equal(result.error, null);
  assert.deepEqual(pixel(result, 0, 0), [0, 0, 0, 0]);
  assert.deepEqual(pixel(result, 1, 0), [18, 52, 86, 255]);
});
test("runtime: IF executes only selected branch", () => {
  const result = run("CANVAS 2, 1\nIF 0 THEN\nPIXEL 0, 0\nELSE\nPIXEL 1, 0\nEND");
  assert.equal(result.error, null);
  assert.deepEqual(pixel(result, 0, 0), [0, 0, 0, 0]);
  assert.deepEqual(pixel(result, 1, 0), [0, 0, 0, 255]);
});
test("runtime: FOR is inclusive and ascending", () => {
  const result = run("CANVAS 4, 1\nFOR i IN 0..3\nPIXEL i, 0\nEND");
  assert.equal(result.error, null);
  for (let x = 0; x < 4; x++) assert.deepEqual(pixel(result, x, 0), [0, 0, 0, 255]);
});
test("runtime: procedure reads a global after its initialization", () => {
  const result = run("CANVAS 2, 1\nVAR x = 1\nCALL paint()\nFUNC paint()\nPIXEL x, 0\nEND");
  assert.equal(result.error, null);
  assert.deepEqual(pixel(result, 1, 0), [0, 0, 0, 255]);
});

test("runtime: procedure parameters and forward declarations execute", () => {
  const result = run("CANVAS 3, 1\nCALL paint(2)\nFUNC paint(x)\nPIXEL x, 0\nEND");
  assert.equal(result.error, null);
  assert.deepEqual(pixel(result, 2, 0), [0, 0, 0, 255]);
});
test("runtime: short-circuit OR avoids evaluating right operand", () => {
  const result = run("CANVAS 1, 1\nVAR zero = 0\nIF 1 OR (1 / zero) THEN\nPIXEL 0, 0\nEND");
  assert.equal(result.error, null);
  assert.deepEqual(pixel(result, 0, 0), [0, 0, 0, 255]);
});
test("runtime: literal division by zero is skipped by OR short-circuit", () => {
  const result = run("CANVAS 1, 1\nIF 1 OR (1 / 0) THEN\nPIXEL 0, 0\nEND");
  assert.equal(result.error, null);
  assert.deepEqual(pixel(result, 0, 0), [0, 0, 0, 255]);
});

test("runtime: literal division by zero is skipped by AND short-circuit", () => {
  const result = run("CANVAS 1, 1\nIF 0 AND (1 / 0) THEN\nPIXEL 0, 0\nEND");
  assert.equal(result.error, null);
  assert.deepEqual(pixel(result, 0, 0), [0, 0, 0, 0]);
});

test("runtime: dynamic division by zero returns a runtime diagnostic", () => {
  const result = run("CANVAS 1, 1\nVAR zero = 0\nVAR value = 1 / zero");
  assert.equal(result.error?.code, "RUN013");
  assert.equal(result.pixels, null);
});
test("runtime: graphics command before CANVAS is rejected", () => {
  const result = run("PIXEL 0, 0\nCANVAS 1, 1");
  assert.equal(result.error?.code, "RUN003");
  assert.equal(result.pixels, null);
});
test("runtime: CANVAS is required", () => {
  const result = run("VAR x = 1");
  assert.equal(result.error?.code, "RUN003");
});
test("runtime: tick budget stops unbounded work", () => {
  const result = run("CANVAS 1, 1\nFOR i IN 0..100\nVAR x = i\nEND", { maxTicks: 20 });
  assert.equal(result.error?.code, "RUN005");
});
test("runtime: integer overflow is rejected", () => {
  const result = run("CANVAS 1, 1\nVAR a = 9007199254740991\nVAR b = a + 1");
  assert.equal(result.error?.code, "RUN010");
});

test("runtime: LINE clips to the canvas", () => {
  const result = run("CANVAS 3, 1\nLINE -4, 0, 4, 0");
  assert.equal(result.error, null);
  for (let x = 0; x < 3; x++) assert.deepEqual(pixel(result, x, 0), [0, 0, 0, 255]);
});
test("runtime: OUTLINE draws only the border", () => {
  const result = run("CANVAS 3, 3\nOUTLINE 0, 0, 2, 2");
  assert.equal(result.error, null);
  assert.deepEqual(pixel(result, 0, 0), [0, 0, 0, 255]);
  assert.deepEqual(pixel(result, 1, 1), [0, 0, 0, 0]);
  assert.deepEqual(pixel(result, 2, 2), [0, 0, 0, 255]);
});
test("runtime: CIRCLE fills an integer disk", () => {
  const result = run("CANVAS 3, 3\nCIRCLE 1, 1, 1");
  assert.equal(result.error, null);
  assert.deepEqual(pixel(result, 1, 1), [0, 0, 0, 255]);
  assert.deepEqual(pixel(result, 0, 0), [0, 0, 0, 0]);
  assert.deepEqual(pixel(result, 0, 1), [0, 0, 0, 255]);
});
test("runtime: ERASE makes a pixel transparent", () => {
  const result = run("CANVAS 1, 1\nFILL\nERASE 0, 0");
  assert.equal(result.error, null);
  assert.deepEqual(pixel(result, 0, 0), [0, 0, 0, 0]);
});
test("runtime: descending FOR range executes zero iterations", () => {
  const result = run("CANVAS 1, 1\nFOR i IN 3..1\nPIXEL 0, 0\nEND");
  assert.equal(result.error, null);
  assert.deepEqual(pixel(result, 0, 0), [0, 0, 0, 0]);
});

test("runtime: full-size FILL is charged as one command, not per pixel", () => {
  const result = run("CANVAS 512, 512\nFILL");
  assert.equal(result.error, null);
  assert.equal(result.width, 512);
  assert.equal(result.height, 512);
  assert.equal(result.ticks, 4);
  assert.deepEqual(pixel(result, 511, 511), [0, 0, 0, 255]);
});

test("runtime: full-size CLEAR is charged as one command, not per pixel", () => {
  const result = run("CANVAS 512, 512\nFILL\nCLEAR");
  assert.equal(result.error, null);
  assert.equal(result.ticks, 5);
  assert.deepEqual(pixel(result, 511, 511), [0, 0, 0, 0]);
});

test("runtime: procedure invocation has its own execution tick", () => {
  const result = run("CANVAS 1, 1\nCALL paint()\nFUNC paint()\nPIXEL 0, 0\nEND");
  assert.equal(result.error, null);
  assert.equal(result.ticks, 8);
});

test("runtime: graphics-before-CANVAS error takes precedence over argument evaluation", () => {
  const result = run("VAR zero = 0\nPIXEL (1 / zero), 0\nCANVAS 1, 1");
  assert.equal(result.error?.code, "RUN003");
});

test("runtime: duplicate CANVAS error takes precedence over argument evaluation", () => {
  const result = run("CANVAS 1, 1\nVAR zero = 0\nCANVAS (1 / zero), 1");
  assert.equal(result.error?.code, "RUN004");
});


test("runtime: LINE clips vertical and diagonal segments", () => {
  const vertical = run("CANVAS 3, 3\nLINE 1, -4, 1, 4");
  assert.equal(vertical.error, null);
  for (let y = 0; y < 3; y++) assert.deepEqual(pixel(vertical, 1, y), [0, 0, 0, 255]);

  const diagonal = run("CANVAS 3, 3\nLINE -4, -4, 4, 4");
  assert.equal(diagonal.error, null);
  for (let i = 0; i < 3; i++) assert.deepEqual(pixel(diagonal, i, i), [0, 0, 0, 255]);
  assert.deepEqual(pixel(diagonal, 0, 1), [0, 0, 0, 0]);
});

test("runtime: LINE completely outside the canvas draws nothing", () => {
  const result = run("CANVAS 3, 3\nLINE -5, -2, 5, -2\nLINE 4, -5, 4, 5");
  assert.equal(result.error, null);
  for (let y = 0; y < 3; y++) {
    for (let x = 0; x < 3; x++) assert.deepEqual(pixel(result, x, y), [0, 0, 0, 0]);
  }
});

test("runtime: RECT clips partially visible bounds and ignores disjoint bounds", () => {
  const result = run("CANVAS 3, 3\nRECT -2, -1, 1, 1\nRECT 5, 5, 7, 7");
  assert.equal(result.error, null);
  for (let y = 0; y <= 1; y++) {
    for (let x = 0; x <= 1; x++) assert.deepEqual(pixel(result, x, y), [0, 0, 0, 255]);
  }
  for (let y = 0; y < 3; y++) {
    for (let x = 0; x < 3; x++) {
      if (x > 1 || y > 1) assert.deepEqual(pixel(result, x, y), [0, 0, 0, 0]);
    }
  }
});

test("runtime: OUTLINE clips visible edges without inventing canvas borders", () => {
  const result = run("CANVAS 3, 3\nOUTLINE -1, -1, 2, 2");
  assert.equal(result.error, null);
  assert.deepEqual(pixel(result, 2, 0), [0, 0, 0, 255]);
  assert.deepEqual(pixel(result, 2, 1), [0, 0, 0, 255]);
  assert.deepEqual(pixel(result, 2, 2), [0, 0, 0, 255]);
  assert.deepEqual(pixel(result, 0, 2), [0, 0, 0, 255]);
  assert.deepEqual(pixel(result, 1, 1), [0, 0, 0, 0]);
});


test("runtime: raster-work budget stops repeated full-canvas operations", () => {
  const result = run("CANVAS 512, 512\nFOR i IN 0..1\nFILL\nEND", { maxRasterWork: 300_000 });
  assert.equal(result.error?.code, "RUN014");
  assert.equal(result.pixels, null);
});

test("runtime: full-size maximum-radius circle stays within default raster-work budget", () => {
  const result = run("CANVAS 512, 512\nCIRCLE 256, 256, 512");
  assert.equal(result.error, null);
  assert.deepEqual(pixel(result, 256, 256), [0, 0, 0, 255]);
});


test("runtime: LINE clips safe-integer extreme coordinates", () => {
  const result = run("CANVAS 3, 3\nLINE -9007199254740991, -9007199254740991, 9007199254740991, 9007199254740991");
  assert.equal(result.error, null);
  for (let i = 0; i < 3; i++) assert.deepEqual(pixel(result, i, i), [0, 0, 0, 255]);
});


test("runtime: LINE clips extreme anti-diagonal coordinates exactly", () => {
  const result = run("CANVAS 3, 3\\nLINE -9007199254740991, 9007199254740991, 9007199254740991, -9007199254740991");
  assert.equal(result.error, null);
  for (let i = 0; i < 3; i++) assert.deepEqual(pixel(result, i, 2 - i), [0, 0, 0, 255]);
});

test("runtime: LINE clips extreme shallow coordinates without precision loss", () => {
  const result = run("CANVAS 3, 3\\nLINE -9007199254740991, 0, 9007199254740991, 2");
  assert.equal(result.error, null);
  for (let x = 0; x < 3; x++) assert.deepEqual(pixel(result, x, 1), [0, 0, 0, 255]);
});
