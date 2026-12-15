# PXL 2.0 Regression Test Plan

Status: checklist plus browser-based RGBA hash runner. Golden hashes are not committed yet; run `tests/pxl2-golden-runner.html` in GitHub Pages and verify the candidate report against the preserved Legacy app before freezing the manifest.

The reference implementation is `legacy/pcs-2.0/pixel-command-studio.html`.

## Core rendering behavior

| Area | Test | Expected result |
|---|---|---|
| Canvas | `CANVAS 1 1\nPIXEL 0 0` | One-pixel canvas with one opaque pixel |
| Coordinates | `PIXEL` at negative or beyond-canvas coordinates | Out-of-canvas pixel is ignored |
| Color | `COLOR #FF0000\nPIXEL 0 0` | Pixel is red |
| Default color | Draw without `COLOR` | Black is used |
| Line | Draw a line between two points | Both endpoints are included |
| Line clipping | Very large line crossing the canvas | Clipped safely; no unbounded raster loop |
| Rectangle | Reversed rectangle corners | Bounds are normalized; rectangle is filled |
| Outline | Draw an outline | Border stays within supplied bounds |
| Circle | Radius 0 | Exactly one pixel |
| Circle | Radius 3 | Discrete circle within a 7×7 bounding region |
| Erase | Draw then erase a pixel | Pixel becomes transparent |
| Fill | `FILL` after selecting a color | Entire canvas receives current color |
| Clear | `CLEAR` after drawing | Canvas becomes transparent; current color persists |
| Transparency | Draw on a new canvas | Untouched pixels remain transparent |
| Ordering | Draw overlapping shapes | Later operations cover earlier ones |

## Parser and error behavior

| Test | Expected result |
|---|---|
| Missing `CANVAS` / first command is not `CANVAS` | E002 |
| Invalid or non-integer numeric argument | E003 |
| Canvas dimension 0 or 513 | E004 |
| Canvas dimension 1 or 512 | Accepted |
| HEX color `#FFF` | E005 |
| HEX color `#RRGGBB` | Accepted |
| Circle radius -1 or 513 | E006 |
| More than 5,000 commands | E007 |
| Configured forbidden command | E008 |
| Unknown command | E009 |
| Script longer than 100,000 characters | E001 |
| Markdown fence around valid script | Fence is stripped and script runs |
| Full-line `#` comment | Ignored |
| Full-line `//` comment | Ignored |
| `COLOR #FF0000` | HEX value is not mistaken for a comment |
| Parse failure | No partial drawing is rendered |

## Previously reported manual verification

The project owner previously reported successful tests for:
- Markdown fences with and without a language tag;
- text surrounding Markdown fences;
- missing canvas;
- large clipped lines;
- invalid circle radius;
- canvas dimension boundaries;
- invalid HEX color;
- non-integer coordinates;
- distinction between comments and HEX color arguments;
- unknown commands;
- rectangle and outline behavior;
- radius-zero circle;
- out-of-canvas pixels;
- script and command-count limits.

These are historical manual results, not a substitute for rerunning tests against each new engine build.

## Current capture tooling\n\n`tests/pxl2-golden-runner.html` runs 27 fixed valid/error fixtures through the extracted PXL 2.0 parser and renderer. For valid fixtures it hashes the raw RGBA pixel buffer with SHA-256; for invalid fixtures it records error code, line and message. The output is a candidate baseline, not yet an authoritative Legacy baseline.\n\n## PXL 3.0 compatibility gate

Before a PXL 3.0 build is considered compatible:
1. Run this complete suite against the legacy implementation.
2. Run the same valid PXL 2.0 scripts against the new engine in compatibility mode.
3. Compare output canvas dimensions and exact RGBA pixel data, not screenshots.
4. Compare error codes and source-line reporting for invalid scripts.
5. Record every intentional difference; do not silently change PXL 2.0 semantics.
