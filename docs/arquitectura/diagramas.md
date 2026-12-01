# Diagramas de arquitectura

Vista gráfica de Resttek. Los diagramas usan [Mermaid](https://mermaid.js.org/), que se renderiza en GitHub y en la vista previa de Markdown de VS Code (con la extensión *Markdown Preview Mermaid Support*). El detalle está en [arquitectura-general.md](arquitectura-general.md), [arquitectura-api.md](arquitectura-api.md) y [arquitectura-frontend.md](arquitectura-frontend.md).

---

## 1. Visión general del monorepo

```mermaid
graph TB
    subgraph FE["Frontends · Angular 21 (zoneless, signals)"]
        WA["web-admin<br/>:4200"]
        WE["web-empleados<br/>:4201"]
        WC["web-clientes<br/>:4202"]
        WS["web-shared<br/>(librería, consumida desde src/)"]
    end

    subgraph BE["Backend"]
        API["api<br/>Express 5 + TypeScript (ESM)<br/>:3000"]
        DB[("SQLite<br/>packages/api/resttek.db")]
    end

    WA --> WS
    WE --> WS
    WC --> WS

    WA -- "proxy /api" --> API
    WE -- "proxy /api" --> API
    WC -- "proxy /api" --> API

    API --> DB
```

---

## 2. API: los dos estilos arquitectónicos

```mermaid
graph LR
    subgraph HEX["Hexagonal + DDD · src/contexts/employee"]
        direction TB
        H_INF["infrastructure/http<br/>AuthController · EmployeeController<br/>*.routes.ts · dependencies.ts"]
        H_APP["application<br/>LoginUseCase · CreateEmployeeUseCase<br/>RegisterClientUseCase"]
        H_DOM["domain<br/>Employee (entidad)<br/>Role · Email (value objects)<br/>IEmployeeRepository · IAuthService"]
        H_ADP["infrastructure<br/>SqliteEmployeeRepository<br/>BcryptAuthService"]
        H_INF --> H_APP --> H_DOM
        H_ADP -. implementa .-> H_DOM
    end

    subgraph LAY["Por capas · restaurant, dish, ingredient, order"]
        direction TB
        L_RT["routes/<br/>(composición de dependencias)"]
        L_CT["controllers/"]
        L_SV["services/<br/>(lógica y validación)"]
        L_RP["repositories/<br/>interfaz + Sqlite*Repository"]
        L_MD["models/<br/>interfaces planas + normalizeX()"]
        L_RT --> L_CT --> L_SV --> L_RP
        L_SV --> L_MD
        L_RP --> L_MD
    end

    SHARED["contexts/shared<br/>authenticate · authorize · errorHandler · Email"]
    DBC[("config/database.ts<br/>dbConfig")]

    H_INF --> SHARED
    L_RT --> SHARED
    H_ADP --> DBC
    L_RP --> DBC
```

---

## 3. Ciclo de una petición en la API

```mermaid
sequenceDiagram
    participant F as Frontend
    participant R as Router (/api/v1)
    participant M as authenticate / authorize
    participant C as Controller
    participant S as Service / UseCase
    participant Rp as Repository
    participant D as SQLite
    participant E as errorHandler

    F->>R: HTTP + Authorization: Bearer <JWT>
    R->>M: middlewares
    alt token inválido / rol no permitido
        M-->>F: 401 / 403
    else ok
        M->>C: req.user
        C->>S: DTO
        S->>Rp: findX / save
        Rp->>D: SQL
        D-->>Rp: filas
        Rp-->>S: objeto / entidad
        S-->>C: resultado
        C-->>F: JSON
    end
    S--)E: AppError → next(error)
    E-->>F: 404 · 401 · 400 · 500 (según nombre de la clase)
```

---

## 4. Autenticación (JWT)

```mermaid
sequenceDiagram
    participant U as Usuario
    participant L as LoginComponent (web-shared)
    participant AS as AuthService / AuthStore
    participant I as authInterceptor
    participant A as API

    U->>L: email + contraseña
    L->>AS: login()
    AS->>A: POST /api/v1/auth/login
    A-->>AS: { token, employee }
    AS->>AS: localStorage + signals
    Note over I: Cada petición posterior
    I->>A: Authorization: Bearer <token>
    A-->>I: 401 si expira
    I->>AS: errorInterceptor → logout y /login
```

---

## 5. Frontends: gestión de estado

```mermaid
graph TB
    subgraph AE["web-admin / web-empleados"]
        P1["pages/*.component"] --> ST["store/*.store<br/>signals: datos · loading · error"]
        ST -- "firstValueFrom" --> SV1["services/*.service<br/>(HttpClient → Observable)"]
        ST -. "OrderStore: polling 30 s" .-> SV1
    end

    subgraph CL["web-clientes"]
        P2["features/*.component"] -- ".subscribe()" --> SV2["core/services/*.service"]
        P2 --> CS["core/store/cart.store<br/>(local, sin HTTP)"]
        P2 -. "polling 10 s / 5 s<br/>(mis pedidos / detalle)" .-> SV2
    end

    subgraph SH["@resttek/web-shared"]
        AUTH["AuthStore · AuthService · authGuard"]
        HTTP["authInterceptor · errorInterceptor"]
        TOK["API_URL token"]
    end

    SV1 --> HTTP
    SV2 --> HTTP
    HTTP --> AUTH
```

---

## 6. Ciclo de vida de un pedido

Al crear un pedido, cada ítem con `quantity: n` se guarda como n filas de `order_items` con `quantity: 1`, y cada unidad avanza por separado.

```mermaid
stateDiagram-v2
    [*] --> pendiente: cliente crea pedido (web-clientes)
    pendiente --> preparando: cocinero (Cocina)
    preparando --> listo: cocinero (Cocina)
    listo --> entregado: camarero (Salón / Barra)
    entregado --> [*]
```

---

## 7. Roles y aplicaciones

```mermaid
graph LR
    ADM([admin]) --> WA[web-admin]
    MGR([manager]) --> WA
    MGR --> WE[web-empleados]
    COC([cocinero]) --> WE_C["web-empleados · Cocina"]
    CAM([camarero]) --> WE_B["web-empleados · Barra / Salón"]
    CLI([cliente]) --> WC[web-clientes]
```
