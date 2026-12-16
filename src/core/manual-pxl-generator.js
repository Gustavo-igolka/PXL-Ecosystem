const MAX_SIDE = 512;
const MAX_SOURCE_LENGTH = 100000;

/**
 * Convert an RGBA raster into deterministic PXL 3.0 drawing commands.
 * Identical horizontal runs are merged vertically into filled rectangles.
 */
export function generatePxl3Source(width, height, rgba) {
  if (!Number.isInteger(width) || !Number.isInteger(height) ||
      width < 1 || height < 1 || width > MAX_SIDE || height > MAX_SIDE) {
    throw new RangeError("Размеры холста должны быть целыми числами от 1 до 512.");
  }
  if (!rgba || typeof rgba.length !== "number" || rgba.length !== width * height * 4) {
    throw new TypeError("Ожидается RGBA-массив, соответствующий размерам холста.");
  }

  const active = new Map();
  const completed = [];

  for (let y = 0; y < height; y += 1) {
    const next = new Map();
    let x = 0;
    while (x < width) {
      const offset = (y * width + x) * 4;
      if (rgba[offset + 3] === 0) {
        x += 1;
        continue;
      }

      const color = ("#" +
        Number(rgba[offset]).toString(16).padStart(2, "0") +
        Number(rgba[offset + 1]).toString(16).padStart(2, "0") +
        Number(rgba[offset + 2]).toString(16).padStart(2, "0")).toUpperCase();
      const x1 = x;
      x += 1;

      while (x < width) {
        const nextOffset = (y * width + x) * 4;
        if (rgba[nextOffset + 3] === 0) break;
        const nextColor = ("#" +
          Number(rgba[nextOffset]).toString(16).padStart(2, "0") +
          Number(rgba[nextOffset + 1]).toString(16).padStart(2, "0") +
          Number(rgba[nextOffset + 2]).toString(16).padStart(2, "0")).toUpperCase();
        if (nextColor !== color) break;
        x += 1;
      }

      const x2 = x - 1;
      const key = color + ":" + x1 + ":" + x2;
      const previous = active.get(key);
      if (previous) {
        previous.y2 = y;
        next.set(key, previous);
      } else {
        next.set(key, { color, x1, x2, y1: y, y2: y });
      }
    }

    for (const [key, rectangle] of active) {
      if (!next.has(key)) completed.push(rectangle);
    }
    active.clear();
    for (const [key, rectangle] of next) active.set(key, rectangle);
  }

  for (const rectangle of active.values()) completed.push(rectangle);

  completed.sort((a, b) =>
    a.color.localeCompare(b.color) ||
    a.y1 - b.y1 ||
    a.x1 - b.x1 ||
    a.y2 - b.y2
  );

  const lines = ["VERSION 3.0", "CANVAS " + width + ", " + height];
  let currentColor = null;
  for (const rectangle of completed) {
    if (rectangle.color !== currentColor) {
      lines.push("COLOR " + rectangle.color);
      currentColor = rectangle.color;
    }
    if (rectangle.x1 === rectangle.x2 && rectangle.y1 === rectangle.y2) {
      lines.push("PIXEL " + rectangle.x1 + ", " + rectangle.y1);
    } else {
      lines.push("RECT " + rectangle.x1 + ", " + rectangle.y1 + ", " +
        rectangle.x2 + ", " + rectangle.y2);
    }
  }

  const source = lines.join("\n");
  if (source.length > MAX_SOURCE_LENGTH) {
    return {
      source: null,
      error: {
        code: "E001",
        message: "Рисунок слишком сложный для текстового формата: сгенерированный PXL-код превышает 100 000 символов."
      }
    };
  }
  return { source, error: null };
}
