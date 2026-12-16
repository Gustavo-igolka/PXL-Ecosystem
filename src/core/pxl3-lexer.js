const KEYWORDS = new Set([
  "CANVAS", "COLOR", "PIXEL", "LINE", "RECT", "OUTLINE", "CIRCLE",
  "ERASE", "FILL", "CLEAR",
  "VAR", "FUNC", "CALL",
  "IF", "THEN", "ELSEIF", "ELSE", "END",
  "FOR", "IN",
  "AND", "OR", "NOT"
]);

const TWO_CHAR_TOKENS = Object.freeze({
  "..": "RANGE",
  "==": "EQ",
  "!=": "NE",
  "<=": "LTE",
  ">=": "GTE"
});

const ONE_CHAR_TOKENS = Object.freeze({
  "(": "LPAREN",
  ")": "RPAREN",
  ",": "COMMA",
  "=": "ASSIGN",
  "+": "PLUS",
  "-": "MINUS",
  "*": "STAR",
  "/": "SLASH",
  "%": "PERCENT",
  "<": "LT",
  ">": "GT"
});

function lexerError(message, line, column, offset) {
  return {
    phase: "lexer",
    code: "LEX001",
    message,
    line,
    column,
    offset
  };
}

/**
 * Tokenize a PXL 3.0 source body.
 *
 * The VERSION header must already have been handled by the version selector.
 * Success: { tokens, error: null }
 * Failure: { tokens: null, error }
 *
 * Token shape: { type, value, raw, line, column, start, end }
 */
export function lexPxl3(source) {
  if (typeof source !== "string") {
    return {
      tokens: null,
      error: lexerError("Исходный текст должен быть строкой.", 1, 1, 0)
    };
  }

  const tokens = [];
  let offset = 0;
  let line = 1;
  let column = 1;

  const addToken = (type, value, raw, start, tokenLine, tokenColumn) => {
    tokens.push({
      type,
      value,
      raw,
      line: tokenLine,
      column: tokenColumn,
      start,
      end: offset
    });
  };

  const fail = (message, errorLine = line, errorColumn = column, errorOffset = offset) => ({
    tokens: null,
    error: lexerError(message, errorLine, errorColumn, errorOffset)
  });

  while (offset < source.length) {
    const char = source[offset];

    // Physical line endings are significant. Treat CRLF as one newline.
    if (char === "\r" || char === "\n") {
      const start = offset;
      const tokenLine = line;
      const tokenColumn = column;
      if (char === "\r" && source[offset + 1] === "\n") {
        offset += 2;
      } else {
        offset += 1;
      }
      addToken("NEWLINE", null, source.slice(start, offset), start, tokenLine, tokenColumn);
      line += 1;
      column = 1;
      continue;
    }

    if (char === " " || char === "\t") {
      offset += 1;
      column += 1;
      continue;
    }

    // A comment ends immediately before the physical newline.
    if (char === "/" && source[offset + 1] === "/") {
      while (offset < source.length && source[offset] !== "\r" && source[offset] !== "\n") {
        offset += 1;
        column += 1;
      }
      continue;
    }

    const start = offset;
    const tokenLine = line;
    const tokenColumn = column;

    if (char === "#") {
      const match = source.slice(offset).match(/^#[0-9a-fA-F]{6}/);
      const nextOffset = match ? offset + match[0].length : source.length;
      const next = nextOffset < source.length ? source[nextOffset] : "";
      if (!match || /[A-Za-z0-9_]/.test(next)) {
        return fail("Некорректный цвет. Ожидается формат #RRGGBB.");
      }
      const raw = match[0];
      offset += raw.length;
      column += raw.length;
      addToken("COLOR_LITERAL", raw.toUpperCase(), raw, start, tokenLine, tokenColumn);
      continue;
    }

    if (/[0-9]/.test(char)) {
      while (offset < source.length && /[0-9]/.test(source[offset])) {
        offset += 1;
        column += 1;
      }
      const raw = source.slice(start, offset);
      addToken("INTEGER", raw, raw, start, tokenLine, tokenColumn);
      continue;
    }

    if (/[A-Za-z_]/.test(char)) {
      while (offset < source.length && /[A-Za-z0-9_]/.test(source[offset])) {
        offset += 1;
        column += 1;
      }
      const raw = source.slice(start, offset);
      if (/^[A-Z][A-Z0-9_]*$/.test(raw) && KEYWORDS.has(raw)) {
        addToken(raw, raw, raw, start, tokenLine, tokenColumn);
      } else if (/^[a-z_][a-z0-9_]*$/.test(raw)) {
        addToken("IDENTIFIER", raw, raw, start, tokenLine, tokenColumn);
      } else {
        return fail(
          "Неизвестное слово или неверный регистр. Ключевые слова пишутся ЗАГЛАВНЫМИ, имена переменных — строчными.",
          tokenLine,
          tokenColumn,
          start
        );
      }
      continue;
    }

    const pair = source.slice(offset, offset + 2);
    if (Object.prototype.hasOwnProperty.call(TWO_CHAR_TOKENS, pair)) {
      offset += 2;
      column += 2;
      addToken(TWO_CHAR_TOKENS[pair], pair, pair, start, tokenLine, tokenColumn);
      continue;
    }

    if (Object.prototype.hasOwnProperty.call(ONE_CHAR_TOKENS, char)) {
      offset += 1;
      column += 1;
      addToken(ONE_CHAR_TOKENS[char], char, char, start, tokenLine, tokenColumn);
      continue;
    }

    return fail("Недопустимый символ: " + char);
  }

  // A final physical line without a line ending receives one synthetic NEWLINE.
  if (source.length > 0 && !/[\r\n]$/.test(source)) {
    addToken("NEWLINE", null, "", offset, line, column);
    line += 1;
    column = 1;
  }

  tokens.push({
    type: "EOF",
    value: null,
    raw: "",
    line,
    column,
    start: offset,
    end: offset
  });

  return { tokens, error: null };
}
