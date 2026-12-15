# PXL 2.0 Regression Test Plan

Status: **baseline captured and verified**.

Reference implementation: `legacy/pcs-2.0/pixel-command-studio.html`.

Authoritative fixture manifest: [`tests/baselines/PXL-2.0-GOLDEN.json`](baselines/PXL-2.0-GOLDEN.json).

## Golden compatibility verification

The project owner ran the direct browser comparison between the preserved Legacy PCS 2.0 implementation and the extracted Alpha parser/renderer.

- Fixtures: 27
- Passed: 27
- Failed: 0
- Valid rendering cases: canvas dimensions and SHA-256 of raw RGBA bytes matched.
- Invalid scripts: error code, source line and message matched.

This establishes the initial PXL 2.0 compatibility baseline for the 27 recorded fixtures. It does not claim exhaustive proof for every possible PXL 2.0 input.

## Core rendering behavior

| Area | Test | Expected result |
|---|---|---|
| Canvas | `CANVAS 1 1\nPIXEL 0 0` | One-pixel canvas with one opaque pixel |
| Coordinates | `PIXEL` outside canvas | Out-of-canvas pixel is ignored |
| Color | `COLOR #FF0000\nPIXEL 0 0` | Pixel is red |
| Default color | Draw without `COLOR` | Black is used |
| Line | Draw between two points | Both endpoints are included |
| Line clipping | Very large line crossing canvas | Safely clipped |
| Rectangle | Reversed corners | Bounds normalized; rectangle filled |
| Outline | Draw an outline | Border stays within supplied bounds |
| Circle | Radius 0 | Exactly one pixel |
| Circle | Radius 3 | Discrete circle in a 7×7 bounding region |
| Erase | Draw then erase | Pixel becomes transparent |
| Fill | `FILL` | Entire canvas receives current color |
| Clear | `CLEAR` | Canvas becomes transparent; current color persists |
| Transparency | New canvas | Untouched pixels remain transparent |
| Ordering | Overlapping shapes | Later operations cover earlier ones |

## Parser and error behavior

| Test | Expected result |
|---|---|
| Missing or misplaced `CANVAS` | E002 |
| Invalid/non-integer numeric argument | E003 |
| Canvas dimension 0 or 513 | E004 |
| HEX color `#FFF` | E005 |
| Circle radius -1 or 513 | E006 |
| More than 5,000 commands | E007 |
| Configured forbidden command | E008 |
| Unknown command | E009 |
| Script longer than 100,000 characters | E001 |
| Markdown fence around valid script | Fence stripped |
| Full-line `#` and `//` comments | Ignored |
| `COLOR #FF0000` | HEX is not mistaken for a comment |
| Parse failure | No partial drawing is rendered |

## Required gate for future changes

Every change to PXL 2.0 compatibility behavior must rerun the golden suite. PXL 3.0 compatibility mode must continue to match:
1. canvas dimensions;
2. exact raw RGBA output for valid fixtures;
3. error code, line and message for invalid fixtures.

Any intentional incompatibility must be explicitly documented and must not silently alter PXL 2.0 semantics.
