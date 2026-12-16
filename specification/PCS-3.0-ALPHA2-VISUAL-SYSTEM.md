# PCS 3.0 Alpha 2 — Visual System

Status: initial implementation. This document describes the current Alpha 2 workspace, not a final release contract.

## Workspace

The desktop workspace uses three zones:

- **Left dock:** manual drawing tools, color and canvas dimensions.
- **Center stage:** the pixel canvas and render result.
- **Right dock:** PXL source editor, execution controls, command reference and AI prompt.
- **Top bar:** project name, .pxl open/save, workspace mode, appearance selector and PNG export.
- **Status strip:** current project save state and workspace mode.

The canvas remains the visual focal point. Pixel rendering uses `image-rendering: pixelated`.

## Workspace modes

- **Code:** focuses the PXL editor; drawing tools are hidden.
- **Shared:** shows tools, canvas and code together on desktop.
- **Drawing:** focuses the canvas and manual tools; code is hidden.

On narrow screens the modes become a practical tab-like navigation: Code displays the editor, Drawing displays tools and canvas, and Shared prioritizes the canvas to avoid squeezing three columns into a phone viewport.

Switching modes does not rewrite the PXL source. The manual raster is initialized from the current canvas when needed and remains separate while the user draws.

## Appearance choices

The selector offers five choices:

- **Stock:** the default neutral PCS workspace.
- **Dark:** deeper dark surfaces and higher-contrast accents.
- **Light:** light surfaces and dark text.
- **Minimal:** reduced decoration, flatter surfaces and tighter borders.
- **PXL Style:** pixel-inspired borders, hard-edged controls and a warm accent palette.

The selected appearance is stored as a browser presentation preference and is not written into the .pxl project envelope. Opening a project therefore does not select a different theme.

PXL Style is an initial CSS treatment. A generated PXL interface asset pack with pre-rendered icons, frames and panel details remains future work; the current UI does not execute PXL programs to draw itself at startup.

## Source and raster safety

- Editing the source marks the project as unsaved.
- Drawing, resizing or clearing the manual raster marks the project as unsaved.
- Switching between Code, Shared and Drawing does not replace the authored source.
- Running code refreshes the canvas and synchronizes the manual raster when the user is in a mode that supports drawing.
- Converting a manual raster into PXL source asks for confirmation before replacing different authored source.
- Saving while a manual raster is active asks before replacing different authored source in the editor and in the saved .pxl project.
- A successful save clears the unsaved indicator. Opening a project restores its source and metadata without changing the appearance preference.

The current conversion replaces the source as a whole after explicit confirmation. It does not merge generated commands into existing procedures, comments or variable structures.

## Current limitations / follow-up

- No non-destructive manual drawing layer or source-aware merge.
- No pixel-to-source inspector.
- No undo/redo history.
- No dedicated zoom, pan or pixel-grid controls yet.
- Toolbars, iconography, keyboard shortcuts and accessibility states still need a full design audit.
- PXL Style still needs its pre-rendered PXL-generated asset pack.
- Browser regression coverage must pass on the final Alpha 2 commit before calling this milestone verified.
