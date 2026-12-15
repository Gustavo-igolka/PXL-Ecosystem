/**
 * PXL 2.0 Canvas renderer.
 *
 * This module contains the rendering behavior extracted from the PCS 2.0
 * legacy application. Parsing and UI concerns intentionally remain outside.
 *
 * The caller owns canvas sizing and supplies a 2D context.
 */

/**
 * Draw a clipped integer line using the legacy Cohen–Sutherland +
 * Bresenham implementation.
 */
export function drawLine(ctx, x0, y0, x1, y1, width, height) {
  const codeOf = (x, y) =>
    (x < 0 ? 1 : x >= width ? 2 : 0) |
    (y < 0 ? 4 : y >= height ? 8 : 0);

  let a = codeOf(x0, y0);
  let b = codeOf(x1, y1);

  while (true) {
    if (!(a | b)) break;
    if (a & b) return;

    const outside = a || b;
    let x, y;

    if (outside & 8) {
      y = height - 1;
      x = x0 + (x1 - x0) * (y - y0) / (y1 - y0);
    } else if (outside & 4) {
      y = 0;
      x = x0 + (x1 - x0) * (y - y0) / (y1 - y0);
    } else if (outside & 2) {
      x = width - 1;
      y = y0 + (y1 - y0) * (x - x0) / (x1 - x0);
    } else {
      x = 0;
      y = y0 + (y1 - y0) * (x - x0) / (x1 - x0);
    }

    x = Math.round(x);
    y = Math.round(y);

    if (outside === a) {
      x0 = x;
      y0 = y;
      a = codeOf(x0, y0);
    } else {
      x1 = x;
      y1 = y;
      b = codeOf(x1, y1);
    }
  }

  x0 = Math.max(0, Math.min(width - 1, x0));
  y0 = Math.max(0, Math.min(height - 1, y0));
  x1 = Math.max(0, Math.min(width - 1, x1));
  y1 = Math.max(0, Math.min(height - 1, y1));

  let dx = Math.abs(x1 - x0);
  const sx = x0 < x1 ? 1 : -1;
  let dy = -Math.abs(y1 - y0);
  const sy = y0 < y1 ? 1 : -1;
  let error = dx + dy;

  while (true) {
    ctx.fillRect(x0, y0, 1, 1);
    if (x0 === x1 && y0 === y1) break;

    const twiceError = 2 * error;
    if (twiceError >= dy) {
      error += dy;
      x0 += sx;
    }
    if (twiceError <= dx) {
      error += dx;
      y0 += sy;
    }
  }
}

/**
 * Execute already-parsed PXL 2.0 drawing operations on a 2D canvas context.
 *
 * Expected program shape: { w, h, ops }
 * The canvas must already have the requested width and height.
 */
export function renderPxl2(ctx, program) {
  const { w, h, ops } = program;

  if (!ctx || typeof ctx.clearRect !== "function" ||
      typeof ctx.fillRect !== "function") {
    throw new TypeError("renderPxl2 requires a CanvasRenderingContext2D.");
  }
  if (!Number.isInteger(w) || !Number.isInteger(h) ||
      w < 1 || h < 1 || w > 512 || h > 512) {
    throw new RangeError("Invalid PXL 2.0 canvas dimensions.");
  }
  if (!Array.isArray(ops)) {
    throw new TypeError("PXL 2.0 operations must be an array.");
  }

  ctx.clearRect(0, 0, w, h);

  for (const operation of ops) {
    const n = operation.n || [];
    ctx.fillStyle = operation.color || "#000000";

    switch (operation.cmd) {
      case "PIXEL":
        ctx.fillRect(n[0], n[1], 1, 1);
        break;

      case "LINE":
        drawLine(ctx, n[0], n[1], n[2], n[3], w, h);
        break;

      case "RECT":
        ctx.fillRect(
          Math.min(n[0], n[2]),
          Math.min(n[1], n[3]),
          Math.abs(n[2] - n[0]) + 1,
          Math.abs(n[3] - n[1]) + 1
        );
        break;

      case "OUTLINE":
        ctx.strokeStyle = operation.color;
        ctx.lineWidth = 1;
        ctx.strokeRect(
          Math.min(n[0], n[2]) + 0.5,
          Math.min(n[1], n[3]) + 0.5,
          Math.abs(n[2] - n[0]),
          Math.abs(n[3] - n[1])
        );
        break;

      case "CIRCLE":
        for (let y = -n[2]; y <= n[2]; y++) {
          for (let x = -n[2]; x <= n[2]; x++) {
            if (x * x + y * y <= n[2] * n[2]) {
              ctx.fillRect(n[0] + x, n[1] + y, 1, 1);
            }
          }
        }
        break;

      case "ERASE":
        ctx.clearRect(n[0], n[1], 1, 1);
        break;

      case "FILL":
        ctx.fillRect(0, 0, w, h);
        break;

      case "CLEAR":
        ctx.clearRect(0, 0, w, h);
        break;

      // EXPORT is intentionally a parser-level no-op in PXL 2.0.
      default:
        throw new Error("Unsupported PXL 2.0 render operation: " + operation.cmd);
    }
  }

  return { width: w, height: h, operationCount: ops.length };
}
