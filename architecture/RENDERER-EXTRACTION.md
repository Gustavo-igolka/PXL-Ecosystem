# PXL 2.0 renderer extraction

## Purpose

The first implementation step separates PXL 2.0 raster drawing from the legacy
PCS page without changing the legacy application. The extracted module is
`src/core/pxl2-renderer.js`.

## Boundary

- Input: the parsed program object `{ w, h, ops }` produced by the existing
  PXL 2.0 parser.
- Output: drawing on a caller-owned `CanvasRenderingContext2D`.
- The caller remains responsible for setting the canvas dimensions.
- Parsing, error reporting, editor UI, clipboard actions, and PNG download
  remain outside this module.

## Compatibility preserved

The module carries over the legacy drawing algorithms and Canvas operations:

- integer pixel plotting;
- Cohen–Sutherland clipping followed by Bresenham line rasterization;
- inclusive, normalized RECT bounds;
- the existing half-pixel OUTLINE / `strokeRect` behavior;
- circle membership test `x*x + y*y <= r*r`;
- transparent ERASE and CLEAR;
- current-color FILL.

The renderer deliberately does not parse source text and does not implement
PXL 3.0 syntax. This keeps the PXL 2.0 compatibility layer isolated.

## Next integration step

Wire the legacy PCS parser to this module in a separate integration change,
then compare rendered output against the untouched legacy page using the
regression plan in `tests/PXL-2.0-REGRESSION-PLAN.md`. Do not delete or rewrite
the legacy application during extraction.
