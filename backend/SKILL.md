---
name: new-express-project
description: Scaffold a brand-new backend project from scratch using the Express + TypeScript + Sequelize (Postgres) boilerplate architecture (app/server split, components pattern with model/schema/types/v1, middlewares, i18n, winston logger, swagger, sequelize migrations). Use when the user asks to create a new project/service/API with this boilerplate, not when adding a component to an existing project (use new-component for that instead).
---

# New Express + TypeScript + Sequelize Project Generator

Generates a **fresh project skeleton** (empty of business/domain logic) that follows
the architecture of the reference boilerplate — layered as
`server.ts -> app.ts -> middlewares -> routes -> components`, with each feature living
in `src/components/<Name>/` split into `model/`, `schema/`, `types/`, `v1/`.

This skill produces only the **generic scaffolding**: no domain concepts (no "State",
"Faq", "Account", etc.) — those belong to the reference project this pattern came from
and must NOT be copied into a new project. Once scaffolding is done, use a
component-generator skill (or ask directly) to add real components on top of it.

## Before generating, ask the user (if not already given)

1. **Project name** (kebab-case, e.g. `inventory-service`) and one-line description.
2. **API base path prefix** (e.g. `/inventory` — used as `<PREFIX>/<version>/...`,
   mirrors `NIVARAN_URL` in the reference) and API version segment (default `api/v1`).
3. **DB dialect** — `postgres` (reference default) or `mysql`/`mariadb`.
4. **Auth approach** — does it need the Keycloak/Identity-service pattern from the
   reference (`middlewares/authorization.ts` + `services/keycloak.ts`), or a simpler
   JWT check, or none for now? Default to a stubbed `Authorization` middleware with a
   TODO if unspecified — don't invent a fake external identity provider.
5. **Target directory** to create the project in.

Don't guess silently on (2)-(4); ask via a short question. (1) and (5) can default to
sensible values if the user already named them in their request.

## Project structure to scaffold

```
<project-name>/
  src/
    app.ts                      # express app wiring: middlewares -> routes -> swagger -> health -> 404
    server.ts                   # http listen + DB connect + graceful shutdown
    environment.d.ts            # CustomRequest / CustomResponse / Order / Pager namespace
    custom/request/custom.d.ts  # ICustomRequestObject (request_uuid, roles, user_id, ...)
    middlewares/
      index.ts                  # binds json/urlencoded/fileUpload/i18n/uuid + maintenance check
      authorization.ts          # route-protection middleware (stub or Keycloak-based per answer above)
      i18n/index.ts             # i18n.configure(...) pointing at /locales
      uuid/index.ts             # injects req.custom.request_uuid
    routes/
      index.ts                  # empty router-mount point: `export default (app) => { /* mount components here */ }`
    components/                 # EMPTY initially — populated later per feature
    services/
      index.ts                  # re-export point for external service clients
      config.ts                 # env-driven config object
    swagger/
      swagger.ts                # swaggerJson shell: openapi/info/servers/components/security/paths:{}/tags:[]
      swagger-css.ts             # customCss string for swagger-ui-express
    utils/
      constants/
        constants.ts             # REGEXP, RECORDS_PER_PAGE, DEFAULT_PAGE, API_PREFIX/VERSION consts
        index.ts
      dbConfig/
        db.config.ts             # new Sequelize(...) using DB_* env vars, dialect from answer above
        index.ts
      errors/
        internalServerError.ts   # ErrorHandling.serverError(...) -> logger + createResponse 500
        index.ts
      helper/
        helper.ts                # createResponse, createValidationResponse, getDefaultSortOrder
        index.ts
      logger/
        logger.ts                # winston logger (console + daily file transport)
        index.ts
      validator/
        customValidations.ts     # isEmpty/isNumber/isBoolean/isString/isArray/... + shared `list` validator
        index.ts
    db/
      migrations/                # empty, ready for sequelize-cli
      seeders/                   # empty, optional
  locales/
    en.json                      # SERVER_ERROR_MESSAGE, VALIDATIONS.* base keys
  .sequelizerc                   # points sequelize-cli at src/db (via build/db after compile)
  .env.example                   # PORT, DB_HOST, DB_NAME, DB_USER, DB_PASSWORD, DB_PORT, API_BASE_URL, LOG_LEVEL
  .gitignore
  .eslintrc.json
  .prettierrc
  .commitlintrc.js
  package.json
  tsconfig.json
  README.md                       # only if the user asks for one
```

## Step-by-step

1. **Create the target directory** and confirm it's empty (or ask before writing into
   a non-empty one).

2. **`package.json`** — base it on the reference's dependency set, but trim to what's
   actually needed for the chosen auth/DB answers (e.g. drop `mariadb`/`pg` — keep only
   the chosen dialect driver; drop Keycloak-related axios calls if auth = none/stub).
   Keep the scripts pattern: `format:check/write`, `lint:check/fix`, `dev:tsc`,
   `dev:node` (`nodemon --env-file .env build/server.js`), `dev` (concurrently), `build`,
   `start`, `db:migration(:undo|:generate)`. Set `name`, `description`, `main:
   build/server.js` from the project name/description.

3. **`tsconfig.json`** — copy verbatim from the reference (`target: es6`, `module:
   commonjs`, `outDir: ./build`, `rootDir: ./src`, `strict: true`, `esModuleInterop:
   true`, `sourceMap: true`, `skipLibCheck: true`).

4. **`.sequelizerc`** — copy the reference pattern: loads `.env`, builds a postgres (or
   chosen dialect) connection string from `DB_*` env vars, `migrations-path:
   build/db/migrations`.

5. **`src/environment.d.ts`** and **`src/custom/request/custom.d.ts`** — copy verbatim
   (these are generic, not domain-specific): `CustomRequest`, `CustomResponse`, `Order`,
   `Pager` namespace; `ICustomRequestObject` with `request_uuid`, `roles?`, `user_id?`
   (add `keycloak_uuid?` only if the chosen auth uses Keycloak).

6. **`src/utils/logger/logger.ts`** — copy verbatim (winston class with
   `error/warn/info/verbose/debug/silly`, console + rotating file transport under
   `logs/`).

7. **`src/utils/helper/helper.ts`** — copy verbatim: `createResponse`,
   `createValidationResponse`, `getDefaultSortOrder`.

8. **`src/utils/errors/internalServerError.ts`** — copy verbatim pattern:
   `ErrorHandling.serverError(req, res, fileName, method, uuid, msg, data)` logs via
   `logger.error` then responds 500 via `createResponse`.

9. **`src/utils/validator/customValidations.ts`** — copy verbatim: `isEmpty`,
   `customRegex`, `isEmail`, `isArray`, `isValidDate`, `isString`, `isNumber`,
   `isBoolean`, and the shared `list` validator (page/records_per_page/sort_order/
   sort_by/show_all/search JSON validation) — this is the reusable list-endpoint
   validator every future component's route will import.

10. **`src/utils/constants/constants.ts`** — keep only the generic, reusable parts:
    `REGEXP` (date/email/url/uuid/etc.), `RECORDS_PER_PAGE`, `DEFAULT_PAGE`,
    `ACTIVE_STATUS`. Replace `NIVARAN_URL`/`CURRENT_API_VERSION` with the project's
    own prefix/version from the answers gathered above. Do NOT copy domain constants
    like `PURCHASE_TYPE`, `FEE_TYPES`, `RATE_TYPES`, etc. — those are specific to the
    reference project's business domain.

11. **`src/utils/dbConfig/db.config.ts`** — copy the `new Sequelize(...)` pattern,
    parameterized by the chosen dialect, with the same `pool`, `define: { underscored:
    true }`, and conditional query-time logging block.

12. **`src/middlewares/i18n/index.ts`**, **`src/middlewares/uuid/index.ts`** — copy
    verbatim (i18n.configure pointing at `../../../locales/`; uuid middleware setting
    `req.custom.request_uuid`).

13. **`src/middlewares/authorization.ts`** — generate per the auth answer:
    - *Keycloak/Identity pattern*: copy the reference's two-method shape
      (`isAuthorized`, `isProtectedRouteAuthorized`) but wire it to a `services/`
      client the user names, not the reference's specific Keycloak.
    - *Stub*: a minimal `isProtectedRouteAuthorized` that currently just calls `next()`
      with a `// TODO: implement real auth` comment, same method signature so
      component routes can adopt it unchanged later.

14. **`src/middlewares/index.ts`** — copy verbatim wiring (`express.json()`,
    `urlencoded`, `i18n.init`, `fileUpload()`, maintenance-check via
    `APP_UNDER_MAINTAINANCE` env var, `uuid(app)`).

15. **`src/routes/index.ts`** — empty mount point only:
    ```ts
    import { Application } from 'express'
    // import <X>Routes from '../components/<X>/v1'
    import { CURRENT_API_VERSION, API_PREFIX } from '../utils/constants'

    export default (app: Application) => {
      // app.use(API_PREFIX + '/' + CURRENT_API_VERSION + '/<resource>', <X>Routes)
    }
    ```

16. **`src/swagger/swagger.ts`** — empty shell (`paths: {}`, `tags: []`) with the same
    `openapi`/`info`/`servers`/`components.securitySchemes.bearerAuth`/`security`
    structure as the reference, project name/description substituted in `info.title`.
    **`src/swagger/swagger-css.ts`** — copy the `customCss` export as-is (cosmetic,
    no domain content).

17. **`src/app.ts`** — copy the reference wiring, with the project's own swagger docs
    path (`<API_PREFIX>/<version>/docs`), health check (`GET /health`), disable
    `x-powered-by`, JSON-syntax-error handler, and catch-all 400 for unmatched routes.

18. **`src/server.ts`** — copy verbatim pattern: `sequelize.authenticate()`, `app.listen`,
    logs DB connection + docs URL, graceful shutdown on
    `exit/SIGINT/SIGUSR1/SIGUSR2/uncaughtException/SIGTERM`, unhandled rejection logger.

19. **`locales/en.json`** — minimal base: `SERVER_ERROR_MESSAGE`, `SERVICE_UNAVAILABLE`,
    and the `VALIDATIONS` keys the shared `list` validator needs (`search.valid`,
    `page.valid`, `records_per_page.valid`, `sort_order.valid`, `sort_by.valid`,
    `show_all.valid`). Don't invent domain validation messages yet.

20. **`.env.example`** — `PORT`, `DB_HOST`, `DB_NAME`, `DB_USER`, `DB_PASSWORD`,
    `DB_PORT`, `API_BASE_URL`, `LOG_LEVEL`, `APP_UNDER_MAINTAINANCE`, plus any auth-
    related vars only if Keycloak/Identity pattern was chosen.

21. **Lint/format/commit tooling** — `.eslintrc.json`, `.prettierrc`,
    `.commitlintrc.js`, `.gitignore`, and `.husky/` pre-commit hook running
    `lint-staged`, matching the reference's config (adapt names only).

22. **Install dependencies** (`npm install`) and do a `tsc --noEmit` sanity check once
    files are in place, if the user wants it verified.

## What NOT to bring over from the reference project

- Any `components/*` (State, Faq, Account, Occupation, BorrowingPower, Scheme, Enum,
  Mailchimp, VerificationToken, Checklist, TaxBracket, StampDuty, LmiCalculation,
  Assumptions, EmploymentType, PostCode, User) — these are domain-specific.
- Domain constants (`PURCHASE_TYPE`, `PROPERTY_TYPE`, `FEE_TYPES`, `RATE_TYPES`,
  `SECTION`, `RESIDENCY_STATUS`, etc.) and their locale messages.
- `NIVARAN_URL`, `"home-planner"` naming, `home_planner` i18n cookie name — replace
  with the new project's own naming.
- The specific Keycloak/`services/identity.ts` implementation unless the user
  explicitly wants that exact identity provider.
- Any migrations/seeders (`src/db/migrations/*`) — those encode the reference's tables.

## Once scaffolding exists

To add real features, use the **new-component** pattern (model/schema/types/v1 per
component, list endpoints as `POST /list`, controller -> model -> schema layering,
`createResponse`/`ErrorHandling.serverError` everywhere) — but do this as a follow-up
step against the newly created project, not by copying reference components in.
