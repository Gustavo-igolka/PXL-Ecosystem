# PXL 2.0 — Legacy Language Reference

Status: reference document for the preserved PCS 2.0 implementation.

This document records the behavior of the implementation copied to `legacy/pcs-2.0/pixel-command-studio.html`. The implementation is the final authority if this document and the code ever disagree.

## Commands

| Command | Syntax | Behavior |
|---|---|---|
| `CANVAS` | `CANVAS width height` | Creates the drawing canvas. Dimensions must be integers from 1 through 512. |
| `COLOR` | `COLOR #RRGGBB` | Sets the current drawing color. Initial color is black (`#000000`). |
| `PIXEL` | `PIXEL x y` | Draws one pixel. |
| `LINE` | `LINE x1 y1 x2 y2` | Draws a line including both endpoints. |
| `RECT` | `RECT x1 y1 x2 y2` | Draws a filled rectangle. Bounds are inclusive; reversed corners are normalized. |
| `OUTLINE` | `OUTLINE x1 y1 x2 y2` | Draws the rectangle border within the specified bounds. |
| `CIRCLE` | `CIRCLE x y radius` | Draws a filled discrete circle centered at (x,y), using x²+y² ≤ r². Radius 0 draws one pixel. |
| `ERASE` | `ERASE x y` | Makes one pixel transparent. |
| `FILL` | `FILL` | Fills the entire canvas with the current color. This is not flood fill. |
| `CLEAR` | `CLEAR` | Clears the canvas to transparency; current color is preserved. |
| `EXPORT` | `EXPORT` | Accepted as a no-op. PNG export is performed by the PCS interface. |

## Execution rules

- Commands execute from top to bottom.
- `CANVAS` is required before other commands.
- Coordinates start at zero; x increases left-to-right and y top-to-bottom.
- Untouched pixels are transparent.
- The initial drawing color is black.
- `COLOR` affects subsequent drawing operations.
- `#` and `//` begin full-line comments when they are the first non-whitespace characters. A HEX color remains valid as an argument to `COLOR`.
- An outer Markdown code fence is stripped when present.
- Pixels outside the canvas are ignored.
- Lines are clipped to the canvas before rasterization.

## Limits

| Limit | Value | Error |
|---|---:|---|
| Script length | 100,000 characters | E001 |
| Required first command / missing canvas | — | E002 |
| Invalid arguments or non-integer numeric values | — | E003 |
| Canvas dimensions | 1–512 per side | E004 |
| Invalid HEX color | `#RRGGBB` only | E005 |
| Circle radius | 0–512 | E006 |
| Command count | 5,000 | E007 |
| Forbidden command placeholder | configured set | E008 |
| Unknown command | — | E009 |

Parsing stops at the first error; a failed parse does not draw a partial result.

## Compatibility baseline

PXL 3.x must preserve the observable behavior of valid PXL 2.0 scripts. The preserved implementation in `legacy/pcs-2.0/` is the regression oracle. Any intentional difference must be documented and version-gated.
