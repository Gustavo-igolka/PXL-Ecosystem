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
| `src/core/pxl3-semantic.js` | Static declarations, lexical scopes, type inference/checking, procedure validation, recursion detection and structural limits. |
| `src/core/pxl3-runtime.js` | Bounded AST execution, lexical environments, procedure calls, expression evaluation and RGBA drawing. |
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
- Semantic analysis is a separate stage after parsing. The current analyzer checks declarations, lexical visibility, inferred integer/color types, procedure arity and existence, direct/indirect recursion, read-only loop variables, constant arithmetic errors, expression/control nesting and active binding limits.

## Semantic analysis

The analyzer runs before runtime and never draws. It returns the original AST only when the program passes static checks. Function declarations are collected before body analysis; top-level variable initializers remain source-ordered. Function parameter types are inferred from their uses and call sites. Functions and variables occupy separate namespaces. Direct and indirect recursion are rejected using a static call graph.

Semantic diagnostics currently use phase-local codes `SEM001`–`SEM015`; stable public error-number mapping remains a diagnostics task.

## Runtime

The initial runtime is implemented as an AST-walker in `src/core/pxl3-runtime.js`. Its public entry point is `executePxl3(ast, options)`; successful runs return width, height and a top-left-origin RGBA `Uint8ClampedArray`. Runtime state is explicit and includes:

- variable environment and lexical scopes;
- function declarations and call stack;
- current drawing state (including current color);
- execution-step counter and configured budget;
- canvas context.

The frozen initial safety contract specifies:

- maximum source length of 100,000 characters for both dialects;
- 100,000 execution ticks per complete run;
- 2,097,152 cumulative raster-work operations per complete run;
- maximum 10 nested control blocks;
- maximum expression nesting depth 50;
- maximum 100 active function calls;
- maximum 500 simultaneously active variable bindings;
- maximum 200 function declarations;
- canvas dimensions from 1 through 512 pixels per side.

A centralized tick-charging function enforces the instruction budget. Statement execution, expression evaluation and loop iterations consume ticks. A separate cumulative raster-work budget accounts for the actual work of PIXEL, ERASE, clipped LINE pixels, clipped RECT area, visible OUTLINE edges, the CIRCLE inspection square, and full-canvas FILL/CLEAR operations. A single maximum-size FILL/CLEAR and a maximum-radius CIRCLE remain legal. LINE clipping uses exact BigInt intermediates to avoid precision loss for safe-integer endpoints. RUN014 reports raster-budget exhaustion; RUN015 is a defensive clipping-convergence failure. A single execution event must not be charged twice in the same category.

The runtime supports variables, assignments, IF/ELSEIF/ELSE, inclusive ascending FOR loops, procedure calls, integer/color expressions, short-circuit logic and the initial drawing command set. Runtime diagnostics use phase-local `RUNxxx` identifiers pending public error-number allocation.

## Drawing API and rasterizer

Language constructs call a narrow drawing API. Rasterization remains separate from parsing and execution so the same renderer can be reused by PCS, tests and PXLPNG. Shared drawing commands must preserve the established PXL 2.0 drawing semantics wherever applicable.

## Compatibility boundary

Keep the PXL 2.0 parser and renderer intact as the compatibility reference. PXL 3.0 must be tested against the legacy golden fixtures. Compatibility requires identical dimensions and byte-for-byte identical RGBA output for valid fixtures, and matching error code and line for invalid fixtures.

## Safety model

PXL programs are data, never JavaScript. No arbitrary JavaScript execution, imports, file access or network access are available to PXL source code.

The language pipeline must reject invalid programs before drawing. A parse or semantic-analysis failure must not produce partial rendered output.
