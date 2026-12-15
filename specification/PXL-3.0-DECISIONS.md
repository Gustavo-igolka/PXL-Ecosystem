# PXL 3.0 — Decisions and open points

Status: working decision record, 2026-12-16. The items below are the current implementation proposal and are being sent for independent grammar audit; they are not yet a frozen release contract.

## Version selection and compatibility

- Exact first physical line `VERSION 3.0` selects PXL 3.0. The selector runs before lexing and removes that line from the PXL 3.0 source body.
- If the header is absent, source is sent to the unchanged PXL 2.0 path.
- Explicit `VERSION 2.0` is not supported in this milestone. Do not modify the legacy PXL 2.0 parser to add it.
- PXL 2.0 comments, commands, errors and drawing behavior remain unchanged. PXL 3.0 has its own lexical rules behind the dialect boundary.
- PXL 3.0 simple commands use comma-separated arguments, for example `PIXEL x, y`; PXL 2.0 retains its original space-separated syntax.
- PXL 3.0 statements are line-terminated. `END` is on its own line. The lexer synthesizes a final newline when the last source line has no line ending.

## Lexical and grammatical rules

- Keywords and drawing commands are uppercase and case-sensitive.
- User identifiers are ASCII lowercase and match `[a-z_][a-z0-9_]*`.
- PXL 3.0 comments begin with `//`. A valid `#RRGGBB` token is a color literal; an invalid line-leading `#...` is an error, not a comment.
- `IF` requires `THEN`. Multiple `ELSEIF` branches are allowed.
- `VAR name = expression` requires an initializer. VAR is allowed at top level and inside blocks.
- `FUNC name(parameters) ... END` is top-level only. Parameters and call arguments are comma-separated. Functions are procedures without return values; calls use `CALL name(...)`.
- `..` is reserved for inclusive FOR bounds in this milestone; it is not a general expression/range operator.
- FOR bounds are integer expressions evaluated once. The loop runs inclusively upward; start greater than end means zero iterations.
- No chained comparisons. `NOT` binds below comparisons and above `AND`; `AND` binds above `OR`.
- `AND` and `OR` short-circuit.
- No expression-level function calls, WHILE, BREAK, CONTINUE, RETURN, recursion, closures, arrays, objects or imports.

## Types, scopes and runtime behavior

- Values are integers or colors. Variable type is inferred at declaration and cannot change.
- Integer arithmetic accepts integers only. Division truncates toward zero; remainder has the sign of the dividend. Division by zero is an error.
- Integers must remain within the JavaScript safe-integer range (-(2^53-1) through +(2^53-1)); overflow is an error.
- Conditions and logical operators require integers; zero is false, nonzero is true. Logical results are integer 0 or 1.
- Equality/inequality require operands of the same type. Ordered comparisons require integers.
- COLOR requires a color value. CANVAS dimensions and drawing coordinates/radii require integers.
- Top-level variables are global. Function bodies and IF/ELSEIF/ELSE/FOR bodies introduce lexical scopes. Variables are visible only in their scope and nested scopes.
- Shadowing and duplicate declarations are forbidden. Function parameters are local; duplicate parameter names are errors. Function and variable names use separate namespaces.
- Function declarations are collected before execution. Global variable initializers still execute in source order; a function cannot read a global before that global has been initialized.
- The FOR loop variable is local to the loop and read-only.
- CANVAS must be the first executed graphics command and may execute only once. Any drawing or graphics-state command before CANVAS is a runtime error. Declarations do not count as graphics commands.

## Runtime safety limits (initial proposal)

- 100,000 execution ticks per complete run.
- One tick per executed statement, evaluated expression node, FOR iteration and function invocation.
- Maximum 10 nested control blocks.
- Maximum expression nesting depth 50.
- Maximum 100 active function calls.
- Maximum 500 simultaneously active variable bindings.
- Maximum 200 function declarations.
- Canvas dimensions: 1–512 pixels per side, preserving the existing PXL 2.0 limit.

These limits and exact error-code assignments will be implemented only after the independent audit and test design. Existing PXL 2.0 E001–E009 meanings and messages remain unchanged.

## Compatibility contract

PXL 2.0 compatibility means identical dimensions and byte-for-byte identical RGBA output for every valid golden fixture, plus matching error code and line number for invalid fixtures. The legacy implementation remains immutable and is the reference oracle.

## Still open / requires later specification

- Exact new PXL 3.0 error-code allocation and diagnostic wording.
- Whether semantic checks that do not depend on execution (such as duplicate declarations and unknown function names) happen during analysis or runtime; observable error locations must be deterministic.
- Exact .pxl metadata schema and serialization.
- Palette, symmetry, general coordinate-range, animation and layer syntax and semantics.
- Whether an optional project title/description belongs in source metadata or the editor file wrapper.
