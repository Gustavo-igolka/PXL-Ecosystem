# PXL 3.0 — Draft Specification

Status: planning draft. Not an implementation contract yet.

## Identity

PXL (Pixel eXecution Language) is a text-based, domain-specific programming language for creating and controlling pixel graphics and animation. It is designed to describe graphical results using drawing primitives and structured programming constructs.

PXL is not a general-purpose language. Variables, expressions, functions, conditions and loops exist to control the creation of graphical output.

## Decisions already agreed

- PXL 3.0 is a full programming language for the pixel-graphics domain.
- PXL 3.0 retains compatibility with PXL 2.0.
- A source file without a version declaration uses PXL 2.0 behavior.
- `VERSION 3.0` opts into PXL 3.0 syntax.
- PXL 3.0 keywords and drawing commands are uppercase; user-defined identifiers are lowercase.
- A formal grammar and semantic rules must be documented before implementing the new parser.
- The initial runtime will be an AST-walker, not a bytecode VM.
- Runtime execution must have a deterministic instruction budget and resource limits.
- Animation is in the PXL 3.0 scope.
- The `.pxl` project format will contain source code and project metadata.
- PXLPNG will use the same PXL execution/rendering core as PCS.

## Candidate language features

These are proposals pending grammar review:

- Integer and color variables.
- Arithmetic, comparison and logical expressions.
- `IF / ELSEIF / ELSE / END`.
- Bounded `FOR identifier IN start..end ... END` loops.
- User-defined `FUNC ... END` functions with arguments.
- Named color palettes.
- Inclusive coordinate ranges using `..`.
- Explicit symmetry constructs or mirror operations.
- Frame declarations, per-frame duration and loop metadata.

## Candidate animation model

- A project has one canvas size shared by all frames.
- Each frame renders to a discrete pixel bitmap.
- Frames have explicit order and duration.
- Playback preview is part of the editor UI, not a language timeline.
- No interpolation between pixel frames.
- Animation export should preserve exact pixel edges and colors.

## Compatibility

- No version declaration means PXL 2.0.
- `VERSION 3.0` selects the PXL 3.0 grammar and runtime.
- PXL 2.0 command behavior and E001–E009 meanings must not silently change.
- The legacy implementation is retained as a reference and regression oracle.

## Not yet finalized

Exact grammar, declaration syntax, type rules, function return behavior, scope rules, instruction accounting, resource limits, frame syntax, palette syntax, symmetry syntax, project-file serialization and warning behavior remain open until documented and reviewed.
