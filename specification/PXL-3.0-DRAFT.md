# PXL 3.0 — Language Core Specification

Status: **FROZEN** for the initial PXL 3.0.0 language core. The detailed syntax is defined in [PXL-3.0-GRAMMAR-DRAFT.ebnf](PXL-3.0-GRAMMAR-DRAFT.ebnf), and binding design decisions are recorded in [PXL-3.0-DECISIONS.md](PXL-3.0-DECISIONS.md).

## Identity

PXL (Pixel eXecution Language) is a text-based, domain-specific programming language for creating and controlling pixel graphics. It describes graphical results using drawing primitives and structured programming constructs.

PXL is not a general-purpose language. Variables, expressions, procedures, conditions and loops control graphical output.

## Language and compatibility

- PXL 3.0 is a structured programming language for pixel graphics.
- A source file without a version declaration uses unchanged PXL 2.0 behavior.
- A supported first-line `VERSION 3.0` declaration selects PXL 3.0 before lexing.
- A first-line explicit `VERSION 2.0` declaration is rejected with E024; remove the header to use PXL 2.0 compatibility.
- The legacy PXL 2.0 parser and its E001–E009 behavior remain unchanged.
- PXL 3.0 uses comma-separated drawing-command arguments; PXL 2.0 retains space-separated arguments.
- The initial runtime is an AST-walker, not a bytecode VM.
- PXLPNG and PCS use the same PXL execution/rendering core.

## Initial PXL 3.0.0 language-core scope

- Lexer, parser and AST with source-aware diagnostics.
- Integer and color variables with inferred, fixed types.
- Arithmetic, comparison and logical expressions.
- IF / ELSEIF / ELSE / END.
- Bounded inclusive FOR / END loops.
- User-defined procedures with parameters and CALL statements.
- Lexical scopes, no shadowing and static rejection of recursive call graphs.
- Deterministic 100,000-tick execution budget and structural resource guards.
- Exact PXL 2.0 regression compatibility.

## Core language principles

- Keywords and drawing commands are uppercase; identifiers are lowercase ASCII.
- Statements are line-terminated. The lexer supplies a synthetic final newline when needed.
- Comments use `//`; `#RRGGBB` is a color literal.
- FOR ranges use inclusive ascending `start..end` bounds. If start exceeds end, the body executes zero times.
- NOT binds below equality and ordered comparisons, but above AND. AND binds above OR.
- Relational and equality chains are rejected. Mixed relational/equality expressions are allowed with the precedence defined in the grammar.
- Functions are procedures without return values. Direct and indirect recursion are rejected before execution.

## Runtime safety limits

- Canvas dimensions: 1–512 pixels per side.
- Maximum source length: 100,000 characters.
- 100,000 execution ticks per complete program run.
- 2,097,152 cumulative raster-work operations per complete program run, with full-size FILL/CLEAR and radius-512 CIRCLE remaining legal.
- Maximum 10 nested control blocks.
- Maximum expression nesting depth 50.
- Maximum 100 active function calls.
- Maximum 500 simultaneously active variable bindings.
- Maximum 200 function declarations.

## Compatibility gate

PXL 2.0 compatibility is a release gate: every valid golden fixture must produce identical dimensions and byte-for-byte identical RGBA output, and every invalid fixture must preserve its expected error code and line number. The current PXL 2.0 baseline contains 27 fixtures; all 27 must continue to pass.

## Deferred features

The following are not part of PXL 3.0.0 language core: animation/frame syntax, layers, palettes, symmetry, general coordinate ranges and the final .pxl metadata/serialization schema. They will receive separate specifications.
