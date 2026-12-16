# PXL-Ecosystem

PXL-Ecosystem contains the PXL language, its execution and rendering engine, the `.pxl` project format, PCS integration and supporting tools such as PXLPNG.

**PXL** is a text-based, domain-specific programming language for creating and controlling pixel graphics and animation. **Pixel Command Studio (PCS)** is the graphical development environment for authoring and previewing PXL projects. **PXLPNG** is the planned utility for converting `.pxl` projects into PNG images using the same engine as PCS.

## Repository status

The repository is in active PXL 3.0 engine development. The version selector, lexer, parser, semantic analyzer and initial AST-walker runtime are implemented in `src/core`. The PXL 2.0 compatibility parser and renderer remain isolated. A PCS 3.0 Alpha page uses the shared parser and runtime, including PXL 2.0 fallback. It now includes a manual pixel editor with pencil, eraser, line, rectangle and circle tools; manual drawings can be converted into compact PXL 3.0 source. PCS Alpha can now save and open versioned `.pxl` project files containing editable source and metadata. The file format is documented in `specification/PXL-PROJECT-FORMAT.md`. Animation and the full editor workflow remain pending.

## Try PCS 3.0

[Open PCS 3.0 Alpha 2](https://gustavo-igolka.github.io/PXL-Ecosystem/apps/pcs-3.0-alpha2.html) — the redesigned workspace with Code / Shared / Drawing modes and Stock, Dark, Light, Minimal and PXL Style appearances.

[Open PCS 3.0 Alpha 1](https://gustavo-igolka.github.io/PXL-Ecosystem/apps/pcs-3.0-alpha1.html) — the preserved first Alpha workspace.

The original Alpha entry point remains available at [pcs-3.0-alpha.html](https://gustavo-igolka.github.io/PXL-Ecosystem/apps/pcs-3.0-alpha.html) for compatibility.

## Legacy reference

The current PCS 2.0 implementation has been copied unchanged to:

- [Legacy PCS 2.0 implementation](legacy/pcs-2.0/pixel-command-studio.html)
- [PXL 2.0 behavior reference](specification/PXL-2.0.md)

The original source remains in [Gustavo-igolka/gamesbor](https://github.com/Gustavo-igolka/gamesbor). This repository copy is the preserved reference for compatibility work.

## Project documents

- [Roadmap](ROADMAP.md)
- [PXL 3.0 draft specification](specification/PXL-3.0-DRAFT.md)
- [Engine architecture draft](architecture/ENGINE-ARCHITECTURE-DRAFT.md)
- [PXL project file format](specification/PXL-PROJECT-FORMAT.md)
- [PXL 3.0 frozen decisions](specification/PXL-3.0-DECISIONS.md)

## Compatibility policy

A source file without a version declaration is intended to retain PXL 2.0 behavior. PXL 3.0 programs will explicitly declare `VERSION 3.0`. The initial PXL 3.0 grammar and runtime contract are frozen in [PXL 3.0 frozen decisions](specification/PXL-3.0-DECISIONS.md); further language changes require an explicit specification revision.

## Development principles

- Preserve the original PCS 2.0 implementation.
- Characterize and test existing behavior before refactoring.
- Keep parsing, runtime execution and rasterization as separate components.
- Use one shared versioned engine for PCS and PXLPNG.
- Treat syntax checks, unit tests and actual runtime tests as distinct validation steps.
