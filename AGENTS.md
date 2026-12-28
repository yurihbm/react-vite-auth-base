# AGENTS.md

Guide for coding agents operating in `react-vite-auth-base`.

This repo is a modular React frontend template meant for maintainability,
testability, and incremental feature growth (especially with
[`go-net-http-auth-base`](https://github.com/yurihbm/go-net-http-auth-base)).

## Stack and canonical config files

- Package manager: `pnpm`
- Framework/build: React + Vite
- Language: TypeScript (`strict`)
- Routing: TanStack Router (file-based)
- Server state: TanStack React Query
- Styling: Tailwind CSS + `tailwind-variants`
- Testing: Vitest (`happy-dom`) + Storybook Vitest project
- Linting: Oxlint
- Formatting: Oxfmt + import sorting + Tailwind class sorting

Primary references:

- `README.md`
- `docs/DESIGN.md`
- `package.json`
- `oxlint.config.ts`
- `oxfmt.config.ts`
- `vite.config.ts`
- `tsconfig.app.json`
- `.storybook/main.ts`

## Build, lint, typecheck, and test commands

Run from repository root.

```bash
pnpm build
pnpm build-storybook
pnpm dev
pnpm format
pnpm lint
pnpm preview
pnpm storybook
pnpm test
pnpm test:watch
pnpm test:ci
pnpm test:coverage
pnpm typecheck
```

Notes:

- `pnpm build` runs `tsc -b` then `vite build`.
- `pnpm test:ci` runs `vitest run --bail 1`.
- Vitest project names: `unit/integration`, `storybook`.

### Single-test execution (important)

Current unit/integration include pattern from `vite.config.ts`:

- `src/**/tests.{ts,tsx}`

Run a single test file:

```bash
pnpm test --project "unit/integration" src/lib/ui/components/button/tests.tsx
pnpm test:watch --project "unit/integration" src/lib/ui/components/text-input/tests.tsx
```

Run by test name:

```bash
pnpm test --project "unit/integration" -t "renders correctly"
```

Run Storybook tests only:

```bash
pnpm test --project "storybook"
```

## Required validation flow for changes

Before concluding any code change, run targeted tests to validate behavior.

Lint and formatting are automated via pre-commit hooks, but you can also run them manually to check.

## Project structure and placement patterns

Follow module-oriented layout under `src/`:

- `src/routes/`: route definitions and route composition.
- `src/modules/<module-name>/`: module-specific code.
- `src/modules/shared/`: app-aware pieces shared across modules (e.g.
  `ThemeToggle`, `LanguageSwitcher`, `ButtonLink`, `usePageTitle`).
- `src/lib/<lib-name>/`: app-agnostic libraries (`ui`, `charts`, `i18n`, `api`,
  `tests`, `dev-tools`). Libraries never import from `src/modules/`.

Import aliases: `@lib/*` (`src/lib`), `@modules/*` (`src/modules`) and `@src/*`
(`src`). Prefer them over relative parent (`../`) imports.

Current module folder structure (see `src/modules/<module-name>/*`; `src/lib/ui`
follows the same components/hooks/utils layout):

- components/
  - \<component-name\>/
    - `constants.ts` for constants specific to the component (optional, only if needed).
    - `index.tsx` for component implementation and exported props.
    - `stories.tsx` for Storybook stories.
    - `styles.ts` for `tailwind-variants` style contracts.
    - `tests.tsx` for Vitest tests.
    - `types.ts` for any complex types or interfaces specific to the component (optional, only if needed).
  - `index.ts` for barrel exports of all components.
- hooks/
  - \<hook-name\>/
    - `index.ts` for hook implementation and exported types.
    - `tests.ts` for Vitest tests.
  - `index.ts` for barrel exports of all hooks.
- services/
  - \<service-name\>/
    - `index.ts` for service implementation and exported types.
    - `tests.ts` for Vitest tests.
  - `index.ts` for barrel exports of all services.
- types/
  - `<type-name>.ts`: for module-specific types and interfaces that are not tied to a single component, hook, service, or utility (optional, only if needed).
  - `index.ts` for barrel exports of all types.
- utils/
  - \<util-name\>/
    - `index.ts` for utility function implementation and exported types.
    - `tests.ts` for Vitest tests.
  - `index.ts` for barrel exports of all utilities.
- `index.ts` for barrel exports of all module code.

## UI composition and design tokens

Full reference, rationale and identity: `docs/DESIGN.md`. Tokens live in
`src/main.css`.

- Use semantic tokens and the generated utilities only (`bg-surface`,
  `text-foreground-muted`, `border-border-control`, `rounded-control`,
  `rounded-surface`, `shadow-raised`, `shadow-overlay`, `text-2xs` to
  `text-4xl`); never arbitrary values or raw palette colors.
- Focus: rely on the global `:focus-visible`; for composite controls use
  `focus-outline` (`focus-within:focus-outline`,
  `peer-focus-visible:focus-outline`), not `ring-*`.
- Compose with the `@lib/ui` primitives: `Heading`, `Text`, `Container`,
  `Stack`, `Inline`, `PageHeader`, `Section`, `SettingRow`, `Divider`,
  `EmptyState`, `InlineError`, `DescriptionList`, `Navbar`, `NavLink`,
  `SkipLink`; app-aware: `AuthLayout` (`@modules/auth`), `ButtonLink` and
  `usePageTitle` (`@modules/shared`).
- Every page renders one `h1` (`PageHeader` in a `Container` > `Stack` with
  `py-6`, or `AuthLayout`) and calls `usePageTitle(t("..."))`. Do not copy
  wrapper classes into routes.
- Buttons keep their own width (`self-end`), never `w-full`. Form errors use
  `Alert` or `InlineError`, never bare red text; forms call
  `useFocusFirstInvalid`.
- Destructive actions go in `Section surface tone="danger"` with a confirm
  `Dialog`; cursor lists use the "Load more" pattern (`UsersList`,
  `AuditLogsList`).
- Targets: at least 24px for links and small buttons, 44px for icon buttons.
- When you change a `src/lib/ui` component or a token in `src/main.css`, tell
  the user that `docs/design/design-system.fig` may now be out of date; do not edit it unasked.

## Formatting, imports, and style conventions

From `.editorconfig` and `oxfmt.config.ts`:

- Use tabs (`indent_style = tab`, `tabWidth = 2`).
- Max line width: `80`.
- Use double quotes.
- Keep semicolons.
- Use `lf` line endings and final newline.

Import ordering is automated via Oxfmt; keep groups consistent:

1. Type imports (`import type`, node first)
2. Built-in modules
3. Third-party modules
4. `@modules/...`, `@lib/...`, `@src/...` imports
5. Relative imports

Additional conventions observed in code:

- Prefer `import type` for type-only symbols.
- Keep blank lines between import groups.
- Respect existing barrel-export boundaries.
- Let Oxfmt sort class names.

## TypeScript, naming, and React guidance

- Keep strict typing; avoid `any`.
- Export explicit prop types/interfaces for public components.
- Reuse utility types (`ComponentPropsWithRef`, `VariantProps`) where useful.
- Keep components focused, functional, and composable.
- Prefer importing React APIs and types from 'react' instead of using React global.
- In route files, use TanStack route factories (`createRootRoute`,
  `createFileRoute`).

Naming:

- Components, types, interfaces: `PascalCase`.
- Variables, functions: `camelCase`.
- Route filenames follow TanStack conventions (`__root.tsx`, `index.tsx`).
- Shared constants: `UPPER_SNAKE_CASE`.

## Testing and error-handling expectations

- Use Vitest + Testing Library.
- Co-locate tests with function/component code.
- Keep `tests.tsx` naming to match current include pattern.
- Prefer behavior assertions; snapshots are acceptable when stable.
- For new logic/bug fixes, write or update tests first (TDD cycle).
- Do not swallow errors silently; handle async failures explicitly.
- Preserve accessibility semantics (`label`, `aria-*`, disabled behavior).
- Coverage thresholds in `vite.config.ts` are a ratchet: `pnpm test:coverage`
  fails below them and `autoUpdate` raises them, so commit the new values. React
  Compiler's memoization branches are ignored by `coverage.ignoreNode`
  (facebook/react#32950); if branch coverage drops after a compiler upgrade,
  check that filter first.

## API client

- Use `client` from `@lib/api`; never call `fetch` directly. Errors are
  `APIError` with a `key`; show them with `useApiErrorMessage(error)` (`errors`
  i18n namespace) instead of `error.message`.
- Validate response data with `request(schema, client.get(...))`.
- Session renewal (refresh on `auth.unauthorized`) is inside the client;
  register `client.onSessionExpired(cb)` at the app entry point, since libs
  never import modules.
- Dev integration: `VITE_API_BASE_URL=http://localhost:8080`, no proxy (refresh
  cookie `Path=/auth/refresh`), always `localhost`, never `127.0.0.1`. Backend
  env values are listed in `README.md`.
- In tests use `mockFetch` / `jsonResponse` from `@lib/tests`; no MSW.

## Skills and path-scoped rules

Prefer these project skills (`.claude/skills/`) over writing the boilerplate by hand:

- `react-component-scaffolder`: `node .claude/skills/react-component-scaffolder/scripts/scaffold.ts <ComponentName> [--module <name>]` creates `index.tsx`, `styles.ts`, `stories.tsx`, `tests.tsx` and the barrel export in `src/lib/ui` or a module.
- `api-service-scaffolder`: `node .claude/skills/api-service-scaffolder/scripts/scaffold.ts <ServiceName> --module <name> --kind <query|mutation> --path </endpoint>` creates a React Query service over `@lib/api` with a `mockFetch` test and the barrel export.
- `route-checklist`: checklist for adding a route (guard, services and components, i18n, route tree, tests).

Area-specific conventions live in `.claude/rules/`, loaded when matching files are read or edited:

| Topic                       | File                                | Loaded for                                                          |
| --------------------------- | ----------------------------------- | ------------------------------------------------------------------- |
| Components, styles, stories | `.claude/rules/ui-components.md`    | `src/lib/ui/**`, `src/lib/charts/**`, `src/modules/*/components/**` |
| Modules and services        | `.claude/rules/modules-services.md` | `src/modules/**`                                                    |
| Routes and guards           | `.claude/rules/routes.md`           | `src/routes/**`                                                     |
| API client                  | `.claude/rules/api.md`              | `src/lib/api/**`                                                    |
| i18n                        | `.claude/rules/i18n.md`             | `src/lib/i18n/**`, `public/locales/**`                              |
| Tests and stories           | `.claude/rules/testing.md`          | `**/tests.ts(x)`, `**/stories.tsx`, `src/lib/tests/**`              |

## Generated files and non-editable artifacts

- `src/routeTree.gen.ts` is generated by TanStack Router tooling.
- Avoid manual edits to generated files unless tooling workflow requires it.

## Final checklist for agent-delivered changes

- Structure and naming follow existing repo patterns.
- Formatting/import/class sorting remain automated and clean.
- Tests are added/updated for behavior changes.
- `pnpm lint`, `pnpm typecheck`, and relevant test commands pass.
- Docs are updated when workflow/behavior changes.
- For UI changes, the PR's "Visual changes" section has screenshots: capture
  them with the Playwright MCP browser tools against `pnpm dev` or Storybook,
  then attach them with `gh pr create --attach '<file>#<alt text>'` (also
  `gh pr edit` and `gh pr comment`).

When uncertain, mimic nearby patterns in `src/routes` and
`src/lib/ui`.
