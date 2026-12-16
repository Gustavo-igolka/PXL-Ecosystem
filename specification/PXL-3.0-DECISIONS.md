# PXL 3.0 — Frozen decisions

Status: **FROZEN** for the initial PXL 3.0.0 language core, 2026-12-16. Syntax or semantic changes require an explicit specification revision.

## Version selection and compatibility

- The version selector examines only the first physical source line. It removes an optional UTF-8 BOM, then trims leading and trailing spaces and tabs for header comparison.
- A first line matching `^VERSION[ \t]+3\.0$` selects PXL 3.0; the header line is removed before lexing.
- A first line matching `^VERSION[ \t]+2\.0$` returns E024 on line 1 before the legacy parser is called.
- If neither supported header matches, the original source is sent unchanged to the PXL 2.0 path. A version declaration after a comment or blank line is not a header.
- Other version strings and differently cased declarations are not recognized as headers and follow the unchanged PXL 2.0 path.
- No header means PXL 2.0. Do not modify the legacy PXL 2.0 parser to implement version selection.
- PXL 2.0 comments, commands, errors and drawing behavior remain unchanged. PXL 3.0 has its own lexical rules behind the dialect boundary.
- PXL 3.0 simple commands use comma-separated arguments, for example `PIXEL x, y`; PXL 2.0 retains its original space-separated syntax.

### E024 — unsupported explicit PXL 2.0 header

User-facing default message:

> Явная директива VERSION 2.0 не поддерживается. Удалите строку VERSION 2.0 для запуска в режиме совместимости или укажите VERSION 3.0.

The error is reported on line 1. Do not expose implementation terms such as version selector or legacy parser in this message.

## Lexical and grammatical rules

- PXL 3.0 statements are line-terminated. `END` is on its own line. The lexer synthesizes a final newline when the last non-empty source line has no line ending.
- Keywords and drawing commands are uppercase and case-sensitive.
- User identifiers are ASCII lowercase and match `[a-z_][a-z0-9_]*`.
- PXL 3.0 comments begin with `//`. A valid `#RRGGBB` token is a color literal; an invalid line-leading `#...` is an error, not a comment.
- `IF` requires `THEN`. Multiple `ELSEIF` branches are allowed.
- `VAR name = expression` requires an initializer. VAR is allowed at top level and inside blocks.
- `FUNC name(parameters) ... END` is top-level only. Parameters and call arguments are comma-separated. Functions are procedures without return values; calls use `CALL name(...)`.
- `..` is reserved for inclusive FOR bounds in this milestone; it is not a general expression/range operator.
- FOR bounds are integer expressions evaluated once. The loop runs inclusively upward; start greater than end means zero iterations.
- No chained comparisons. Each relational/equality level accepts at most one operator. A mixed expression such as `a < b == c` is valid and parses as `(a < b) == c`.
- `NOT` binds below equality and ordered comparisons and above `AND`: `NOT x == 5` means `NOT (x == 5)`; use `(NOT x) == 5` to negate the operand first. Repeated NOT is allowed and applies repeatedly to the complete equality expression.
- `AND` binds above `OR`; both operators short-circuit.
- `NOT`, `AND` and `OR` require integer operands; zero is false and nonzero is true.

## Types, scopes and runtime behavior

- Values are integers or colors. Variable type is inferred at declaration and cannot change.
- Integer arithmetic accepts integers only. Division truncates toward zero; remainder has the sign of the dividend. Division by zero is an error.
- Integers must remain within the JavaScript safe-integer range (-(2^53-1) through +(2^53-1)); overflow is an error.
- Conditions and logical operators require integers; logical results are integer 0 or 1.
- Equality/inequality require operands of the same type. Ordered comparisons require integers.
- COLOR requires a color value. CANVAS dimensions and drawing coordinates/radii require integers.
- Top-level variables are global. Function bodies and IF/ELSEIF/ELSE/FOR bodies introduce lexical scopes. Variables are visible only in their scope and nested scopes.
- Shadowing and duplicate declarations are forbidden. Function parameters are local; duplicate parameter names are errors. Function and variable names use separate namespaces.
- Function declarations are collected before execution. Global variable initializers still execute in source order; a function cannot access a global before that global has been initialized. Semantic analysis checks top-level procedure calls against direct and transitive global-variable dependencies, rejecting a call that could read or assign a later global before initialization.
- Recursion is prohibited. A static call-graph analysis rejects direct and indirect recursion before execution; the active-call limit is an additional runtime guard.
- The FOR loop variable is local to the loop and read-only.
- CANVAS must be the first executed graphics command and may execute only once. Any drawing or graphics-state command before CANVAS is a runtime error. Declarations do not count as graphics commands.
- Shared drawing commands preserve the established PXL 2.0 drawing semantics wherever applicable.

## Runtime safety limits (initial frozen values)

- 100,000 execution ticks per complete run.
- 2,097,152 raster-work operations per complete run, counted cumulatively across drawing commands. Pixel/erase operations count one; clipped line pixels count once each; RECT counts its clipped area; OUTLINE counts its actually traversed visible edges; CIRCLE counts its inspected bounding square; FILL and CLEAR each count the full canvas area. This separate budget permits a single maximum-size FILL/CLEAR and a maximum-radius CIRCLE while bounding repeated expensive raster operations. Exceeding it returns runtime diagnostic RUN014.
- LINE clipping uses exact integer intermediates so endpoints throughout the safe-integer range cannot lose precision. RUN015 is a defensive diagnostic if the clipping algorithm cannot converge within its bounded iteration count; ordinary valid segments should never produce it.
- One tick per executed statement, evaluated expression node, FOR iteration and function invocation. Each event is charged once in its category.
- Maximum 10 nested control blocks.
- Maximum expression nesting depth 50.
- Maximum 100 active function calls.
- Maximum 500 simultaneously active variable bindings.
- Maximum 200 function declarations.
- Canvas dimensions: 1–512 pixels per side.

## Compatibility contract

PXL 2.0 compatibility means identical dimensions and byte-for-byte identical RGBA output for every valid golden fixture, plus matching error code and line number for invalid fixtures. The legacy implementation remains immutable and is the reference oracle. The existing 27/27 PXL 2.0 golden fixtures must continue to pass.

## Deferred specifications

The following are outside the frozen PXL 3.0.0 language core and require separate specifications: exact .pxl metadata schema and serialization, palette operations, symmetry, general coordinate ranges, frame syntax, animation and layer semantics.
