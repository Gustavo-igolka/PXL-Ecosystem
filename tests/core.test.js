import test from "node:test";
import assert from "node:assert/strict";
import { lexPxl3 } from "../src/core/pxl3-lexer.js";
import { parsePxl3 } from "../src/core/pxl3-parser.js";
import { analyzePxl3 } from "../src/core/pxl3-semantic.js";
import { selectPxlVersion } from "../src/core/version-selector.js";
import { parsePxlSource } from "../src/core/pxl-parser.js";
import { parsePxl2 } from "../src/core/pxl2-parser.js";

function parse3(source) {
  const lexical = lexPxl3(source);
  if (lexical.error) return { error: lexical.error };
  return parsePxl3(lexical.tokens);
}
function analyze3(source) {
  const parsed = parse3(source);
  return parsed.error ? parsed : analyzePxl3(parsed.ast);
}

const semanticCases = [
  ["valid integer variable", "VAR x = 4\nPIXEL x, 2", null],
  ["valid color variable", "VAR ink = #FF00AA\nCOLOR ink", null],
  ["undeclared variable", "PIXEL missing, 2", "SEM001"],
  ["duplicate global", "VAR x = 1\nVAR x = 2", "SEM002"],
  ["nested shadowing rejected", "VAR x = 1\nIF 1 THEN\nVAR x = 2\nEND", "SEM002"],
  ["sibling branch locals allowed", "IF 1 THEN\nVAR a = 1\nELSE\nVAR a = 2\nEND", null],
  ["assignment type is stable", "VAR x = 1\nx = #FFFFFF", "SEM003"],
  ["drawing coordinates require integers", "PIXEL #FFFFFF, 1", "SEM003"],
  ["COLOR requires color", "COLOR 123", "SEM003"],
  ["procedure arity", "FUNC paint(x)\nPIXEL x, 0\nEND\nCALL paint()", "SEM005"],
  ["procedure parameter type inferred", "FUNC paint(x)\nPIXEL x, 0\nEND\nCALL paint(#FFFFFF)", "SEM003"],
  ["unknown procedure", "CALL missing()", "SEM004"],
  ["direct recursion", "FUNC a()\nCALL a()\nEND", "SEM006"],
  ["indirect recursion", "FUNC a()\nCALL b()\nEND\nFUNC b()\nCALL a()\nEND", "SEM006"],
  ["forward procedure call", "CALL later()\nFUNC later()\nFILL\nEND", null],
  ["global visible inside procedure", "FUNC paint()\nPIXEL x, 0\nEND\nVAR x = 3", null],
  ["procedure cannot read a global before initialization", "CALL paint()\nVAR x = 3\nFUNC paint()\nPIXEL x, 0\nEND", "SEM015"],
  ["procedure cannot assign a global before initialization", "CALL set()\nVAR x = 3\nFUNC set()\nx = 4\nEND", "SEM015"],
  ["transitive procedure dependency cannot read a later global", "CALL outer()\nVAR x = 3\nFUNC outer()\nCALL inner()\nEND\nFUNC inner()\nPIXEL x, 0\nEND", "SEM015"],
  ["global is readable after initialization before procedure call", "VAR x = 3\nCALL paint()\nFUNC paint()\nPIXEL x, 0\nEND", null],
  ["FOR variable is read-only", "FOR i IN 0..2\ni = 1\nEND", "SEM007"],
  ["FOR variable not visible after loop", "FOR i IN 0..2\nPIXEL i, 0\nEND\nPIXEL i, 0", "SEM001"],
  ["division by zero constant", "VAR x = 10 / 0", "SEM009"],
  ["integer overflow constant", "VAR x = 9007199254740991 + 1", "SEM008"],
  ["logical condition must be integer", "IF #FFFFFF THEN\nFILL\nEND", "SEM003"],
  ["OR short-circuits constant division by zero", "VAR x = 1 OR (1 / 0)", null],
  ["AND short-circuits constant division by zero", "VAR x = 0 AND (1 / 0)", null],
  ["short-circuit still type-checks unreachable operand", "VAR x = 1 OR #FFFFFF", "SEM003"],
  ["function and variable namespaces are separate", "VAR draw = 1\nFUNC draw()\nFILL\nEND\nCALL draw()", null]
];

for (const [name, source, expectedCode] of semanticCases) {
  test("semantic: " + name, () => {
    const result = analyze3(source);
    if (expectedCode === null) assert.equal(result.error, null, JSON.stringify(result.error));
    else assert.equal(result.error?.code, expectedCode, JSON.stringify(result.error));
  });
}

const parserCases = [
  ["simple drawing program", "CANVAS 16, 16\nCOLOR #FF0000\nPIXEL 1, 2", true],
  ["VAR and assignment", "VAR x = 4\nx = x + 1", true],
  ["IF with ELSEIF and ELSE", "IF x == 1 THEN\nPIXEL 1, 1\nELSEIF x == 2 THEN\nPIXEL 2, 2\nELSE\nCLEAR\nEND", true],
  ["FOR with negative bound", "FOR i IN -2..3\nPIXEL i, 0\nEND", true],
  ["procedure and CALL", "FUNC draw(x, y)\nPIXEL x, y\nEND\nCALL draw(1, 2)", true],
  ["NOT binds around equality", "IF NOT x == 5 THEN\nFILL\nEND", true],
  ["mixed comparison is accepted", "VAR x = a < b == c", true],
  ["comparison chain is rejected", "VAR x = a < b < c", false],
  ["equality chain is rejected", "VAR x = a == b == c", false],
  ["expression-level call is rejected", "VAR x = draw(1)", false],
  ["nested FUNC is rejected", "IF x THEN\nFUNC f()\nEND\nEND", false],
  ["missing END is rejected", "IF x THEN\nFILL", false]
];
for (const [name, source, shouldParse] of parserCases) {
  test("parser: " + name, () => {
    const result = parse3(source);
    assert.equal(!result.error, shouldParse, JSON.stringify(result.error));
  });
}

const lexerCases = [
  ["synthetic newline after command", "FILL", ["FILL", "NEWLINE", "EOF"]],
  ["synthetic newline after END", "IF x THEN\nEND", null],
  ["synthetic newline after EOF comment", "// final comment", ["NEWLINE", "EOF"]],
  ["color literal at EOF", "COLOR #FFFFFF", ["COLOR", "COLOR_LITERAL", "NEWLINE", "EOF"]],
  ["empty input", "", ["EOF"]],
  ["CRLF is one newline", "FILL\r\nCLEAR", null]
];
for (const [name, source, expectedTypes] of lexerCases) {
  test("lexer: " + name, () => {
    const result = lexPxl3(source);
    assert.equal(result.error, null);
    if (expectedTypes) assert.deepEqual(result.tokens.map(token => token.type), expectedTypes);
    if (name === "synthetic newline after END") assert.equal(result.tokens.at(-2).type, "NEWLINE");
    if (name === "CRLF is one newline") assert.equal(result.tokens.filter(token => token.type === "NEWLINE").length, 2);
  });
}

test("version selector: no header preserves PXL 2.0 source", () => {
  const source = "CANVAS 8 8";
  const result = selectPxlVersion(source);
  assert.equal(result.version, "2.0");
  assert.equal(result.source, source);
});
test("version selector: VERSION 3.0 is removed", () => {
  const result = selectPxlVersion("VERSION 3.0\nCANVAS 8, 8");
  assert.equal(result.version, "3.0");
  assert.equal(result.source, "CANVAS 8, 8");
});
test("version selector: explicit VERSION 2.0 returns E024", () => {
  const result = selectPxlVersion("VERSION 2.0\nCANVAS 8 8");
  assert.equal(result.error?.code, "E024");
  assert.equal(result.error?.line, 1);
});
test("version selector: header after a blank line is not selected", () => {
  const source = "\nVERSION 3.0\nCANVAS 8, 8";
  const result = selectPxlVersion(source);
  assert.equal(result.version, "2.0");
  assert.equal(result.source, source);
});

test("source pipeline: PXL 3.0 reaches semantic AST", () => {
  const result = parsePxlSource("VERSION 3.0\nVAR x = 3\nPIXEL x, 2");
  assert.equal(result.version, "3.0");
  assert.equal(result.error, null);
  assert.equal(result.program.type, "Program");
});
test("source pipeline: semantic errors stop the pipeline", () => {
  const result = parsePxlSource("VERSION 3.0\nPIXEL missing, 2");
  assert.equal(result.error?.code, "SEM001");
  assert.equal(result.program, null);
});
test("source pipeline: PXL 2.0 path remains active without header", () => {
  const result = parsePxlSource("CANVAS 4 4\nPIXEL 1 1");
  assert.equal(result.version, "2.0");
  assert.equal(result.error, null);
  assert.equal(result.program.w, 4);
});
test("source pipeline: explicit VERSION 2.0 is rejected with E024", () => {
  const result = parsePxlSource("VERSION 2.0\nCANVAS 4 4");
  assert.equal(result.error?.code, "E024");
});

test("PXL 2.0 compatibility: existing parser still accepts core drawing commands", () => {
  const result = parsePxl2("CANVAS 4 4\nCOLOR #FF0000\nPIXEL 1 1\nFILL");
  assert.equal(result.error, undefined);
  assert.equal(result.w, 4);
  assert.equal(result.h, 4);
  assert.equal(result.ops.length, 2);
});
test("PXL 2.0 compatibility: legacy argument errors remain E003", () => {
  const result = parsePxl2("CANVAS 4 4\nPIXEL 1 2 3");
  assert.equal(result.error?.code, "E003");
  assert.equal(result.error?.line, 2);
});
test("PXL 2.0 compatibility: unknown commands remain E009", () => {
  const result = parsePxl2("CANVAS 4 4\nWAT 1");
  assert.equal(result.error?.code, "E009");
  assert.equal(result.error?.line, 2);
});
test("PXL 2.0 compatibility: comments remain ignored", () => {
  const result = parsePxl2("# comment\nCANVAS 4 4\n// comment\nPIXEL 1 1");
  assert.equal(result.error, undefined);
  assert.equal(result.ops.length, 1);
});


test("source pipeline: PXL 3.0 enforces the shared 100000-character limit", () => {
  const result = parsePxlSource("VERSION 3.0\\n" + " ".repeat(100000));
  assert.equal(result.version, "3.0");
  assert.equal(result.error?.code, "E001");
  assert.equal(result.error?.line, 0);
  assert.equal(result.program, null);
});
