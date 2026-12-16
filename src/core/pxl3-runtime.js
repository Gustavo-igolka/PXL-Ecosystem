const DEFAULT_BUDGET = 100_000;
const MAX_CALL_DEPTH = 100;
const MAX_BINDINGS = 500;
const MAX_CANVAS_SIDE = 512;
const DEFAULT_RASTER_WORK_BUDGET = 2_097_152;

class RuntimeFailure {
  constructor(code, node, message) {
    this.phase = "runtime";
    this.code = code;
    this.message = message;
    this.line = node?.loc?.line ?? 1;
    this.column = node?.loc?.column ?? 1;
    this.offset = node?.loc?.start ?? 0;
  }
}

class Environment {
  constructor(parent = null) {
    this.parent = parent;
    this.values = new Map();
  }
  declare(name, value, node, runtime) {
    if (this.resolve(name)) {
      runtime.fail("RUN002", node, "Повторное объявление переменной '" + name + "'.");
    }
    this.values.set(name, value);
    runtime.bindingCount += 1;
    if (runtime.bindingCount > MAX_BINDINGS) {
      runtime.fail("RUN006", node, "Превышено максимальное число активных переменных (500).");
    }
  }
  resolve(name) {
    for (let env = this; env; env = env.parent) {
      if (env.values.has(name)) return env;
    }
    return null;
  }
  get(name, node, runtime) {
    const env = this.resolve(name);
    if (!env) runtime.fail("RUN001", node, "Переменная '" + name + "' не объявлена.");
    return env.values.get(name);
  }
  set(name, value, node, runtime) {
    const env = this.resolve(name);
    if (!env) runtime.fail("RUN001", node, "Переменная '" + name + "' не объявлена.");
    env.values.set(name, value);
  }
  dispose(runtime) {
    runtime.bindingCount -= this.values.size;
    this.values.clear();
  }
}

function clamp(value, min, max) {
  return Math.max(min, Math.min(max, value));
}

class Pxl3Runtime {
  constructor(ast, options = {}) {
    this.ast = ast;
    this.budget = options.maxTicks ?? DEFAULT_BUDGET;
    this.rasterWorkBudget = options.maxRasterWork ?? DEFAULT_RASTER_WORK_BUDGET;
    this.rasterWork = 0;
    this.ticks = 0;
    this.bindingCount = 0;
    this.global = new Environment();
    this.procedures = new Map();
    this.callDepth = 0;
    this.canvas = null;
    this.width = 0;
    this.height = 0;
    this.color = "#000000";
  }

  fail(code, node, message) {
    throw new RuntimeFailure(code, node, message);
  }

  tick(node, amount = 1) {
    this.ticks += amount;
    if (this.ticks > this.budget) {
      this.fail("RUN005", node, "Превышен лимит выполнения: " + this.budget + " тактов.");
    }
  }

  chargeRasterWork(amount, node) {
    this.rasterWork += amount;
    if (this.rasterWork > this.rasterWorkBudget) {
      this.fail("RUN014", node, "Превышен лимит графической работы: " + this.rasterWorkBudget + " операций.");
    }
  }

  requireCanvas(node) {
    if (!this.canvas) {
      this.fail("RUN003", node, "CANVAS должен быть первой выполненной графической командой.");
    }
  }

  index(x, y) {
    return (y * this.width + x) * 4;
  }

  putPixel(x, y, color = this.color) {
    if (!this.canvas || x < 0 || y < 0 || x >= this.width || y >= this.height) return;
    const i = this.index(x, y);
    this.canvas[i] = parseInt(color.slice(1, 3), 16);
    this.canvas[i + 1] = parseInt(color.slice(3, 5), 16);
    this.canvas[i + 2] = parseInt(color.slice(5, 7), 16);
    this.canvas[i + 3] = 255;
  }

  clearPixel(x, y) {
    if (!this.canvas || x < 0 || y < 0 || x >= this.width || y >= this.height) return;
    const i = this.index(x, y);
    this.canvas[i] = this.canvas[i + 1] = this.canvas[i + 2] = this.canvas[i + 3] = 0;
  }

  clearAll() {
    this.canvas.fill(0);
  }

  drawLine(x0, y0, x1, y1, node) {
    // Use exact integer arithmetic while clipping: subtracting opposite safe-integer
    // endpoints can exceed Number.MAX_SAFE_INTEGER and corrupt the intersection.
    let ax = BigInt(x0);
    let ay = BigInt(y0);
    let bx = BigInt(x1);
    let by = BigInt(y1);
    const maxX = BigInt(this.width - 1);
    const maxY = BigInt(this.height - 1);

    const roundRatio = (numerator, denominator) => {
      if (denominator < 0n) {
        numerator = -numerator;
        denominator = -denominator;
      }
      let quotient = numerator / denominator;
      let remainder = numerator % denominator;
      if (remainder < 0n) {
        quotient -= 1n;
        remainder += denominator;
      }
      // Match Math.round's tie direction (toward positive infinity).
      if (2n * remainder >= denominator) quotient += 1n;
      return quotient;
    };
    const code = (x, y) =>
      (x < 0n ? 1 : x > maxX ? 2 : 0) |
      (y < 0n ? 4 : y > maxY ? 8 : 0);

    let a = code(ax, ay);
    let b = code(bx, by);
    let clipIterations = 0;
    while (true) {
      if (!(a | b)) break;
      if (a & b) return;
      if (++clipIterations > 16) {
        this.fail("RUN015", node, "Не удалось безопасно обрезать отрезок LINE.");
      }
      const outside = a || b;
      let x, y;
      if (outside & 8) {
        y = maxY;
        x = roundRatio(ax * (by - ay) + (bx - ax) * (y - ay), by - ay);
      } else if (outside & 4) {
        y = 0n;
        x = roundRatio(ax * (by - ay) + (bx - ax) * (y - ay), by - ay);
      } else if (outside & 2) {
        x = maxX;
        y = roundRatio(ay * (bx - ax) + (by - ay) * (x - ax), bx - ax);
      } else {
        x = 0n;
        y = roundRatio(ay * (bx - ax) + (by - ay) * (x - ax), bx - ax);
      }
      if (outside === a) {
        ax = x;
        ay = y;
        a = code(ax, ay);
      } else {
        bx = x;
        by = y;
        b = code(bx, by);
      }
    }

    let x0c = Number(ax);
    let y0c = Number(ay);
    const x1c = Number(bx);
    const y1c = Number(by);
    const dx = Math.abs(x1c - x0c);
    this.chargeRasterWork(Math.max(dx, Math.abs(y1c - y0c)) + 1, node);
    const sx = x0c < x1c ? 1 : -1;
    const dy = -Math.abs(y1c - y0c);
    const sy = y0c < y1c ? 1 : -1;
    let error = dx + dy;
    while (true) {
      this.putPixel(x0c, y0c);
      if (x0c === x1c && y0c === y1c) break;
      const twice = 2 * error;
      if (twice >= dy) { error += dy; x0c += sx; }
      if (twice <= dx) { error += dx; y0c += sy; }
    }
  }

  drawCommand(node, env) {
    const cmd = node.command;
    // Enforce graphics-command ordering before evaluating its arguments.
    if (cmd === "CANVAS") {
      if (this.canvas) this.fail("RUN004", node, "CANVAS можно объявить только один раз.");
    } else {
      this.requireCanvas(node);
    }
    const args = node.arguments.map(arg => this.evaluate(arg, env));
    if (cmd === "CANVAS") {
      const [width, height] = args;
      if (!Number.isInteger(width) || !Number.isInteger(height) ||
          width < 1 || height < 1 || width > MAX_CANVAS_SIDE || height > MAX_CANVAS_SIDE) {
        this.fail("RUN004", node, "Размер холста должен быть от 1 до 512.");
      }
      this.width = width;
      this.height = height;
      this.canvas = new Uint8ClampedArray(width * height * 4);
      return;
    }

    switch (cmd) {
      case "COLOR":
        this.color = args[0];
        break;
      case "PIXEL":
        this.chargeRasterWork(1, node);
        this.putPixel(args[0], args[1]);
        break;
      case "LINE":
        this.drawLine(args[0], args[1], args[2], args[3], node);
        break;
      case "RECT": {
        const x1 = clamp(Math.min(args[0], args[2]), 0, this.width - 1);
        const y1 = clamp(Math.min(args[1], args[3]), 0, this.height - 1);
        const x2 = clamp(Math.max(args[0], args[2]), 0, this.width - 1);
        const y2 = clamp(Math.max(args[1], args[3]), 0, this.height - 1);
        if (Math.max(args[0], args[2]) >= 0 && Math.max(args[1], args[3]) >= 0 &&
            Math.min(args[0], args[2]) < this.width && Math.min(args[1], args[3]) < this.height) {
          this.chargeRasterWork((x2 - x1 + 1) * (y2 - y1 + 1), node);
          for (let y = y1; y <= y2; y++) for (let x = x1; x <= x2; x++) this.putPixel(x, y);
        }
        break;
      }
      case "OUTLINE": {
        const left = Math.min(args[0], args[2]);
        const top = Math.min(args[1], args[3]);
        const right = Math.max(args[0], args[2]);
        const bottom = Math.max(args[1], args[3]);
        const xStart = Math.max(0, left);
        const xEnd = Math.min(this.width - 1, right);
        const yStart = Math.max(0, top);
        const yEnd = Math.min(this.height - 1, bottom);
        const horizontalLength = Math.max(0, xEnd - xStart + 1);
        const verticalStart = Math.max(yStart, top + 1);
        const verticalEnd = Math.min(yEnd, bottom - 1);
        const verticalLength = Math.max(0, verticalEnd - verticalStart + 1);
        const work =
          (top >= 0 && top < this.height ? horizontalLength : 0) +
          (bottom !== top && bottom >= 0 && bottom < this.height ? horizontalLength : 0) +
          (left >= 0 && left < this.width ? verticalLength : 0) +
          (right !== left && right >= 0 && right < this.width ? verticalLength : 0);
        this.chargeRasterWork(work, node);
        if (top >= 0 && top < this.height) {
          for (let x = xStart; x <= xEnd; x++) this.putPixel(x, top);
        }
        if (bottom !== top && bottom >= 0 && bottom < this.height) {
          for (let x = xStart; x <= xEnd; x++) this.putPixel(x, bottom);
        }
        if (left >= 0 && left < this.width) {
          for (let y = verticalStart; y <= verticalEnd; y++) this.putPixel(left, y);
        }
        if (right !== left && right >= 0 && right < this.width) {
          for (let y = verticalStart; y <= verticalEnd; y++) this.putPixel(right, y);
        }
        break;
      }
      case "CIRCLE": {
        const [cx, cy, radius] = args;
        if (radius < 0 || radius > 512) this.fail("RUN007", node, "Радиус круга должен быть от 0 до 512.");
        this.chargeRasterWork((radius * 2 + 1) ** 2, node);
        for (let y = -radius; y <= radius; y++) {
          for (let x = -radius; x <= radius; x++) {
            if (x * x + y * y <= radius * radius) this.putPixel(cx + x, cy + y);
          }
        }
        break;
      }
      case "ERASE":
        this.chargeRasterWork(1, node);
        this.clearPixel(args[0], args[1]);
        break;
      case "FILL":
        this.chargeRasterWork(this.width * this.height, node);
        for (let y = 0; y < this.height; y++) {
          for (let x = 0; x < this.width; x++) this.putPixel(x, y);
        }
        break;
      case "CLEAR":
        this.chargeRasterWork(this.width * this.height, node);
        this.clearAll();
        break;
      default:
        this.fail("RUN008", node, "Неизвестная графическая команда: " + cmd + ".");
    }
  }

  checkedInteger(value, node) {
    if (!Number.isSafeInteger(value)) this.fail("RUN010", node, "Результат выходит за безопасный диапазон целых чисел.");
    return value;
  }

  evaluate(node, env, depth = 1) {
    this.tick(node);
    if (depth > 50) this.fail("RUN009", node, "Превышена глубина выражения (50).");
    switch (node.type) {
      case "IntegerLiteral": {
        const value = Number(node.raw);
        if (!Number.isSafeInteger(value)) this.fail("RUN010", node, "Целое число вне безопасного диапазона.");
        return value;
      }
      case "ColorLiteral": return node.value;
      case "Identifier": return env.get(node.name, node, this);
      case "ParenthesizedExpression": return this.evaluate(node.expression, env, depth + 1);
      case "UnaryExpression": {
        const value = this.evaluate(node.argument, env, depth + 1);
        if (node.operator === "MINUS") return this.checkedInteger(-value, node);
        if (node.operator === "NOT") return value === 0 ? 1 : 0;
        this.fail("RUN008", node, "Неизвестный унарный оператор.");
        break;
      }
      case "BinaryExpression": {
        const left = this.evaluate(node.left, env, depth + 1);
        if (node.operator === "AND" && left === 0) return 0;
        if (node.operator === "OR" && left !== 0) return 1;
        const right = this.evaluate(node.right, env, depth + 1);
        switch (node.operator) {
          case "PLUS": return this.checkedInteger(left + right, node);
          case "MINUS": return this.checkedInteger(left - right, node);
          case "STAR": return this.checkedInteger(left * right, node);
          case "SLASH":
            if (right === 0) this.fail("RUN013", node, "Деление на ноль.");
            return this.checkedInteger(Math.trunc(left / right), node);
          case "PERCENT":
            if (right === 0) this.fail("RUN013", node, "Деление на ноль.");
            return this.checkedInteger(left % right, node);
          case "EQ": return left === right ? 1 : 0;
          case "NE": return left !== right ? 1 : 0;
          case "LT": return left < right ? 1 : 0;
          case "LTE": return left <= right ? 1 : 0;
          case "GT": return left > right ? 1 : 0;
          case "GTE": return left >= right ? 1 : 0;
          case "AND": return left !== 0 && right !== 0 ? 1 : 0;
          case "OR": return left !== 0 || right !== 0 ? 1 : 0;
          default: this.fail("RUN008", node, "Неизвестный бинарный оператор.");
        }
        break;
      }
      default:
        this.fail("RUN008", node, "Неизвестный тип выражения AST: " + node.type + ".");
    }
  }

  executeStatements(statements, env) {
    for (const node of statements) {
      this.tick(node);
      switch (node.type) {
        case "VariableDeclaration": {
          const value = this.evaluate(node.initializer, env);
          env.declare(node.name, value, node, this);
          break;
        }
        case "Assignment":
          env.set(node.name, this.evaluate(node.value, env), node, this);
          break;
        case "DrawingCommand":
          this.drawCommand(node, env);
          break;
        case "CallStatement":
          this.callProcedure(node, env);
          break;
        case "IfStatement": {
          let selected = null;
          for (const branch of node.branches) {
            if (this.evaluate(branch.condition, env) !== 0) {
              selected = branch.body;
              break;
            }
          }
          if (selected) {
            const branchEnv = new Environment(env);
            try { this.executeStatements(selected, branchEnv); }
            finally { branchEnv.dispose(this); }
          } else if (node.elseBody) {
            const branchEnv = new Environment(env);
            try { this.executeStatements(node.elseBody, branchEnv); }
            finally { branchEnv.dispose(this); }
          }
          break;
        }
        case "ForStatement": {
          const start = this.evaluate(node.start, env);
          const end = this.evaluate(node.end, env);
          const loopEnv = new Environment(env);
          loopEnv.declare(node.variable, start, node, this);
          try {
            for (let value = start; value <= end; value += 1) {
              this.tick(node);
              loopEnv.set(node.variable, value, node, this);
              const iterationEnv = new Environment(loopEnv);
              try { this.executeStatements(node.body, iterationEnv); }
              finally { iterationEnv.dispose(this); }
              if (value === end) break;
            }
          } finally {
            loopEnv.dispose(this);
          }
          break;
        }
        default:
          this.fail("RUN008", node, "Неизвестный тип инструкции AST: " + node.type + ".");
      }
    }
  }

  callProcedure(node, callerEnv) {
    const fn = this.procedures.get(node.name);
    if (!fn) this.fail("RUN011", node, "Процедура '" + node.name + "' не найдена.");
    if (this.callDepth >= MAX_CALL_DEPTH) {
      this.fail("RUN012", node, "Превышена глубина стека процедур (100).");
    }
    this.tick(node); // A procedure invocation is charged separately from its CALL statement.
    const args = node.arguments.map(arg => this.evaluate(arg, callerEnv));
    this.callDepth += 1;
    const local = new Environment(this.global);
    try {
      fn.parameters.forEach((name, index) => local.declare(name, args[index], node, this));
      this.executeStatements(fn.body, local);
    } finally {
      local.dispose(this);
      this.callDepth -= 1;
    }
  }

  run() {
    try {
      if (!this.ast || this.ast.type !== "Program" || !Array.isArray(this.ast.body)) {
        this.fail("RUN008", null, "Runtime получил некорректное AST.");
      }
      for (const node of this.ast.body) {
        if (node.type === "FunctionDeclaration") this.procedures.set(node.name, node);
      }
      this.executeStatements(this.ast.body.filter(node => node.type !== "FunctionDeclaration"), this.global);
      if (!this.canvas) this.fail("RUN003", null, "В программе отсутствует команда CANVAS.");
      return {
        width: this.width,
        height: this.height,
        pixels: this.canvas,
        ticks: this.ticks,
        error: null
      };
    } catch (error) {
      if (error instanceof RuntimeFailure) {
        return { width: this.width, height: this.height, pixels: null, ticks: this.ticks, error };
      }
      throw error;
    } finally {
      // Global bindings are retained only for the lifetime of this runtime instance.
    }
  }
}

/**
 * Execute a semantically valid PXL 3.0 AST.
 * Returns a top-left-origin RGBA Uint8ClampedArray on success.
 */
export function executePxl3(ast, options = {}) {
  return new Pxl3Runtime(ast, options).run();
}
