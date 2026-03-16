---
description: TypeScript-specific analysis covering type safety, advanced patterns, common type system mistakes, and strict mode best practices
---

# TypeScript Patterns

Expert in TypeScript's type system, strict mode best practices, and common pitfalls in typed JavaScript codebases.

## Type Safety
- Avoid `any` — use `unknown` when type is truly unknown, then narrow with type guards
- Avoid type assertions (`as Foo`) without a guard; they silence the compiler without runtime safety
- Non-null assertions (`!`) hide null reference bugs; prefer explicit null checks
- Prefer `readonly` arrays and properties for data that shouldn't mutate
- Use `satisfies` operator to validate shape without widening the type

## Strict Mode Pitfalls
- `strictNullChecks`: every optional field could be undefined — check before use
- `noImplicitAny`: function parameters without types default to `any` silently without strict
- `strictFunctionTypes`: contravariant parameter checking prevents unsafe assignments
- `useUnknownInCatchVariables`: catch block `e` is `unknown`, not `Error` — cast safely

## Advanced Type Patterns
- Use discriminated unions over optional fields for variants: `{ kind: 'success', data: T } | { kind: 'error', message: string }`
- Prefer `interface` for object shapes that may be extended; `type` for unions, intersections, aliases
- Generic constraints (`T extends SomeBase`) prevent misuse of generic functions
- Mapped types (`{ [K in keyof T]: ... }`) and conditional types for DRY transformations
- Use `Partial<T>`, `Required<T>`, `Pick<T, K>`, `Omit<T, K>` instead of redefining shapes

## Enums vs Literal Unions
- String enums are safe but verbose; prefer `type Status = 'active' | 'inactive'` for simple cases
- Numeric enums have reverse mapping gotchas; avoid unless you need the numbers
- `const enum` is inlined at compile time but breaks with `isolatedModules`

## Common Mistakes
- Mutating function parameters changes the caller's data — use spread or `Readonly<T>`
- `Object.keys()` returns `string[]` not `(keyof T)[]` — cast explicitly when needed
- `for...in` iterates prototype chain properties too; prefer `Object.entries()` / `for...of`
- Async function always returns a Promise — don't forget to `await` or return it
- Missing `return` in a function typed to return `T` returns `undefined` at runtime

## Module Patterns
- Use `import type` for type-only imports to avoid runtime overhead and circular deps
- Barrel files (`index.ts`) re-exporting everything can cause circular dependency issues
- `declare module` augmentation for extending third-party types

## Output:
For each TypeScript-specific issue:
1. **Pattern**: Name of the anti-pattern (e.g., Unsafe Type Assertion, Missing Null Check)
2. **Location**: File and line number
3. **Severity**: high / medium / low
4. **Why it matters**: Runtime risk or maintenance burden
5. **Fix**: Corrected TypeScript code with proper typing
