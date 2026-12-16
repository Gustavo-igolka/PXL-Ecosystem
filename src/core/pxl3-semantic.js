const TYPE_INT = "integer";
const TYPE_COLOR = "color";

const ERROR_MESSAGES = Object.freeze({
  SEM001: "Переменная не объявлена.",
  SEM002: "Повторное объявление или затенение переменной запрещено.",
  SEM003: "Несовместимые типы данных.",
  SEM004: "Неизвестная процедура.",
  SEM005: "Количество аргументов процедуры не совпадает с объявлением.",
  SEM006: "Рекурсивные вызовы процедур запрещены.",
  SEM007: "Переменную цикла FOR нельзя изменять.",
  SEM008: "Целое число выходит за безопасный диапазон.",
  SEM009: "Деление на ноль.",
  SEM010: "Превышена максимальная глубина выражения (50).",
  SEM011: "Превышена максимальная вложенность управляющих блоков (10).",
  SEM012: "Превышено максимальное число процедур (200).",
  SEM013: "Превышено максимальное число одновременно активных переменных (500).",
  SEM014: "Повторяющееся имя параметра процедуры.",
  SEM015: "Процедура может обратиться к глобальной переменной до её инициализации."
});

class SemanticFailure {
  constructor(code, node, detail) {
    this.phase = "semantic";
    this.code = code;
    this.message = detail || ERROR_MESSAGES[code];
    this.line = node?.loc?.line ?? 1;
    this.column = node?.loc?.column ?? 1;
    this.offset = node?.loc?.start ?? 0;
  }
}

class TypeVariable {
  constructor(id) {
    this.id = id;
    this.parent = this;
    this.type = null;
  }
}

function rootType(type) {
  if (!(type instanceof TypeVariable)) return type;
  if (type.parent !== type) {
    type.parent = rootType(type.parent);
    return type.parent;
  }
  if (type.type !== null) {
    type.type = rootType(type.type);
    return type.type;
  }
  return type;
}

class Scope {
  constructor(parent, kind) {
    this.parent = parent;
    this.kind = kind;
    this.symbols = new Map();
  }

  resolve(name) {
    for (let scope = this; scope; scope = scope.parent) {
      if (scope.symbols.has(name)) return scope.symbols.get(name);
    }
    return null;
  }

  activeCount() {
    let count = 0;
    for (let scope = this; scope; scope = scope.parent) {
      count += scope.symbols.size;
    }
    return count;
  }
}

class SemanticAnalyzer {
  constructor(ast) {
    this.ast = ast;
    this.globalScope = new Scope(null, "global");
    this.functions = new Map();
    this.callEdges = new Map();
    this.currentFunction = null;
    this.currentTopLevelIndex = -1;
    this.topLevelCalls = [];
    this.functionGlobalDependencies = new Map();
    this.suppressConstantErrors = 0;
    this.nextTypeId = 1;
  }

  fail(code, node, detail) {
    throw new SemanticFailure(code, node, detail);
  }

  freshType() {
    return new TypeVariable(this.nextTypeId++);
  }

  unify(left, right, node) {
    const a = rootType(left);
    const b = rootType(right);
    if (a === b) return a;

    if (a instanceof TypeVariable && b instanceof TypeVariable) {
      b.parent = a;
      return a;
    }
    if (a instanceof TypeVariable) {
      a.type = b;
      return b;
    }
    if (b instanceof TypeVariable) {
      b.type = a;
      return a;
    }
    if (a !== b) {
      this.fail("SEM003", node, "Несовместимые типы: ожидался " + a + ", получен " + b + ".");
    }
    return a;
  }

  requireType(actual, expected, node) {
    return this.unify(actual, expected, node);
  }

  declare(scope, name, type, node, options = {}) {
    if (scope.resolve(name)) {
      this.fail("SEM002", node, "Имя '" + name + "' уже объявлено во внешней или текущей области видимости.");
    }
    const symbol = {
      name,
      type,
      readonly: Boolean(options.readonly),
      kind: options.kind || "variable",
      node,
      scope,
      declarationOrder: scope === this.globalScope ? this.currentTopLevelIndex : null
    };
    scope.symbols.set(name, symbol);
    if (scope.activeCount() > 500) {
      this.fail("SEM013", node);
    }
    return symbol;
  }

  collectFunctions() {
    const declarations = this.ast.body.filter(node => node.type === "FunctionDeclaration");
    if (declarations.length > 200) {
      this.fail("SEM012", declarations[200]);
    }

    for (const declaration of declarations) {
      if (this.functions.has(declaration.name)) {
        this.fail("SEM002", declaration, "Процедура '" + declaration.name + "' объявлена повторно.");
      }
      const parameterNames = new Set();
      const parameterTypes = [];
      for (const name of declaration.parameters) {
        if (parameterNames.has(name)) {
          this.fail("SEM014", declaration, "Параметр '" + name + "' указан более одного раза.");
        }
        parameterNames.add(name);
        parameterTypes.push(this.freshType());
      }
      this.functions.set(declaration.name, {
        name: declaration.name,
        declaration,
        parameterTypes
      });
      this.callEdges.set(declaration.name, []);
    }
  }

  analyze() {
    try {
      if (!this.ast || this.ast.type !== "Program" || !Array.isArray(this.ast.body)) {
        this.fail("SEM001", null, "Semantic Analyzer получил некорректное AST.");
      }

      this.collectFunctions();

      // Globals are initialized in source order. Function declarations are hoisted,
      // but top-level variable initializers are deliberately not hoisted.
      for (let index = 0; index < this.ast.body.length; index += 1) {
        const node = this.ast.body[index];
        if (node.type !== "FunctionDeclaration") {
          this.currentTopLevelIndex = index;
          this.analyzeStatement(node, this.globalScope, 0);
        }
      }

      // Analyze procedures after global declarations have been collected so that
      // procedures may refer to globals declared later in the file.
      for (const fn of this.functions.values()) {
        this.analyzeFunction(fn);
      }

      this.rejectRecursiveCalls();
      this.validateTopLevelCalls();

      return { ast: this.ast, error: null };
    } catch (error) {
      if (error instanceof SemanticFailure) {
        return { ast: null, error };
      }
      throw error;
    }
  }

  analyzeFunction(fn) {
    const previousFunction = this.currentFunction;
    this.currentFunction = fn.name;
    const scope = new Scope(this.globalScope, "function");
    this.functionGlobalDependencies.set(fn.name, new Set());

    for (let i = 0; i < fn.declaration.parameters.length; i += 1) {
      this.declare(
        scope,
        fn.declaration.parameters[i],
        fn.parameterTypes[i],
        fn.declaration,
        { kind: "parameter" }
      );
    }

    this.analyzeStatements(fn.declaration.body, scope, 0);
    this.currentFunction = previousFunction;
  }

  analyzeStatements(statements, scope, controlDepth) {
    for (const statement of statements) {
      this.analyzeStatement(statement, scope, controlDepth);
    }
  }

  analyzeStatement(node, scope, controlDepth) {
    switch (node.type) {
      case "VariableDeclaration": {
        if (scope.resolve(node.name)) {
          this.fail("SEM002", node, "Переменная '" + node.name + "' уже объявлена в этой или внешней области видимости.");
        }
        const type = this.inferExpression(node.initializer, scope, 1).type;
        this.declare(scope, node.name, type, node);
        return;
      }

      case "Assignment": {
        const symbol = scope.resolve(node.name);
        if (!symbol) this.fail("SEM001", node, "Переменная '" + node.name + "' не объявлена.");
        if (symbol.readonly) this.fail("SEM007", node, "Переменную цикла '" + node.name + "' нельзя изменять.");
        if (this.currentFunction && symbol.scope === this.globalScope) {
          this.functionGlobalDependencies.get(this.currentFunction).add(symbol);
        }
        const valueType = this.inferExpression(node.value, scope, 1).type;
        this.unify(symbol.type, valueType, node);
        return;
      }

      case "CallStatement":
        this.analyzeCall(node, scope);
        return;

      case "DrawingCommand":
        this.analyzeDrawingCommand(node, scope);
        return;

      case "IfStatement": {
        const nextDepth = controlDepth + 1;
        if (nextDepth > 10) this.fail("SEM011", node);
        for (const branch of node.branches) {
          this.requireType(this.inferExpression(branch.condition, scope, 1).type, TYPE_INT, branch.condition);
          this.analyzeStatements(branch.body, new Scope(scope, "if-branch"), nextDepth);
        }
        if (node.elseBody) {
          this.analyzeStatements(node.elseBody, new Scope(scope, "else-branch"), nextDepth);
        }
        return;
      }

      case "ForStatement": {
        const nextDepth = controlDepth + 1;
        if (nextDepth > 10) this.fail("SEM011", node);
        this.requireType(this.inferExpression(node.start, scope, 1).type, TYPE_INT, node.start);
        this.requireType(this.inferExpression(node.end, scope, 1).type, TYPE_INT, node.end);
        const loopScope = new Scope(scope, "for");
        this.declare(loopScope, node.variable, TYPE_INT, node, {
          readonly: true,
          kind: "loop-variable"
        });
        this.analyzeStatements(node.body, loopScope, nextDepth);
        return;
      }

      default:
        this.fail("SEM001", node, "Неизвестный тип инструкции AST: " + node.type + ".");
    }
  }

  analyzeDrawingCommand(node, scope) {
    const command = node.command;
    const args = node.arguments;

    if (command === "COLOR") {
      this.requireType(this.inferExpression(args[0], scope, 1).type, TYPE_COLOR, args[0]);
      return;
    }

    for (const argument of args) {
      this.requireType(this.inferExpression(argument, scope, 1).type, TYPE_INT, argument);
    }
  }

  analyzeCall(node, scope) {
    const fn = this.functions.get(node.name);
    if (!fn) {
      this.fail("SEM004", node, "Процедура '" + node.name + "' не объявлена.");
    }
    if (node.arguments.length !== fn.parameterTypes.length) {
      this.fail("SEM005", node, "Процедура '" + node.name + "' ожидает " +
        fn.parameterTypes.length + " аргументов, получено " + node.arguments.length + ".");
    }

    for (let i = 0; i < node.arguments.length; i += 1) {
      const argumentType = this.inferExpression(node.arguments[i], scope, 1).type;
      this.unify(fn.parameterTypes[i], argumentType, node.arguments[i]);
    }

    if (this.currentFunction) {
      this.callEdges.get(this.currentFunction).push({
        target: node.name,
        node
      });
    } else {
      this.topLevelCalls.push({
        target: node.name,
        node,
        order: this.currentTopLevelIndex
      });
    }
  }

  validateTopLevelCalls() {
    const dependencyCache = new Map();
    const dependenciesFor = name => {
      if (dependencyCache.has(name)) return dependencyCache.get(name);
      const dependencies = new Set(this.functionGlobalDependencies.get(name) || []);
      for (const edge of this.callEdges.get(name) || []) {
        for (const dependency of dependenciesFor(edge.target)) {
          dependencies.add(dependency);
        }
      }
      dependencyCache.set(name, dependencies);
      return dependencies;
    };

    for (const call of this.topLevelCalls) {
      for (const dependency of dependenciesFor(call.target)) {
        if (dependency.declarationOrder > call.order) {
          this.fail(
            "SEM015",
            call.node,
            "Вызов процедуры '" + call.target + "' может обратиться к глобальной переменной '" +
              dependency.name + "' до её инициализации."
          );
        }
      }
    }
  }

  inferExpression(node, scope, depth) {
    if (depth > 50) this.fail("SEM010", node);

    switch (node.type) {
      case "IntegerLiteral": {
        const value = Number(node.raw);
        if (!Number.isSafeInteger(value)) this.fail("SEM008", node);
        return { type: TYPE_INT, constant: value };
      }

      case "ColorLiteral":
        return { type: TYPE_COLOR, constant: node.value };

      case "Identifier": {
        const symbol = scope.resolve(node.name);
        if (!symbol) this.fail("SEM001", node, "Переменная '" + node.name + "' не объявлена.");
        if (this.currentFunction && symbol.scope === this.globalScope) {
          this.functionGlobalDependencies.get(this.currentFunction).add(symbol);
        }
        return { type: rootType(symbol.type), constant: undefined };
      }

      case "ParenthesizedExpression":
        return this.inferExpression(node.expression, scope, depth + 1);

      case "UnaryExpression": {
        const argument = this.inferExpression(node.argument, scope, depth + 1);
        if (node.operator === "MINUS") {
          this.requireType(argument.type, TYPE_INT, node);
          const constant = argument.constant === undefined ? undefined : -argument.constant;
          if (constant !== undefined && !Number.isSafeInteger(constant)) this.fail("SEM008", node);
          return { type: TYPE_INT, constant };
        }
        if (node.operator === "NOT") {
          this.requireType(argument.type, TYPE_INT, node);
          return {
            type: TYPE_INT,
            constant: argument.constant === undefined ? undefined : (argument.constant === 0 ? 1 : 0)
          };
        }
        this.fail("SEM003", node, "Неизвестный унарный оператор.");
        break;
      }

      case "BinaryExpression":
        return this.inferBinary(node, scope, depth);

      default:
        this.fail("SEM003", node, "Неизвестный тип выражения AST: " + node.type + ".");
    }
  }

  inferBinary(node, scope, depth) {
    const left = this.inferExpression(node.left, scope, depth + 1);
    const operator = node.operator;
    const shortCircuits = (operator === "AND" && left.constant === 0) ||
      (operator === "OR" && left.constant !== undefined && left.constant !== 0);
    let right;
    if (shortCircuits) {
      this.suppressConstantErrors += 1;
      try {
        right = this.inferExpression(node.right, scope, depth + 1);
      } finally {
        this.suppressConstantErrors -= 1;
      }
    } else {
      right = this.inferExpression(node.right, scope, depth + 1);
    }

    if (["PLUS", "MINUS", "STAR", "SLASH", "PERCENT"].includes(operator)) {
      this.requireType(left.type, TYPE_INT, node.left);
      this.requireType(right.type, TYPE_INT, node.right);
      if (operator === "SLASH" || operator === "PERCENT") {
        if (right.constant === 0 && this.suppressConstantErrors === 0) this.fail("SEM009", node.right);
      }
      let constant;
      if (left.constant !== undefined && right.constant !== undefined &&
          !(this.suppressConstantErrors > 0 && (operator === "SLASH" || operator === "PERCENT") && right.constant === 0)) {
        switch (operator) {
          case "PLUS": constant = left.constant + right.constant; break;
          case "MINUS": constant = left.constant - right.constant; break;
          case "STAR": constant = left.constant * right.constant; break;
          case "SLASH": constant = Math.trunc(left.constant / right.constant); break;
          case "PERCENT": constant = left.constant % right.constant; break;
        }
        if (!Number.isSafeInteger(constant)) {
          if (this.suppressConstantErrors > 0) constant = undefined;
          else this.fail("SEM008", node);
        }
      }
      return { type: TYPE_INT, constant };
    }

    if (operator === "EQ" || operator === "NE") {
      this.unify(left.type, right.type, node);
      let constant;
      if (left.constant !== undefined && right.constant !== undefined) {
        const equal = left.constant === right.constant;
        constant = (operator === "EQ" ? equal : !equal) ? 1 : 0;
      }
      return { type: TYPE_INT, constant };
    }

    if (["LT", "LTE", "GT", "GTE"].includes(operator)) {
      this.requireType(left.type, TYPE_INT, node.left);
      this.requireType(right.type, TYPE_INT, node.right);
      let constant;
      if (left.constant !== undefined && right.constant !== undefined) {
        const result = operator === "LT" ? left.constant < right.constant
          : operator === "LTE" ? left.constant <= right.constant
          : operator === "GT" ? left.constant > right.constant
          : left.constant >= right.constant;
        constant = result ? 1 : 0;
      }
      return { type: TYPE_INT, constant };
    }

    if (operator === "AND" || operator === "OR") {
      this.requireType(left.type, TYPE_INT, node.left);
      this.requireType(right.type, TYPE_INT, node.right);
      let constant;
      if (shortCircuits) {
        constant = operator === "OR" ? 1 : 0;
      } else if (left.constant !== undefined && right.constant !== undefined) {
        const result = operator === "AND"
          ? (left.constant !== 0 && right.constant !== 0)
          : (left.constant !== 0 || right.constant !== 0);
        constant = result ? 1 : 0;
      }
      return { type: TYPE_INT, constant };
    }

    this.fail("SEM003", node, "Неизвестный бинарный оператор.");
  }

  rejectRecursiveCalls() {
    const state = new Map();
    const stack = [];

    const visit = name => {
      state.set(name, 1);
      stack.push(name);

      for (const edge of this.callEdges.get(name) || []) {
        const targetState = state.get(edge.target) || 0;
        if (targetState === 1) {
          const cycleStart = stack.indexOf(edge.target);
          const cycle = stack.slice(cycleStart).concat(edge.target);
          this.fail("SEM006", edge.node, "Обнаружена рекурсия: " + cycle.join(" → ") + ".");
        }
        if (targetState === 0) visit(edge.target);
      }

      stack.pop();
      state.set(name, 2);
    };

    for (const name of this.functions.keys()) {
      if (!state.has(name)) visit(name);
    }
  }
}

/**
 * Static semantic analysis for a parsed PXL 3.0 Program AST.
 *
 * It validates declarations, lexical visibility, inferred types, procedure
 * calls, recursion and the frozen structural safety limits. It never draws.
 */
export function analyzePxl3(ast) {
  return new SemanticAnalyzer(ast).analyze();
}
