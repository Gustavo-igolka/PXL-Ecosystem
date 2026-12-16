const DRAWING_ARGUMENTS = Object.freeze({
  CANVAS: 2,
  COLOR: 1,
  PIXEL: 2,
  LINE: 4,
  RECT: 4,
  OUTLINE: 4,
  CIRCLE: 3,
  ERASE: 2,
  FILL: 0,
  CLEAR: 0
});

const DRAWING_COMMANDS = new Set(Object.keys(DRAWING_ARGUMENTS));

class PxlParser {
  constructor(tokens) {
    this.tokens = tokens;
    this.index = 0;
  }

  peek(distance = 0) {
    return this.tokens[Math.min(this.index + distance, this.tokens.length - 1)];
  }

  at(type) {
    return this.peek().type === type;
  }

  take() {
    const token = this.peek();
    if (token.type !== "EOF") this.index += 1;
    return token;
  }

  fail(message, token = this.peek()) {
    throw {
      phase: "parser",
      code: "PARSE001",
      message,
      line: token.line,
      column: token.column,
      offset: token.start
    };
  }

  expect(type, message) {
    if (!this.at(type)) {
      this.fail(message || "Ожидался токен " + type + ".");
    }
    return this.take();
  }

  makeNode(type, properties, start, end = this.peek(-1)) {
    return {
      type,
      ...properties,
      loc: {
        line: start.line,
        column: start.column,
        start: start.start,
        end: end ? end.end : start.end
      }
    };
  }

  parseProgram() {
    const start = this.peek();
    const body = [];

    while (!this.at("EOF")) {
      if (this.at("NEWLINE")) {
        this.take();
        continue;
      }
      if (this.at("FUNC")) {
        body.push(this.parseFunctionDeclaration());
      } else {
        body.push(this.parseStatement());
      }
    }

    const eof = this.expect("EOF");
    return this.makeNode("Program", { body }, start, eof);
  }

  parseFunctionDeclaration() {
    const start = this.expect("FUNC");
    const name = this.expect("IDENTIFIER", "После FUNC ожидается имя процедуры.");
    this.expect("LPAREN", "После имени процедуры ожидается '('.");
    const parameters = [];

    if (!this.at("RPAREN")) {
      parameters.push(this.expect("IDENTIFIER", "Ожидается имя параметра.").value);
      while (this.at("COMMA")) {
        this.take();
        parameters.push(this.expect("IDENTIFIER", "После запятой ожидается имя параметра.").value);
      }
    }

    this.expect("RPAREN", "Ожидается ')' после параметров.");
    this.expect("NEWLINE", "После объявления FUNC нужен перевод строки.");
    const body = this.parseBlock(new Set(["END"]));
    const end = this.expect("END", "Не найден END процедуры.");
    const endLine = this.expect("NEWLINE", "END должен находиться на отдельной строке.");

    return this.makeNode("FunctionDeclaration", {
      name: name.value,
      parameters,
      body
    }, start, endLine || end);
  }

  parseBlock(stopTypes) {
    const body = [];

    while (!this.at("EOF") && !stopTypes.has(this.peek().type)) {
      if (this.at("NEWLINE")) {
        this.take();
        continue;
      }
      if (this.at("FUNC")) {
        this.fail("Объявлять FUNC можно только на верхнем уровне программы.");
      }
      body.push(this.parseStatement());
    }

    return body;
  }

  parseStatement() {
    if (this.at("VAR")) return this.parseVariableDeclaration();
    if (this.at("CALL")) return this.parseCallStatement();
    if (this.at("IF")) return this.parseConditional();
    if (this.at("FOR")) return this.parseCountedLoop();
    if (DRAWING_COMMANDS.has(this.peek().type)) return this.parseDrawingCommand();

    if (this.at("IDENTIFIER")) {
      return this.parseAssignment();
    }

    this.fail("Неожиданный токен в начале инструкции: " + this.peek().type + ".");
  }

  parseVariableDeclaration() {
    const start = this.expect("VAR");
    const name = this.expect("IDENTIFIER", "После VAR ожидается имя переменной.");
    this.expect("ASSIGN", "В объявлении VAR ожидается '='.");
    const initializer = this.parseExpression();
    const end = this.expect("NEWLINE", "После объявления переменной нужен перевод строки.");
    return this.makeNode("VariableDeclaration", {
      name: name.value,
      initializer
    }, start, end);
  }

  parseAssignment() {
    const start = this.expect("IDENTIFIER");
    this.expect("ASSIGN", "После имени переменной ожидается '='.");
    const value = this.parseExpression();
    const end = this.expect("NEWLINE", "После присваивания нужен перевод строки.");
    return this.makeNode("Assignment", {
      name: start.value,
      value
    }, start, end);
  }

  parseCallStatement() {
    const start = this.expect("CALL");
    const name = this.expect("IDENTIFIER", "После CALL ожидается имя процедуры.");
    this.expect("LPAREN", "После имени процедуры ожидается '('.");
    const args = [];

    if (!this.at("RPAREN")) {
      args.push(this.parseExpression());
      while (this.at("COMMA")) {
        this.take();
        args.push(this.parseExpression());
      }
    }

    this.expect("RPAREN", "Ожидается ')' после аргументов CALL.");
    const end = this.expect("NEWLINE", "После CALL нужен перевод строки.");
    return this.makeNode("CallStatement", {
      name: name.value,
      arguments: args
    }, start, end);
  }

  parseConditional() {
    const start = this.expect("IF");
    const branches = [];
    let condition = this.parseExpression();
    this.expect("THEN", "После условия IF требуется THEN.");
    this.expect("NEWLINE", "После THEN нужен перевод строки.");
    branches.push({
      condition,
      body: this.parseBlock(new Set(["ELSEIF", "ELSE", "END"]))
    });

    while (this.at("ELSEIF")) {
      this.take();
      condition = this.parseExpression();
      this.expect("THEN", "После условия ELSEIF требуется THEN.");
      this.expect("NEWLINE", "После THEN нужен перевод строки.");
      branches.push({
        condition,
        body: this.parseBlock(new Set(["ELSEIF", "ELSE", "END"]))
      });
    }

    let elseBody = null;
    if (this.at("ELSE")) {
      this.take();
      this.expect("NEWLINE", "После ELSE нужен перевод строки.");
      elseBody = this.parseBlock(new Set(["END"]));
    }

    this.expect("END", "Не найден END для IF.");
    const end = this.expect("NEWLINE", "END должен находиться на отдельной строке.");
    return this.makeNode("IfStatement", { branches, elseBody }, start, end);
  }

  parseCountedLoop() {
    const start = this.expect("FOR");
    const variable = this.expect("IDENTIFIER", "После FOR ожидается имя переменной цикла.");
    this.expect("IN", "После переменной цикла требуется IN.");
    const from = this.parseExpression();
    this.expect("RANGE", "В цикле FOR ожидается диапазон '..'.");
    const to = this.parseExpression();
    this.expect("NEWLINE", "После границ FOR нужен перевод строки.");
    const body = this.parseBlock(new Set(["END"]));
    this.expect("END", "Не найден END для FOR.");
    const end = this.expect("NEWLINE", "END должен находиться на отдельной строке.");
    return this.makeNode("ForStatement", {
      variable: variable.value,
      start: from,
      end: to,
      body
    }, start, end);
  }

  parseDrawingCommand() {
    const start = this.take();
    const count = DRAWING_ARGUMENTS[start.type];
    const args = [];

    for (let i = 0; i < count; i += 1) {
      if (i > 0) {
        this.expect("COMMA", "Аргументы команд PXL 3.0 разделяются запятыми.");
      }
      args.push(this.parseExpression());
    }

    const end = this.expect("NEWLINE", "После команды рисования нужен перевод строки.");
    return this.makeNode("DrawingCommand", {
      command: start.type,
      arguments: args
    }, start, end);
  }

  parseExpression() {
    return this.parseLogicalOr();
  }

  parseLogicalOr() {
    let expression = this.parseLogicalAnd();
    while (this.at("OR")) {
      const operator = this.take();
      const right = this.parseLogicalAnd();
      expression = this.makeNode("BinaryExpression", {
        operator: operator.type,
        left: expression,
        right
      }, { ...operator, start: expression.loc.start, line: expression.loc.line, column: expression.loc.column });
    }
    return expression;
  }

  parseLogicalAnd() {
    let expression = this.parseLogicalNot();
    while (this.at("AND")) {
      const operator = this.take();
      const right = this.parseLogicalNot();
      expression = this.makeNode("BinaryExpression", {
        operator: operator.type,
        left: expression,
        right
      }, { ...operator, start: expression.loc.start, line: expression.loc.line, column: expression.loc.column });
    }
    return expression;
  }

  parseLogicalNot() {
    const operators = [];
    while (this.at("NOT")) operators.push(this.take());
    let expression = this.parseEquality();

    for (let i = operators.length - 1; i >= 0; i -= 1) {
      expression = this.makeNode("UnaryExpression", {
        operator: "NOT",
        argument: expression
      }, operators[i], {
        end: expression.loc.end
      });
    }
    return expression;
  }

  parseEquality() {
    let expression = this.parseComparison();
    if (this.at("EQ") || this.at("NE")) {
      const operator = this.take();
      const right = this.parseComparison();
      expression = this.makeNode("BinaryExpression", {
        operator: operator.type,
        left: expression,
        right
      }, { ...operator, start: expression.loc.start, line: expression.loc.line, column: expression.loc.column });
    }
    return expression;
  }

  parseComparison() {
    let expression = this.parseAdditive();
    if (["LT", "LTE", "GT", "GTE"].includes(this.peek().type)) {
      const operator = this.take();
      const right = this.parseAdditive();
      expression = this.makeNode("BinaryExpression", {
        operator: operator.type,
        left: expression,
        right
      }, { ...operator, start: expression.loc.start, line: expression.loc.line, column: expression.loc.column });
    }
    return expression;
  }

  parseAdditive() {
    let expression = this.parseMultiplicative();
    while (this.at("PLUS") || this.at("MINUS")) {
      const operator = this.take();
      const right = this.parseMultiplicative();
      expression = this.makeNode("BinaryExpression", {
        operator: operator.type,
        left: expression,
        right
      }, { ...operator, start: expression.loc.start, line: expression.loc.line, column: expression.loc.column });
    }
    return expression;
  }

  parseMultiplicative() {
    let expression = this.parseUnary();
    while (["STAR", "SLASH", "PERCENT"].includes(this.peek().type)) {
      const operator = this.take();
      const right = this.parseUnary();
      expression = this.makeNode("BinaryExpression", {
        operator: operator.type,
        left: expression,
        right
      }, { ...operator, start: expression.loc.start, line: expression.loc.line, column: expression.loc.column });
    }
    return expression;
  }

  parseUnary() {
    const operators = [];
    while (this.at("MINUS")) operators.push(this.take());
    let expression = this.parsePrimary();

    for (let i = operators.length - 1; i >= 0; i -= 1) {
      expression = this.makeNode("UnaryExpression", {
        operator: "MINUS",
        argument: expression
      }, operators[i], { end: expression.loc.end });
    }
    return expression;
  }

  parsePrimary() {
    const token = this.peek();

    if (this.at("INTEGER")) {
      this.take();
      return this.makeNode("IntegerLiteral", {
        raw: token.value
      }, token, token);
    }

    if (this.at("COLOR_LITERAL")) {
      this.take();
      return this.makeNode("ColorLiteral", {
        value: token.value
      }, token, token);
    }

    if (this.at("IDENTIFIER")) {
      this.take();
      return this.makeNode("Identifier", {
        name: token.value
      }, token, token);
    }

    if (this.at("LPAREN")) {
      const start = this.take();
      const expression = this.parseExpression();
      const end = this.expect("RPAREN", "Ожидается ')' после выражения.");
      return this.makeNode("ParenthesizedExpression", {
        expression
      }, start, end);
    }

    this.fail("Ожидалось выражение.");
  }
}

/**
 * Parse tokens produced by lexPxl3().
 *
 * Success: { ast, error: null }
 * Failure: { ast: null, error }
 */
export function parsePxl3(tokens) {
  if (!Array.isArray(tokens) || tokens.length === 0 || tokens[tokens.length - 1].type !== "EOF") {
    return {
      ast: null,
      error: {
        phase: "parser",
        code: "PARSE001",
        message: "Parser получил некорректный поток токенов.",
        line: 1,
        column: 1,
        offset: 0
      }
    };
  }

  try {
    const ast = new PxlParser(tokens).parseProgram();
    return { ast, error: null };
  } catch (error) {
    if (error && error.phase === "parser") {
      return { ast: null, error };
    }
    throw error;
  }
}
