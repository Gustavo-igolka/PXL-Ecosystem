# PXL 3.0 — Draft Specification

Status: planning draft. The grammar and semantic proposal are being independently audited before implementation.

## Identity

PXL (Pixel eXecution Language) is a text-based, domain-specific programming language for creating and controlling pixel graphics and animation. It is designed to describe graphical results using drawing primitives and structured programming constructs.

PXL is not a general-purpose language. Variables, expressions, functions, conditions and loops exist to control the creation of graphical output.

## Decisions currently approved for the proposal

- PXL 3.0 is a full programming language for the pixel-graphics domain.
- PXL 3.0 retains compatibility with PXL 2.0 through explicit dialect selection.
- A source file without a version declaration uses PXL 2.0 behavior.
- Exact first-line `VERSION 3.0` selects PXL 3.0; version detection happens before lexing.
- PXL 2.0 remains unchanged, including its original space-separated command syntax.
- PXL 3.0 uses comma-separated drawing-command arguments.
- PXL 3.0 keywords and drawing commands are uppercase; user identifiers are lowercase ASCII.
- PXL 3.0 statements are line-terminated and use `//` comments.
- PXL 3.0 uses integer and color values, inferred variable types, lexical scopes and no shadowing.
- The initial runtime is an AST-walker, not a bytecode VM.
- Runtime execution has a deterministic 100,000-tick budget and structural resource limits.
- Functions are procedures; recursion and expression-level calls are excluded from the first language milestone.
- Bounded ascending FOR loops use inclusive `start..end` bounds.
- Animation is in the overall PXL 3.0 scope, but not in the initial 3.0.0 language-core milestone.
- The `.pxl` project format will contain source code and project metadata.
- PXLPNG will use the same PXL execution/rendering core as PCS.

## Initial language-core scope

- Lexer, parser and AST with source-aware diagnostics.
- Integer and color variables.
- Arithmetic, comparison and logical expressions.
- IF / ELSEIF / ELSE / END.
- Bounded FOR / END.
- User-defined procedures with parameters and CALL statements.
- Deterministic execution budget and resource guards.
- Exact PXL 2.0 regression compatibility.

## Candidate features for later milestones

- Named color palettes and palette operations.
- General inclusive coordinate ranges.
- Explicit symmetry constructs or mirror operations.
- Frame declarations, per-frame duration and loop metadata.
- Layer support and frame × layer editing.

## Candidate animation model

- A project has one canvas size shared by all frames.
- Each frame renders to a discrete pixel bitmap.
- Frames have explicit order and duration.
- Playback preview is part of the editor UI, not a language timeline.
- No interpolation between pixel frames.
- Animation export should preserve exact pixel edges and colors.

## Compatibility

- No version declaration means PXL 2.0.
- Exact first-line `VERSION 3.0` selects PXL 3.0.
- PXL 2.0 command behavior and E001–E009 meanings must not silently change.
- The legacy implementation is retained as a reference and regression oracle.

## Remaining specification work

Exact new error-code allocation, deterministic diagnostic precedence, `.pxl` metadata serialization, palette syntax, symmetry syntax, general coordinate-range syntax, frame syntax and animation resource limits remain to be specified after the core grammar audit.
