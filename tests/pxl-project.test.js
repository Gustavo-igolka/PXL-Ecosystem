import test from "node:test";
import assert from "node:assert/strict";
import {
  parsePxlProject,
  serializePxlProject,
  PXL_PROJECT_FORMAT,
  PXL_PROJECT_VERSION
} from "../src/core/pxl-project.js";

const fixedMetadata = {
  name: "Robot",
  createdAt: "2026-12-16T00:00:00.000Z",
  updatedAt: "2026-12-16T00:01:00.000Z"
};

test(".pxl serializer writes the versioned project envelope", () => {
  const source = "VERSION 3.0\nCANVAS 8, 8\nCOLOR #FF0000\nPIXEL 1, 2";
  const text = serializePxlProject(source, fixedMetadata);
  const parsed = JSON.parse(text);
  assert.equal(parsed.format, PXL_PROJECT_FORMAT);
  assert.equal(parsed.formatVersion, PXL_PROJECT_VERSION);
  assert.deepEqual(parsed.metadata, fixedMetadata);
  assert.equal(parsed.source, source);
});

test(".pxl roundtrip preserves source bytes and metadata", () => {
  const source = "VERSION 3.0\n// draft with unicode: робот\nCANVAS 8, 8\n";
  const result = parsePxlProject(serializePxlProject(source, fixedMetadata));
  assert.equal(result.source, source);
  assert.deepEqual(result.metadata, fixedMetadata);
});

test(".pxl can preserve an unfinished source draft", () => {
  const source = "VERSION 3.0\nIF 1 THEN\n";
  assert.equal(parsePxlProject(serializePxlProject(source, fixedMetadata)).source, source);
});

test(".pxl supports PXL 2.0 source without rewriting it", () => {
  const source = "CANVAS 4 4\nCOLOR #00FF00\nPIXEL 2 2";
  assert.equal(parsePxlProject(serializePxlProject(source, fixedMetadata)).source, source);
});

test(".pxl parser rejects malformed JSON, foreign formats and unsupported versions", () => {
  assert.throws(() => parsePxlProject("{"), SyntaxError);
  assert.throws(() => parsePxlProject(JSON.stringify({
    format: "OTHER", formatVersion: 1, metadata: fixedMetadata, source: ""
  })), /не файл проекта PXL/i);
  assert.throws(() => parsePxlProject(JSON.stringify({
    format: PXL_PROJECT_FORMAT, formatVersion: 99, metadata: fixedMetadata, source: ""
  })), /Неподдерживаемая версия/);
});

test(".pxl parser rejects unknown envelope fields and malformed metadata", () => {
  const base = JSON.parse(serializePxlProject("", fixedMetadata));
  assert.throws(() => parsePxlProject(JSON.stringify({ ...base, extra: true })), /Структура/);
  assert.throws(() => serializePxlProject("", { ...fixedMetadata, owner: "someone" }), /Неизвестное поле/);
  assert.throws(() => serializePxlProject("", { ...fixedMetadata, name: "" }), /Имя проекта/);
  assert.throws(() => serializePxlProject("", { ...fixedMetadata, createdAt: "yesterday" }), /ISO 8601/);
});

test(".pxl enforces source and container size limits", () => {
  assert.throws(() => serializePxlProject("x".repeat(100001), fixedMetadata), RangeError);
  assert.throws(() => parsePxlProject(" ".repeat(120001)), RangeError);
});

test(".pxl defaults metadata when omitted", () => {
  const parsed = parsePxlProject(serializePxlProject("CANVAS 1 1"));
  assert.equal(parsed.metadata.name, "Untitled");
  assert.ok(Number.isFinite(Date.parse(parsed.metadata.createdAt)));
  assert.equal(parsed.metadata.createdAt, parsed.metadata.updatedAt);
});
