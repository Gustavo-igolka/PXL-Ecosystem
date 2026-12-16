# PXL Engine Architecture

Status: implementation architecture for the frozen PXL 3.0.0 language core.

## Goals

1. Preserve PXL 2.0 behavior byte-for-byte.
2. Support structured language features without extending the legacy line parser.
3. Produce deterministic graphical output.
4. Bound CPU and memory consumption for untrusted or model-generated scripts.
5. Share one execution/rendering core between PCS and PXLPNG.

## Source pipeline

`Source → Version Selector → Dialect Parser → AST → Runtime → Drawing API → Rasterizer`

The version selector runs before lexing:

- No supported header: pass the original source unchanged to PXL 2.0.
- First physical line `VERSION 2.0`: return E024 without calling the legacy parser.
- First physical line `VERSION 3.0`: remove the header and send the remaining body through the PXL 3.0 lexer and parser.

## Current modules

| Module | Responsibility |
|---|---|
| `src/core/version-selector.js` | Select PXL 2.0 or PXL 3.0 before lexing. |
| `src/core/pxl-parser.js` | Shared source entry point; dispatches to the selected dialect. |
| `src/core/pxl2-parser.js` | Frozen PXL 2.0 compatibility parser. Do not change its behavior. |
| `src/core/pxl3-lexer.js` | PXL 3.0 tokenization with source offsets, line and column. |
| `src/core/pxl3-parser.js` | Recursive-descent parser and AST construction. |
| `src/core/pxl2-renderer.js` | Existing PXL 2.0 rasterization reference. |
| `src/core/errors.js` | Stable shared error catalogue, including E024. |

## Lexer contract

- Token objects contain `type`, `value`, `raw`, `line`, `column`, `start` and `end`.
- Newlines are significant; CRLF is one physical newline.
- A non-empty final physical line without a line ending receives a synthetic NEWLINE.
- `//` comments stop before the newline.
- Color literals are normalized to uppercase in token values.
- The lexer does not execute code or perform semantic type checking.
- Lexer diagnostics currently use the phase-local identifier `LEX001`; public PXL 3.0 error-number allocation is a separate diagnostics task.

## Parser and AST contract

- The parser consumes only tokens from the PXL 3.0 lexer.
- The parser is recursive descent and mirrors the frozen EBNF precedence levels directly.
- AST nodes retain source locations.
- Parenthesized expressions remain explicit AST nodes.
- Parser diagnostics currently use the phase-local identifier `PARSE001`; public PXL 3.0 error-number allocation is a separate diagnostics task.
- Semantic analysis is a separate stage: declaration checks, types, scopes, call-graph recursion detection and static limits must not be hidden inside tokenization.

## Runtime

The initial runtime is an AST-walker. Runtime state is explicit and includes:

- variable environment and lexical scopes;
- function declarations and call stack;
- current drawing state (including current color);
- execution-step counter and configured budget;
- canvas context.

The frozen initial safety contract specifies:

- 100,000 execution ticks per complete run;
- maximum 10 nested control blocks;
- maximum expression nesting depth 50;
- maximum 100 active function calls;
- maximum 500 simultaneously active variable bindings;
- maximum 200 function declarations;
- canvas dimensions from 1 through 512 pixels per side.

A single centralized tick-charging function must enforce the budget. A single execution event must not be charged twice in the same category.

## Drawing API and rasterizer

Language constructs call a narrow drawing API. Rasterization remains separate from parsing and execution so the same renderer can be reused by PCS, tests and PXLPNG. Shared drawing commands must preserve the established PXL 2.0 drawing semantics wherever applicable.

## Compatibility boundary

Keep the PXL 2.0 parser and renderer intact as the compatibility reference. PXL 3.0 must be tested against the legacy golden fixtures. Compatibility requires identical dimensions and byte-for-byte identical RGBA output for valid fixtures, and matching error code and line for invalid fixtures.

## Safety model

PXL programs are data, never JavaScript. No arbitrary JavaScript execution, imports, file access or network access are available to PXL source code.

The language pipeline must reject invalid programs before drawing. A parse or semantic-analysis failure must not produce partial rendered output.
