/**
 * Stable PXL error-code catalogue.
 * Existing PXL 2.0 messages are supplied by the parser where they contain
 * contextual values; this registry owns code identity and default meaning.
 */
export const PXL_ERRORS = Object.freeze({
  E001: { title: "Script too large", defaultMessage: "Скрипт слишком большой. Максимум 100 000 символов." },
  E002: { title: "Canvas declaration required", defaultMessage: "Первая команда должна быть CANVAS." },
  E003: { title: "Invalid arguments", defaultMessage: "Некорректные аргументы команды." },
  E004: { title: "Canvas dimensions out of range", defaultMessage: "Размер холста должен быть от 1 до 512." },
  E005: { title: "Invalid HEX color", defaultMessage: "Неверный цвет. Используй формат #RRGGBB." },
  E006: { title: "Circle radius out of range", defaultMessage: "Радиус должен быть от 0 до 512." },
  E007: { title: "Command limit exceeded", defaultMessage: "Превышен лимит: максимум 5000 команд." },
  E008: { title: "Forbidden command", defaultMessage: "Использована запретная команда." },
  E009: { title: "Unknown command", defaultMessage: "Неизвестная команда." },
  E024: {
    title: "Unsupported explicit PXL 2.0 header",
    defaultMessage: "Явная директива VERSION 2.0 не поддерживается. Удалите строку VERSION 2.0 для запуска в режиме совместимости или укажите VERSION 3.0."
  }
});

export function createPxlError(code, line = 0, message) {
  const definition = PXL_ERRORS[code];
  if (!definition) {
    throw new TypeError("Unregistered PXL error code: " + code);
  }
  return {
    code,
    line,
    message: message ?? definition.defaultMessage
  };
}
