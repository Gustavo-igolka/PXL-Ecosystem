import { selectPxlVersion } from "./version-selector.js";
import { parsePxl2 } from "./pxl2-parser.js";
import { lexPxl3 } from "./pxl3-lexer.js";
import { parsePxl3 } from "./pxl3-parser.js";
import { analyzePxl3 } from "./pxl3-semantic.js";
import { createPxlError } from "./errors.js";

const MAX_PXL_SCRIPT_LENGTH = 100000;

/**
 * Select and parse a PXL source file without executing it.
 *
 * PXL 2.0 is delegated unchanged to the frozen compatibility parser.
 * PXL 3.0 is passed through the new lexer and parser.
 */
export function parsePxlSource(source) {
  const selection = selectPxlVersion(source);

  if (selection.error) {
    return {
      version: null,
      program: null,
      tokens: null,
      error: selection.error
    };
  }

  if (selection.version === "2.0") {
    const program = parsePxl2(selection.source);
    return {
      version: "2.0",
      program,
      tokens: null,
      error: program.error || null
    };
  }

  if (source.length > MAX_PXL_SCRIPT_LENGTH) {
    return {
      version: "3.0",
      program: null,
      tokens: null,
      error: createPxlError("E001", 0, "Скрипт слишком большой. Максимум 100 000 символов.")
    };
  }

  const lexical = lexPxl3(selection.source);
  if (lexical.error) {
    return {
      version: "3.0",
      program: null,
      tokens: null,
      error: lexical.error
    };
  }

  const parsed = parsePxl3(lexical.tokens);
  if (parsed.error) {
    return {
      version: "3.0",
      program: null,
      tokens: lexical.tokens,
      error: parsed.error
    };
  }

  const semantic = analyzePxl3(parsed.ast);
  if (semantic.error) {
    return {
      version: "3.0",
      program: null,
      tokens: lexical.tokens,
      error: semantic.error
    };
  }

  return {
    version: "3.0",
    program: semantic.ast,
    tokens: lexical.tokens,
    error: null
  };
}
