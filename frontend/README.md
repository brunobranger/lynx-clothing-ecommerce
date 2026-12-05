# Etiqueta — Front

Tienda de ropa en **React 19 + TypeScript + Vite + Tailwind 4**, conectada al backend Spring Boot (puerto 8080).

## Arranque

```bash
npm install
cp .env.example .env     # VITE_API_URL=http://localhost:8080
npm run dev              # http://localhost:5173
npm run build            # typecheck + build de producción
```

El back ya habilita CORS; además `vite.config.ts` trae un proxy opcional (`/api`, `/images`). Para usarlo, dejá `VITE_API_URL` vacío.

## Rutas

| Ruta | Página |
|---|---|
| `/` | Home (hero, categorías, más buscados, promos) |
| `/catalogo` | Catálogo con filtros (`categoryId`, `audience`, `minPrice`, `maxPrice`, `sort`, `q`, `page`) en la URL |
| `/producto/:id` | Detalle de producto |
| `/carrito` | Carrito |
| `/ingresar` | Login / registro (`?next=` para volver) |
| `/checkout` | Dirección + pago simulado (requiere sesión) |
| `/pedido/:publicId` | Detalle / confirmación del pedido (reintento de pago si quedó pendiente) |
| `/mis-pedidos` | Historial paginado |

## Cómo se conecta con el back

- **Auth**: JWT en `localStorage`, enviado como `Authorization: Bearer`. Un `401` con token guardado lo descarta y vuelve a modo invitado.
- **Carrito**: vive en el back. Invitado → `POST /api/carts` + `X-Cart-Token` (guardado en `localStorage`). Autenticado → sin header. Al hacer login/registro se envía el `X-Cart-Token` para el merge y luego se descarta.
- **Checkout**: exige sesión (el pago requiere JWT). Flujo: `POST /api/orders` → `POST /orders/{id}/payments` (`CARD`) → `PATCH /payments/{id}/capture`. Si el pago falla, el pedido ya existe y se puede reintentar desde `/pedido/:id`.
- **Errores**: `ProblemDetail` normalizado en `ApiError` (`status`, `message`, `fieldErrors`). Los `400` marcan campos; los `409` (stock) llevan al carrito.
- **Imágenes**: las URLs relativas se prefijan con `VITE_API_URL`.
- **Moneda**: ARS con `Intl.NumberFormat('es-AR')`.

## Estructura

```
src/
  lib/        api.ts (cliente), types.ts (contrato), format.ts, storage.ts
  context/    AuthContext, CartContext, ToastContext
  components/ Layout, ProductCard, ui, Icons
  pages/      Home, Catalog, ProductDetail, CartPage, AuthPage, Checkout, OrderPage, MyOrders
```

## Pendientes / decisiones abiertas

- No hay talles ni colores (el back no los modela).
- El pago es simulado: no se piden datos de tarjeta. Cuando haya pasarela, solo cambia el paso de pago en `Checkout.tsx` / `OrderPage.tsx`.
- No hay panel de administración.
