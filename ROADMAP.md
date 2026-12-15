# PXL Ecosystem Roadmap

Status: working roadmap. Order may be refined after specification and tester review.

## Foundation

- [x] Create the PXL-Ecosystem repository.
- [x] Preserve the current PCS 2.0 implementation as a legacy reference.
- [x] Record the observed PXL 2.0 command behavior and limits.\n- [x] Add shared E001–E009 error-code registry.
- [ ] Capture and commit PXL 2.0 RGBA golden outputs (runner and 28 fixtures prepared; baseline capture pending).
- [x] Record initial PXL 3.0 language decisions and publish draft EBNF; review and freeze still pending.

## PXL 3.0 engine

1. [x] Extract the PXL 2.0 parser into `src/core/pxl2-parser.js` without changing its parsing rules.\n2. Lexer, parser, AST and source-aware diagnostics.
3. PXL 2.0 compatibility mode and regression suite.
3. Variables, types and expressions.
4. Conditions and bounded loops.
5. Runtime instruction budget and resource guards.
6. Functions, lexical scope and call-stack limits.
7. Palettes, coordinate ranges and explicit symmetry.

## Animation

- Frame declarations and deterministic frame rendering.
- Per-frame duration and loop metadata.
- Playback preview in PCS.
- Pixel-perfect animation export (APNG/GIF evaluation) and PNG frame sequence.
- Memory and frame-count limits.

## Project format and editor

- Define the `.pxl` project-file format with source and metadata.
- Open, save and validate versioned projects.
- Integrate the shared engine into PCS.
- Add frame editing and timeline UI.
- Plan layer support so the data model can eventually represent frame × layer, even if full layer editing follows later.

## PXLPNG

A separate command-line or lightweight utility for converting `.pxl` projects to `.png`.

- Read and validate `.pxl` files.
- Execute them using the same engine as PCS.
- Export crisp, lossless PNG.
- Support batch conversion.
- Consider animation export after the animation model is stable.

## Release principles

- Do not modify the original Gamesbor PCS 2.0 file during PXL 3.0 development.
- Keep the legacy implementation available for comparison.
- Every language change requires tests.
- No feature is considered complete based on syntax checks alone; runtime behavior must also be tested.
