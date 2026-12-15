# PXL-Ecosystem

PXL-Ecosystem contains the PXL language, its execution and rendering engine, the `.pxl` project format, PCS integration and supporting tools such as PXLPNG.

**PXL** is a text-based, domain-specific programming language for creating and controlling pixel graphics and animation. **Pixel Command Studio (PCS)** is the graphical development environment for authoring and previewing PXL projects. **PXLPNG** is the planned utility for converting `.pxl` projects into PNG images using the same engine as PCS.

## Repository status

The repository is currently in the foundation and specification phase. PXL 3.0 implementation has not started yet.

## Legacy reference

The current PCS 2.0 implementation has been copied unchanged to:

- [Legacy PCS 2.0 implementation](legacy/pcs-2.0/pixel-command-studio.html)
- [PXL 2.0 behavior reference](specification/PXL-2.0.md)

The original source remains in [Gustavo-igolka/gamesbor](https://github.com/Gustavo-igolka/gamesbor). This repository copy is the preserved reference for compatibility work.

## Project documents

- [Roadmap](ROADMAP.md)
- [PXL 3.0 draft specification](specification/PXL-3.0-DRAFT.md)
- [Engine architecture draft](architecture/ENGINE-ARCHITECTURE-DRAFT.md)

## Compatibility policy

A source file without a version declaration is intended to retain PXL 2.0 behavior. PXL 3.0 programs will explicitly declare `VERSION 3.0`. The exact grammar and runtime contract must be finalized before implementation.

## Development principles

- Preserve the original PCS 2.0 implementation.
- Characterize and test existing behavior before refactoring.
- Keep parsing, runtime execution and rasterization as separate components.
- Use one shared versioned engine for PCS and PXLPNG.
- Treat syntax checks, unit tests and actual runtime tests as distinct validation steps.
