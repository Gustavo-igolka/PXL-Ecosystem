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
- [x] Create a separate PCS 3.0 Alpha 1 page before beginning the Alpha 2 redesign.
- [x] Add PCS 3.0 Alpha 2 with a three-zone workspace: drawing tools, central canvas and PXL editor.
- [x] Add explicit Code / Shared / Drawing workspace modes; preserve the authored source when switching modes.
- [x] Keep the shared manual raster synchronized when PXL 2.0 or PXL 3.0 code is executed.
- [x] Add Stock, Dark, Light, Minimal and PXL Style appearance choices, independent of .pxl project metadata.
- [x] Add responsive mobile workspace tabs for code and canvas.
- [x] Add confirmation before replacing authored PXL source with code generated from a manual drawing.
- [x] Add a project dirty/saved indicator for source edits, manual drawing, resize and clear operations.
- [x] Require confirmation before saving a manual raster over different authored PXL source.
- [ ] Build a cohesive PCS visual design system with four selectable styles.
  - [x] **Stock (default):** the polished, branded PCS appearance shown on a fresh install; balanced panels, clear hierarchy, expressive controls and restrained decoration.
  - [x] **Dark / Light:** two color schemes sharing the same layout, component language and interaction behavior; ensure readable contrast in both.
  - [x] **Minimal:** a deliberately stripped-back workspace with flat surfaces, reduced decoration, restrained borders and shadows, and more room for the editor and canvas.
  - [x] **PXL Style (initial visual treatment; generated PXL asset pack remains future work):** a pixel-art presentation in which the PCS interface itself is drawn/rendered in a PXL-inspired visual language: pixelated frames, panels, buttons, icons and decorative details. Keep text legible, controls usable and the actual artwork canvas distinct from interface decoration.
  - [x] Add a style selector; persist the appearance preference independently from .pxl project source and metadata.
  - [x] Keep style choice as a presentation preference, independently from .pxl project source and metadata.
  - [ ] Define shared design tokens/components so styles can change appearance without duplicating editor logic or changing PXL parsing, rendering, project files or tool behavior.
  - [ ] Ensure all styles preserve keyboard/touch usability, visible focus/active/disabled states, readable status and error messages, and sufficient contrast.
  - [x] Rework the overall workspace hierarchy for code editor, manual drawing tools and canvas preview.
  - [ ] Improve toolbars, buttons, panels, spacing, typography, icons and interaction states consistently across all styles.
  - [x] Add responsive workspace behavior for desktop and narrow mobile screens.
  - [x] Add explicit code, drawing and shared workspace modes without resetting the editor source on mode switches.
  - [ ] Preserve crisp pixel-art canvas scaling and clear visual feedback for the active tool, color and current mode.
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
