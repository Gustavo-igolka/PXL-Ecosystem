# PXL Ecosystem Roadmap

Status: active development. PXL 2.0 compatibility baseline is captured; PXL 3.0 grammar, front end, semantic analysis and initial AST runtime are implemented. Runtime and integration validation are ongoing.

## Foundation

- [x] Create the PXL-Ecosystem repository.
- [x] Preserve PCS 2.0 as an untouched legacy reference.
- [x] Document observed PXL 2.0 commands, semantics, limits and errors.
- [x] Extract the PXL 2.0 parser and renderer into reusable core modules.
- [x] Add shared E001–E009 error-code registry.
- [x] Capture the PXL 2.0 RGBA golden manifest.
- [x] Verify Legacy PCS 2.0 against extracted Alpha modules: 27/27 fixtures passed.
- [x] Freeze the PXL 3.0 grammar and semantic decisions.
- [x] Add E024 for an unsupported explicit VERSION 2.0 header.
- [x] Add a pre-lexer version selector without modifying the PXL 2.0 parser.

## PXL 3.0 engine

1. [x] Freeze the PXL 3.0 grammar (EBNF).
2. [x] Implement the PXL 3.0 lexer with source-aware tokens.
3. [x] Implement the recursive-descent parser and initial AST.
4. [x] Add a dialect-aware source parsing entry point.
5. [ ] Run the browser test suites for version selection, lexer, parser, semantic analysis and source dispatch.
6. [ ] Re-run all 27 PXL 2.0 golden fixtures after front-end integration.
- [x] Add a Node.js core regression suite and GitHub Actions CI.
7. [x] Add semantic analysis: declarations, types, scopes and deterministic diagnostics.
8. [x] Add static function call-graph validation and recursion rejection.
9. [x] Implement the AST-walker runtime and drawing API.
10. [x] Add the 100,000-tick budget, raster-work budget and structural resource guards.
11. [x] Add runtime tests for drawing, variables, expressions, conditions, loops, procedures and clipping edge cases.
12. [x] Integrate the shared engine into the initial PCS 3.0 Alpha page (full editor workflow remains pending).

### Latest verified validation

- GitHub Actions run #69: 94/94 Node.js tests passed.
- Browser regression suites: 62/62 tests passed across lexer, parser, semantics, version selection and source pipeline.
- PXL 2.0 compatibility: 27/27 golden fixtures passed.
- PCS 3.0 Alpha: default PXL 3.0 program executed; no-header PXL 2.0 fallback preserved.
- Manual editor: browser smoke test drew a pixel, generated PXL 3.0 source and executed the generated program successfully.
- Latest CI run #84: all checks passed; 101/101 Node.js tests. The browser smoke test also verified pencil, line and rectangle input followed by PXL generation and execution.

## Artistic language features

- [ ] Palettes and palette operations.
- [ ] Inclusive coordinate ranges beyond FOR bounds.
- [ ] Explicit symmetry operations.
- [ ] Additional pixel-art primitives after their semantics and limits are specified.

## Animation

- [ ] Specify deterministic frame declarations and rendering.
- [ ] Add per-frame duration and loop metadata.
- [ ] Add playback preview in PCS.
- [ ] Evaluate APNG/GIF and PNG frame-sequence export.
- [ ] Define memory and frame-count limits.

## Project format and editor

- [x] Add manual pixel drawing mode to PCS Alpha (pencil, eraser, line, filled rectangle, outline and filled circle).
- [x] Generate compact PXL 3.0 source from the RGBA raster, merging equal horizontal runs vertically into RECT commands.
- [x] Verify generated PXL source reproduces the original RGBA bytes exactly.
- [ ] Visually redesign the PCS studio UI for a polished, cohesive and comfortable workflow.
  - [ ] Rework the overall layout and visual hierarchy of the code editor, manual drawing tools and canvas preview.
  - [ ] Improve toolbars, buttons, panels, spacing, typography, icons and interaction states.
  - [ ] Make the workspace responsive and practical on both desktop and smaller screens.
  - [ ] Keep code editing and manual drawing easy to switch between without losing clarity or usability.
  - [ ] Preserve pixel-art canvas scaling and clear visual feedback for the active tool, color and current mode.
- [x] Define the versioned `.pxl` JSON project format with editable source and metadata (format version 1).
- [x] Add project serialization and structural validation with size/schema guards; preserve unfinished source drafts and PXL 2.0 source.
- [x] Add Open/Save `.pxl` controls to PCS Alpha and restore the project source and metadata on open.
- [ ] Add richer project editing workflow and validation feedback.
- [x] Add browser smoke coverage for `.pxl` open/render/save roundtrip.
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
