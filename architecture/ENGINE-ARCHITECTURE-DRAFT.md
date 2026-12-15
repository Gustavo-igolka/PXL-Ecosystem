# PXL Engine Architecture — Draft

Status: proposed architecture for PXL 3.0.

## Goals

1. Preserve PXL 2.0 behavior.
2. Support structured language features without growing a fragile line-based parser.
3. Produce deterministic graphical output.
4. Bound CPU and memory consumption for untrusted or model-generated scripts.
5. Share one execution/rendering core between PCS and PXLPNG.

## Proposed pipeline

`Source → Lexer → Parser → AST → Runtime → Drawing API → Rasterizer`

### Lexer

Converts source text into tokens: identifiers, integer literals, color literals, operators, separators and keywords. Each token retains source location information.

### Parser

Builds an abstract syntax tree. A recursive-descent parser with a Pratt expression parser is the current preferred approach. Each AST node retains source spans for diagnostics.

### Runtime

The initial implementation uses an AST-walker.

Runtime state is explicit and includes:
- variable environment and lexical scopes;
- function call stack;
- current drawing state (including current color);
- execution-step counter and configured budget;
- canvas/frame context.

### Drawing API and rasterizer

Language constructs call a narrow drawing API. Rasterization behavior should be separated from parsing and execution so the same renderer can be reused by PCS, tests and PXLPNG.

## Compatibility boundary

Keep the PXL 2.0 implementation intact under `legacy/`. The new runtime must be tested against the legacy renderer using the same PXL 2.0 inputs. Prefer shared low-level rasterization functions only after behavior has been characterized and regression tests exist.

## Safety model

Proposed safeguards include:
- global instruction budget;
- maximum call-stack depth;
- maximum block nesting;
- maximum variable and function counts;
- maximum expression nesting;
- maximum frame count and total rendered pixel memory;
- no arbitrary JavaScript execution, imports, file access or network access from PXL programs.

Exact numeric limits and error-code assignments require specification review before implementation.

## Key architecture rule

PCS and PXLPNG must call the same versioned PXL execution/rendering core. They must not maintain separate implementations of the language.
