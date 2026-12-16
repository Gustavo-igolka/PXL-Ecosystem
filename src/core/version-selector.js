import { createPxlError } from "./errors.js";

const PXL_3_HEADER = /^VERSION[ \t]+3\.0$/;
const PXL_2_HEADER = /^VERSION[ \t]+2\.0$/;

/**
 * Select the PXL dialect before lexing.
 *
 * PXL 3.0 headers are recognized only on the first physical line. If no
 * supported header is present, the original source is returned unchanged
 * for the PXL 2.0 compatibility path.
 */
export function selectPxlVersion(source) {
  if (typeof source !== "string") {
    throw new TypeError("PXL source must be a string.");
  }

  const firstLineEnd = source.search(/\r\n|\n|\r/);
  const hasLineEnding = firstLineEnd !== -1;
  const firstLine = hasLineEnding ? source.slice(0, firstLineEnd) : source;
  const lineEnding = hasLineEnding
    ? source.slice(firstLineEnd).match(/^\r\n|^\r|^\n/)[0]
    : "";

  const comparableLine = firstLine
    .replace(/^\uFEFF/, "")
    .replace(/^[ \t]+|[ \t]+$/g, "");

  if (PXL_3_HEADER.test(comparableLine)) {
    return {
      version: "3.0",
      source: hasLineEnding ? source.slice(firstLineEnd + lineEnding.length) : "",
      headerLine: 1,
      error: null
    };
  }

  if (PXL_2_HEADER.test(comparableLine)) {
    return {
      version: null,
      source: null,
      headerLine: 1,
      error: createPxlError("E024", 1)
    };
  }

  return {
    version: "2.0",
    source,
    headerLine: null,
    error: null
  };
}
