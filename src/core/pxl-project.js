const PROJECT_FORMAT = "PXL-PROJECT";
const PROJECT_VERSION = 1;
const MAX_SOURCE_LENGTH = 100000;
const MAX_PROJECT_LENGTH = 120000;
const MAX_NAME_LENGTH = 80;

function assertMetadata(metadata) {
  if (!metadata || typeof metadata !== "object" || Array.isArray(metadata)) {
    throw new TypeError("Метаданные проекта должны быть объектом.");
  }
  const allowed = new Set(["name", "createdAt", "updatedAt"]);
  for (const key of Object.keys(metadata)) {
    if (!allowed.has(key)) throw new TypeError("Неизвестное поле метаданных: " + key + ".");
  }
  const name = metadata.name === undefined ? "Untitled" : metadata.name;
  if (typeof name !== "string" || name.trim().length === 0 || name.length > MAX_NAME_LENGTH) {
    throw new TypeError("Имя проекта должно содержать от 1 до 80 символов.");
  }
  const now = new Date().toISOString();
  const createdAt = metadata.createdAt === undefined ? now : metadata.createdAt;
  const updatedAt = metadata.updatedAt === undefined ? now : metadata.updatedAt;
  for (const [field, value] of [["createdAt", createdAt], ["updatedAt", updatedAt]]) {
    if (typeof value !== "string" || !Number.isFinite(Date.parse(value)) ||
        new Date(value).toISOString() !== value) {
      throw new TypeError("Поле " + field + " должно быть датой ISO 8601 в формате toISOString().");
    }
  }
  return { name: name.trim(), createdAt, updatedAt };
}

/**
 * Serialize editable PXL source and project metadata into the .pxl JSON container.
 * Source syntax is deliberately not compiled here: editors must be able to save drafts.
 */
export function serializePxlProject(source, metadata = {}) {
  if (typeof source !== "string") throw new TypeError("Исходный код проекта должен быть строкой.");
  if (source.length > MAX_SOURCE_LENGTH) {
    throw new RangeError("Исходный код превышает лимит 100 000 символов.");
  }
  const project = {
    format: PROJECT_FORMAT,
    formatVersion: PROJECT_VERSION,
    metadata: assertMetadata(metadata),
    source
  };
  const serialized = JSON.stringify(project, null, 2) + "\n";
  if (serialized.length > MAX_PROJECT_LENGTH) {
    throw new RangeError("Файл проекта превышает допустимый размер.");
  }
  return serialized;
}

/**
 * Parse and structurally validate a .pxl project. Returns normalized project data.
 * PXL source is preserved verbatim and can be compiled separately by the shared parser.
 */
export function parsePxlProject(input) {
  if (typeof input !== "string") throw new TypeError("Содержимое .pxl должно быть текстом.");
  if (input.length > MAX_PROJECT_LENGTH) {
    throw new RangeError("Файл проекта превышает допустимый размер.");
  }
  let project;
  try {
    project = JSON.parse(input);
  } catch {
    throw new SyntaxError("Файл .pxl содержит некорректный JSON.");
  }
  if (!project || typeof project !== "object" || Array.isArray(project)) {
    throw new TypeError("Корень .pxl-файла должен быть JSON-объектом.");
  }
  const keys = Object.keys(project).sort();
  const expected = ["format", "formatVersion", "metadata", "source"].sort();
  if (keys.length !== expected.length || keys.some((key, index) => key !== expected[index])) {
    throw new TypeError("Структура .pxl-файла не соответствует формату версии 1.");
  }
  if (project.format !== PROJECT_FORMAT) {
    throw new TypeError("Это не файл проекта PXL.");
  }
  if (project.formatVersion !== PROJECT_VERSION) {
    throw new TypeError("Неподдерживаемая версия формата .pxl: " + String(project.formatVersion) + ".");
  }
  if (typeof project.source !== "string") {
    throw new TypeError("Поле source должно содержать исходный код строкой.");
  }
  if (project.source.length > MAX_SOURCE_LENGTH) {
    throw new RangeError("Исходный код превышает лимит 100 000 символов.");
  }
  return {
    format: PROJECT_FORMAT,
    formatVersion: PROJECT_VERSION,
    metadata: assertMetadata(project.metadata),
    source: project.source
  };
}

export const PXL_PROJECT_FORMAT = PROJECT_FORMAT;
export const PXL_PROJECT_VERSION = PROJECT_VERSION;
