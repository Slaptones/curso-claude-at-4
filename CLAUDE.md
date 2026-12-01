# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Proyecto

Resttek: plataforma de gestión de restaurantes. Monorepo con **npm workspaces** (`packages/*`): una API Node.js (`api`) y tres apps Angular 21 (`web-admin`, `web-empleados`, `web-clientes`) que comparten la librería `web-shared`. Documentación detallada en [docs/](docs/) (arquitectura y dominio) — consúltala antes de cambios estructurales.

## Comandos

Desde la raíz (Node 22+, npm 10+):

```bash
npm install              # instala y enlaza todos los workspaces
npm run seed             # pobla SQLite (idempotente, INSERT OR IGNORE)
npm run dev:api          # API en :3000 (tsx watch)
npm run dev:admin        # web-admin en :4200
npm run dev:empleados    # web-empleados en :4201
npm run dev:clientes     # web-clientes en :4202
npm test                 # tests de la API (vitest run)
```

Tests concretos (desde `packages/api`):

```bash
npx vitest run src/services/order.service.test.ts   # un fichero
npx vitest run -t "nombre del test"                 # por nombre
npm run test:watch
```

Build de un frontend: `npm run build -w @resttek/web-admin`. No hay linter configurado ni tests en los frontends.

Credenciales tras el seed: la contraseña de cada usuario es su email (p. ej. `admin@resttek.com`, `gerente1@resttek.com`, `cocinero1@resttek.com`, `camarero1@resttek.com`, `cliente1@resttek.com`). Lista completa en el [README.md](README.md).

## Arquitectura de la API (`packages/api`)

Express 5 + TypeScript, ESM (`"type": "module"`, `module: nodenext`): **los imports llevan extensión `.js`** y usan path aliases (`@config/*`, `@errors/*`, `@shared/*`, `@employee/*`, `@models/*`, `@repositories/*`, `@services/*`, `@controllers/*`, `@routes/*`), resueltos por `tsx` en runtime y `vite-tsconfig-paths` en tests.

Conviven **dos estilos** — identifica cuál aplica antes de tocar código:

- **Hexagonal + DDD, solo en `src/contexts/employee/`** (empleados, auth, roles): `domain/` → `application/` → `infrastructure/`. `Employee` es la única entidad (constructor privado + `create()` con validaciones, getters). Value objects: `Email` (en `contexts/shared/`) y `Role`. Casos de uso con un único `execute()`. Interfaces con prefijo `I`. El cableado de dependencias está en `infrastructure/http/dependencies.ts`.
- **Por capas para `restaurant`, `dish`, `ingredient`, `order`**: carpetas transversales `models/` (interfaces planas + funciones `normalizeX()`), `repositories/` (interfaz sin prefijo + `Sqlite*Repository` en el mismo fichero), `services/` (lógica y validación), `controllers/`, `routes/`. La composición de dependencias se hace en el propio fichero de rutas. Los routers montados bajo `/restaurants/:restaurantId/...` necesitan `Router({ mergeParams: true })`.

Detalles transversales:

- Rutas bajo `/api/v1` (salvo `/health`). Auth JWT: `authenticate` y `authorize(roles)` en `contexts/shared/infrastructure/http/middlewares.ts`; responden 401/403 directamente.
- Errores: `AppError` → errores en `errors/DomainErrors.ts`. El `errorHandler` mapea el código HTTP por **nombre de clase** (lista explícita de 404, `InvalidCredentialsError` → 401, resto de `AppError` → 400). Un nuevo error "not found" debe añadirse a esa lista. Los controladores son `async` **sin try/catch**: Express 5 reenvía al `errorHandler` cualquier promesa rechazada o error lanzado. Express 5 deja `req.body` en `undefined` si no hay cuerpo parseado, así que los controladores leen `req.body ?? {}`.
- BD: `config/database.ts` exporta la instancia `dbConfig` (wrapper con promesas sobre `sqlite3`). Las tablas se crean en `runInitialMigrations()` al arrancar. Fichero `packages/api/resttek.db`; con `NODE_ENV=test` usa `:memory:`.
- Pedidos: al crear, cada ítem con `quantity: n` se expande a n filas con `quantity: 1` para seguir el estado de cada unidad (pendiente → preparando → listo → entregado).
- Tests unitarios junto al código; dobles en `contexts/employee/application/mocks/` y `repositories/mocks/`. No hay tests HTTP (supertest instalado pero sin usar).

## Arquitectura de los frontends

Angular 21: standalone components, signals, **zoneless** (sin `zone.js`), guards/interceptors funcionales, iconos con `lucide-angular`. Cada app hace proxy de `/api` → `localhost:3000` (`proxy.conf.json`).

- **`web-admin` / `web-empleados`**: features autocontenidas (`features/<feature>/{models,pages,services,store}`). Patrón **Store**: servicio `providedIn: 'root'` con signals privadas expuestas `asReadonly()`, trío `loading`/`error`/datos, convierte el `Observable` del service con `firstValueFrom`; los componentes solo hablan con el store. `OrderStore` de empleados hace polling cada 30 s (no hay websockets).
- **`web-clientes`**: modelos/servicios centralizados en `core/`; los componentes llaman a los services con `.subscribe()` directamente. Único store: `CartStore` (local). Componente raíz `App` (no `AppComponent`).
- **`@resttek/web-shared`**: auth (`AuthStore`, `AuthService`, `authGuard`), interceptors (token Bearer, 401 → login), componentes login/register, token `API_URL`, estilos base. Se consume desde el fuente (`main: src/index.ts`, sin build): **reinicia el dev server del frontend tras cambiarlo**. Exportar todo nuevo desde `src/index.ts`.

## Scripts

[scripts/seed-issues.sh](scripts/seed-issues.sh) crea issues de GitHub desde `scripts/issues.json` (requiere `gh` y `jq`; `--dry-run` para simular). Ver [scripts/README.md](scripts/README.md).
