# Lynx Clothing Ecommerce

Monorepo de una tienda de ropa compuesto por una **API REST en Spring Boot** (`backend/`) y una **tienda web en React** (`frontend/`).

El backend concentra la lógica de negocio: autenticación JWT, catálogo, carrito de invitados y usuarios, órdenes con snapshot de precios, pagos, envíos, control de stock y emails transaccionales. El frontend consume esa API para ofrecer la experiencia de compra completa.

## Arquitectura y stack

| Capa | Tecnologías |
|---|---|
| **Backend** | Java 25, Spring Boot 4.1.2, Spring Web, Spring Data JPA/Hibernate, Spring Security + OAuth2 Resource Server (JWT HS256), Bean Validation, Flyway, MySQL 8.4, H2 (tests), springdoc-openapi/Swagger UI, Actuator, Maven Wrapper, Docker/Compose, GitHub Actions |
| **Frontend** | React 19, TypeScript, Vite, Tailwind CSS 4, React Query, React Router, oxlint |

```
lynx-clothing-ecommerce/
├── backend/    API REST Spring Boot + MySQL (Docker, migraciones, tests)
└── frontend/   Tienda web React + TypeScript + Vite
```

## Backend

API REST en `http://localhost:8080` con documentación interactiva en Swagger UI.

### Funcionalidades principales

- **Autenticación y roles**: registro/login con JWT, roles `CUSTOMER` (por defecto) y `ADMIN`. Bootstrap idempotente del primer administrador mediante variables de entorno.
- **Catálogo**: productos paginados con filtros por precio, categoría, audiencia (`MUJER`/`HOMBRE`/`UNISEX`), ordenamiento y búsqueda por nombre. Categorías públicas y CRUD de productos restringido a `ADMIN`.
- **Carrito**: carrito de invitado identificado con `X-Cart-Token` y carrito de usuario autenticado. Al iniciar sesión o registrarse, el carrito invitado se fusiona con el del usuario respetando el stock.
- **Órdenes**: checkout de invitado o autenticado que transforma el carrito en una orden con snapshot de nombre y precio de cada ítem. Estados `PENDING → CONFIRMED → SHIPPED → DELIVERED` y cancelación con reposición de stock.
- **Pagos**: agregado separado de la orden, con estados `PENDING`, `AUTHORIZED`, `CAPTURED`, `FAILED` y `REFUNDED`. Un solo pago `CAPTURED` por orden; la captura es simulada.
- **Envíos**: agregado separado con estados `PENDING → SHIPPED → DELIVERED` y `CANCELLED`. Al despachar o entregar se actualiza el estado de la orden.
- **Emails transaccionales**: confirmación de compra con Resend, enviada después del commit de la orden y deshabilitada por defecto.
- **Robustez**: control de concurrencia de stock con updates atómicos, errores estandarizados con `ProblemDetail` y migraciones versionadas con Flyway (`V1`–`V5`, incluye catálogo demo de 16 productos).
- **Calidad**: 124 tests con H2 en memoria, CI en GitHub Actions (build + tests + imagen Docker).

### Endpoints principales

| Método | Ruta | Descripción |
|---|---|---|
| `POST` | `/api/auth/register` | Registro de usuario |
| `POST` | `/api/auth/login` | Login (acepta `X-Cart-Token` para merge) |
| `GET` | `/api/auth/me` | Usuario autenticado |
| `GET` | `/api/products` | Listar/filtrar productos (paginado) |
| `GET` | `/api/products/search?name=` | Buscar productos por nombre |
| `GET` | `/api/products/{id}` | Detalle de producto |
| `POST/PUT/DELETE` | `/api/products/**` | Gestión de productos (`ADMIN`) |
| `GET` | `/api/categories` | Listar categorías |
| `POST` | `/api/carts` | Crear o recuperar carrito activo |
| `GET` | `/api/carts/current` | Carrito actual |
| `POST/PATCH/DELETE` | `/api/carts/current/items/**` | Gestionar ítems del carrito |
| `POST` | `/api/orders` | Checkout |
| `GET` | `/api/orders/{publicId}` | Detalle de orden |
| `GET` | `/api/orders` | Órdenes del usuario (`ADMIN` puede filtrar por email) |
| `PATCH` | `/api/orders/{publicId}/confirm` | Confirmar orden |
| `PATCH` | `/api/orders/{publicId}/cancel` | Cancelar orden y reponer stock |
| `POST/GET` | `/api/orders/{orderPublicId}/payments` | Crear/listar pagos |
| `PATCH` | `/api/payments/{publicId}/capture` | Capturar pago |
| `PATCH` | `/api/payments/{publicId}/refund` | Reembolsar pago |
| `PATCH` | `/api/payments/{publicId}/fail` | Marcar pago fallido |
| `POST/GET` | `/api/orders/{orderPublicId}/shipments` | Crear/obtener envío |
| `PATCH` | `/api/shipments/{publicId}/ship` | Despachar envío |
| `PATCH` | `/api/shipments/{publicId}/deliver` | Entregar envío |
| `PATCH` | `/api/shipments/{publicId}/cancel` | Cancelar envío pendiente |

El detalle completo de request/response, reglas de negocio y contrato para el front está en [`backend/README.md`](backend/README.md).

### Cómo levantar el backend

**Con Docker (recomendado):**

```bash
cd backend
cp .env.example .env    # opcional: configurar admin, JWT, Resend
docker compose up --build -d
curl http://localhost:8080/actuator/health
```

**Localmente:**

```bash
cd backend
docker compose up -d mysql
./mvnw spring-boot:run
```

Servicios útiles:

- API: `http://localhost:8080`
- Swagger UI: `http://localhost:8080/swagger-ui.html`
- OpenAPI JSON: `http://localhost:8080/v3/api-docs`
- Health: `http://localhost:8080/actuator/health`

Requiere **JDK 25** (el proyecto compila con `java.version=25`). Tests:

```bash
cd backend
./mvnw clean test
```

Variables de entorno más relevantes: `DB_URL`, `DB_USERNAME`, `DB_PASSWORD`, `JWT_SECRET` (mínimo 32 bytes en producción), `APP_ADMIN_EMAIL`/`APP_ADMIN_PASSWORD`, `APP_MAIL_ENABLED`/`RESEND_API_KEY` y `APP_STORE_URL`. Ver la tabla completa en [`backend/README.md`](backend/README.md#configuración).

## La web

Tienda de ropa en React 19 + TypeScript + Vite + Tailwind 4, conectada al backend por `VITE_API_URL` (por defecto `http://localhost:8080`).

### Páginas

| Ruta | Página |
|---|---|
| `/` | Home (hero, categorías, más buscados, promos) |
| `/catalogo` | Catálogo con filtros y paginación sincronizados con la URL |
| `/producto/:id` | Detalle de producto |
| `/carrito` | Carrito |
| `/ingresar` | Login y registro |
| `/checkout` | Dirección + pago simulado (requiere sesión) |
| `/pedido/:publicId` | Detalle/confirmación del pedido y reintento de pago |
| `/mis-pedidos` | Historial paginado de pedidos |

### Integración con la API

- **Sesión**: JWT guardado en `localStorage` y enviado como `Authorization: Bearer`. Un `401` descarta el token y vuelve a modo invitado.
- **Carrito**: persistido en el backend. Invitado usa `POST /api/carts` + `X-Cart-Token`; autenticado usa el carrito de su cuenta. Al hacer login/registro se envía el token del carrito invitado para el merge.
- **Checkout**: `POST /api/orders` → crear pago `CARD` → capturar pago. Si el pago falla, el pedido queda pendiente y se puede reintentar desde `/pedido/:id`.
- **Errores**: `ProblemDetail` normalizado en `ApiError` (`status`, `message`, `fieldErrors`); los conflictos de stock (`409`) redirigen al carrito.
- **Formato**: imágenes relativas prefijadas con `VITE_API_URL` y precios en ARS con `Intl.NumberFormat('es-AR')`.

### Cómo levantar la web

```bash
cd frontend
npm install
cp .env.example .env    # VITE_API_URL=http://localhost:8080
npm run dev             # http://localhost:5173
```

Build de producción y lint:

```bash
npm run build
npm run lint
```

Más detalle en [`frontend/README.md`](frontend/README.md).

## Alcance actual

- El pago es simulado: no se solicitan datos de tarjeta; el flujo está preparado para reemplazarlo por una pasarela real.
- Los productos no modelan talles ni colores.
- No hay panel de administración; la gestión de productos se hace por la API con rol `ADMIN`.
