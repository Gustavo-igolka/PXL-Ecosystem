# PXL 3.0 — Decisions and open points

Status: working decision record, 2026-12-16.

## Fixed decisions

- A file whose first physical line is exactly `VERSION 3.0` uses PXL 3.0. If that declaration is absent, it uses PXL 2.0.
- The version declaration is part of the text source; `.pxl` is not a ZIP or binary container at this stage.
- The target architecture is one public parser pipeline with two dialect modes. The just-extracted `pxl2-parser.js` is a preservation/refactoring step for the legacy behavior, not a decision to maintain two independent long-term parser products. PXL 2.0 compatibility will be isolated behind the dialect boundary; shared AST/runtime interfaces will be introduced only where they do not alter observable 2.0 behavior.
- PXL 2.0 full-line `#` comments and `//` comments remain accepted exactly as in the legacy implementation. PXL 3.0 uses `//` comments; `#RRGGBB` is a color literal.
- PXL 3.0 identifiers are ASCII, case-sensitive, begin with a letter or underscore, and may then contain letters, digits or underscores. Reserved words cannot be identifiers.
- Coordinate ranges use `..` and are inclusive at both ends.
- Negative coordinates are valid integer values; drawing operations clip or ignore out-of-canvas pixels as defined by the PXL 2.0 drawing contract.
- Variables use inferred types at declaration (`VAR name = expression`); assigning a different type later is a type error.
- Declarations may appear before the first executable `CANVAS`. `CANVAS` must be the first executed drawing command.
- Function declarations are collected before execution, so a function may be declared later in the file than its call site.
- PXL 3.0 initial implementation excludes `WHILE`, recursion, closures, arrays, objects and imports.
- The initial 3.0.0 milestone is language core and compatibility: lexer, parser, AST, variables, expressions, conditions, bounded loops, deterministic limits and PXL 2.0 regression. Animation, layers and advanced art tools are later milestones. The renderer API will not be changed pre-emptively; a frame-context extension will be designed when the frame execution contract is specified.

## Compatibility contract

PXL 2.0 compatibility means identical dimensions and byte-for-byte identical RGBA pixel output for each valid golden fixture, plus matching error code and line number for invalid fixtures. The legacy app remains immutable and is the reference implementation.

## Draft grammar

See [PXL-3.0-GRAMMAR-DRAFT.ebnf](PXL-3.0-GRAMMAR-DRAFT.ebnf). The grammar is not frozen until reviewed and edge cases are settled.

## Still open

- Whether assignment is written as `name = expression` or via an explicit keyword.
- Whether IF conditions require `THEN`.
- Exact return-value semantics for functions (initial draft treats functions as procedures).
- Whether `COLOR` accepts only literal HEX values or also color variables.
- Exact operator precedence and short-circuit behavior for logical operators.
- Whether declarations are allowed inside function bodies.
- Precise runtime limits and instruction-accounting rules.
- Exact serialization and metadata schema for `.pxl` project files.
- Exact frame syntax and animation resource limits (later milestone).
