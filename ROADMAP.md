# PXL Ecosystem Roadmap

Status: active development. PXL 2.0 compatibility baseline is now captured and verified.

## Foundation

- [x] Create the PXL-Ecosystem repository.
- [x] Preserve PCS 2.0 as an untouched legacy reference.
- [x] Document observed PXL 2.0 commands, semantics, limits and errors.
- [x] Extract the PXL 2.0 parser and renderer into reusable core modules.
- [x] Add shared E001–E009 error-code registry.
- [x] Capture the PXL 2.0 RGBA golden manifest.
- [x] Verify Legacy PCS 2.0 against extracted Alpha modules: 27/27 fixtures passed.
- [x] Record initial PXL 3.0 language decisions and publish draft EBNF.

## PXL 3.0 engine

1. [ ] Review and freeze the PXL 3.0 grammar (EBNF).
2. [ ] Design the shared lexer/parser pipeline with explicit PXL 2.0 and PXL 3.0 dialect handling.
3. [ ] Build AST structures and source-aware diagnostics.
4. [ ] Add PXL 3.0 variables, type rules and expressions.
5. [ ] Add conditions and bounded loops.
6. [ ] Add runtime instruction budget and resource guards.
7. [ ] Add functions, lexical scope and call-stack limits.
8. [ ] Run the PXL 2.0 golden suite continuously in compatibility mode.

## Artistic language features

- [ ] Palettes and palette operations.
- [ ] Inclusive coordinate ranges.
- [ ] Explicit symmetry operations.
- [ ] Additional pixel-art primitives after their semantics and limits are specified.

## Animation

- [ ] Specify deterministic frame declarations and rendering.
- [ ] Add per-frame duration and loop metadata.
- [ ] Add playback preview in PCS.
- [ ] Evaluate APNG/GIF and PNG frame-sequence export.
- [ ] Define memory and frame-count limits.

## Project format and editor

- [ ] Define the `.pxl` project format with source and metadata.
- [ ] Open, save and validate versioned projects.
- [ ] Integrate the shared engine into PCS 3.0.
- [ ] Add frame editing and timeline UI.
- [ ] Prepare the data model for eventual frame × layer editing.

## PXLPNG

- [ ] Build PXLPNG as a separate converter using the same shared PXL core.
- [ ] Read and validate `.pxl` projects.
- [ ] Export crisp, lossless PNG.
- [ ] Support batch conversion.
- [ ] Consider animation export after the animation model is stable.

## Release principles

- Do not modify the original Gamesbor PCS 2.0 implementation during PXL 3.0 development.
- Keep the legacy implementation available for comparison.
- Every language change requires tests.
- A feature is not complete based on static inspection alone; runtime behavior must also be tested.
