# Auditoría del proyecto — TATAKOA (tatakoa.co)

Fecha: 5 de noviembre de 2026 · Rama: `rebrand-tatakoa` (commit `6241017`) · Next.js 16.4.2, Tailwind v4, Supabase, Stripe.

Auditoría **de solo lectura**: no se cambió código. Las líneas citadas corresponden al commit indicado.

## Cómo leer este documento

| Severidad | Significado |
|---|---|
| **Crítico** | Puede permitir acceso a datos ajenos o descargas sin pagar. Revisar ya. |
| **Alto** | Pérdida de ventas, compras que no se entregan, o costo/rendimiento con impacto directo. |
| **Medio** | Bug visible o costo innecesario en condiciones concretas. |
| **Bajo** | Mejora, deuda técnica o caso borde. |

Lo marcado **“(verificar)”** depende de la configuración de Supabase, que **no está en el repositorio**: solo existe `supabase/migrations/20261021_mejoras.sql`, que crea `subscribers` y *consulta* las políticas, pero no las define. Esos puntos no se pueden confirmar ni descartar leyendo el código.

---

## Resumen

| # | Severidad | Tema | Hallazgo |
|---|---|---|---|
| 1 | Crítico (verificar) | RLS | Si `orders` permite INSERT/UPDATE a `authenticated`, cualquiera puede crearse una orden “completed” y descargar gratis |
| 2 | Crítico (verificar) | RLS | `contact_submissions` y `orders` sin RLS = nombres, emails y mensajes legibles con la anon key pública |
| 3 | Alto (verificar) | RLS | `products` expone `file_path` (y productos inactivos) a la anon key |
| 4 | Alto | Stripe | Compras con cupón del 100 % nunca se marcan como completadas |
| 5 | Alto (verificar) | Stripe/RLS | Al desactivar un producto, quienes lo compraron pierden la descarga y desaparece de “Mis compras” |
| 6 | Alto | Rendimiento | Todas las páginas públicas son dinámicas: cada visita consulta Supabase, sin caché |
| 7 | Medio | Consultas | `select("*")` en listados trae `content` completo; `/blog` sin límite |
| 8 | Medio | Consultas | Consultas en serie y duplicadas (inicio, sitemap, producto, post) |
| 9 | Medio | Consultas | `/planes/[city]` descarga **todos** los planes y filtra en JavaScript |
| 10 | Medio | Stripe | Webhook vs `/gracias`: carrera al insertar la orden; sin el índice único se duplican órdenes |
| 11 | Medio | Stripe | `/api/checkout` sin try/catch: un error de Stripe devuelve HTML 500 y el botón dice “Error de conexión” |
| 12 | Medio | Imágenes | Las imágenes dentro del Markdown (posts, planes, productos) salen con `<img>` directo de Supabase |
| 13 | Medio | Imágenes | Imagen OG del sitio = PNG de 2,5 MB sin optimizar |
| 14 | Medio | Imágenes | Fotos de `public/` de 2–3 MB en PNG |
| 15 | Medio | Terceros | AdSense no aparece en Privacidad ni en Cookies; ID duplicado (meta fijo vs variable de entorno) |
| 16 | Medio | Terceros | Auto ads puede seguir activo al navegar del blog a tienda/planes |
| 17 | Medio | Terceros | GA se carga en todas las páginas sin aviso ni mecanismo de rechazo |
| 18 | Medio | Fechas | Fechas de posts y de compras se formatean en UTC (pueden salir con un día de más) |
| 19 | Medio | Ciudades | Las ciudades están repetidas en textos y en el inicio, fuera de `src/lib/cities.ts` |
| 20 | Bajo | Ciudades | Alias faltante `miami-fl` → links a `/planes/miami-fl` dan 404 |
| 21–32 | Bajo | Varios | Ver sección “Bajo” |
| — | OK | Tailwind | **No hay clases inexistentes** (`bg-primary` y similares): 0 de 332 clases inválidas |
| — | OK | `<img>` | El único `<img>` en código es el respaldo intencional de `RemoteImage` |

---

## Crítico

### 1. (verificar) Órdenes falsificables si `orders` acepta escrituras de usuarios
- `src/app/api/download/route.ts:17-31` — la descarga de productos de pago se autoriza consultando `orders` **con el cliente del usuario** (anon key + su sesión): basta con que exista una fila `status = 'completed'` con su `user_id`.
- `src/app/tienda/[slug]/page.tsx:66-74` y `src/app/api/checkout/route.ts:39-50` usan la misma lógica.
- La anon key es pública (`NEXT_PUBLIC_SUPABASE_ANON_KEY`, viaja en el bundle del navegador por `src/lib/supabase/client.ts:4-7`).
- **Escenario:** si `orders` tiene RLS desactivado, o una política INSERT/UPDATE para `authenticated`, un usuario logueado puede hacer `insert into orders (user_id, product_id, status) values (<su id>, <producto>, 'completed')` desde la consola del navegador y luego pedir `/api/download` → link firmado del archivo de pago.
- **Verificar** con la PARTE 6 del SQL (`supabase/migrations/20261021_mejoras.sql:85-93`): `orders` debe tener `rowsecurity = true`, una sola política `SELECT` con `auth.uid() = user_id`, y **ninguna** política INSERT/UPDATE/DELETE. Todas las escrituras legítimas ya van por el service role (`checkout/route.ts:75-82`, `lib/orders/fulfill.ts:20-53`).

### 2. (verificar) Datos personales legibles con la anon key
Tablas que el código usa y cuyo RLS no está en el repo:

| Tabla | Qué contiene | Quién debería leer | Cómo la usa el código |
|---|---|---|---|
| `contact_submissions` | nombre, email, motivo, mensaje | nadie (solo service role) | solo inserta con admin (`api/contact/route.ts:24-30`) |
| `orders` | user_id, product_id, monto, stripe_session_id | dueño (`auth.uid() = user_id`) | lectura con cliente de usuario |
| `subscribers` | emails | nadie | RLS activado sin políticas (`mejoras.sql:20`) ✅ |
| `products` | ver hallazgo 3 | público, solo activos | lectura con anon |
| `plans` / `posts` | contenido, borradores | público, solo publicados | lectura con anon |

- Si `contact_submissions` no tiene RLS, cualquiera puede listar todos los mensajes de contacto con `GET /rest/v1/contact_submissions` y la anon key. **Verificar** que tenga RLS activo y sin políticas.
- Si `posts`/`plans` no filtran `published = true` en RLS, los borradores son legibles: el código filtra con `.eq("published", true)`, pero eso no protege nada frente a quien usa la API directamente.

## Alto

### 3. (verificar) `products.file_path` y productos inactivos expuestos
- `src/types/product.ts:9` — `file_path` es la ruta del archivo de pago en el bucket `products`.
- Las páginas leen `products` con la anon key (`tienda/plantillas/page.tsx:14-19`, `tienda/[slug]/page.tsx:48-53`), así que la política SELECT pública devuelve **todas las columnas**, incluida `file_path`.
- Si el bucket `products` es privado, la ruta sola no basta para descargar (hace falta un link firmado del service role). Si el bucket es **público**, cualquiera descarga los productos de pago sin comprar.
- **Verificar:** (a) bucket `products` privado; (b) política SELECT de `products` limitada a `active = true`. Para ocultar `file_path`, una vista pública sin esa columna, o `revoke select (file_path) on products from anon, authenticated`.

### 4. Compras con cupón del 100 % nunca se entregan
- `src/app/api/checkout/route.ts:66` — `allow_promotion_codes: true`.
- `src/lib/orders/fulfill.ts:9-11` — solo acepta `payment_status === "paid"`.
- Cuando un código de promoción deja el total en 0, Stripe completa el checkout con `payment_status = "no_payment_required"`. Resultado: el webhook (`webhooks/stripe/route.ts:32`) recibe `not_paid` y responde 200 (Stripe no reintenta), y `/gracias` (`gracias/page.tsx:42-49`) muestra “Tu pago está en proceso” para siempre. La orden queda `pending` y el cliente no puede descargar.
- **Arreglo:** aceptar `paid` **y** `no_payment_required` en `fulfill.ts` y en `gracias/page.tsx:42`.

### 5. (verificar) Productos desactivados desaparecen para quien ya los compró
- Si la política de `products` es la esperada (“SELECT público solo de filas activas”, `mejoras.sql:90`):
  - `src/app/api/download/route.ts:33-41` lee el producto con el cliente del usuario → al desactivarlo devuelve 404 “Archivo no disponible” **aunque el usuario tenga la orden completada**.
  - `src/app/cuenta/compras/page.tsx:21` hace el join `products(...)` con el cliente del usuario → el join vuelve `null` y la línea 49 (`if (!product) return null`) **oculta la compra**.
  - `src/app/gracias/page.tsx:55-57` igual: si el producto se desactiva entre el pago y la redirección, no aparece el botón de descarga.
- **Arreglo:** una vez verificada la orden, leer el producto con el cliente admin (como ya hace `api/free-download/route.ts:22-27`).

### 6. Todas las páginas públicas son dinámicas (sin caché)
- `src/lib/supabase/server.ts:4-5` llama a `cookies()`. Toda página que use este cliente se renderiza en cada request y consulta Supabase en cada visita.
- Páginas afectadas (todas públicas, idénticas para cualquier visitante salvo el botón de compra):
  - `src/app/page.tsx:35`, `src/app/planes/page.tsx:15`, `src/app/planes/[city]/page.tsx:34`, `src/app/planes/[city]/[slug]/page.tsx:20`
  - `src/app/blog/page.tsx:17`, `src/app/blog/[slug]/page.tsx:14,39`
  - `src/app/tienda/plantillas/page.tsx:12`, `src/app/tienda/productos/page.tsx:12`, `src/app/tienda/[slug]/page.tsx:20,46`
  - `src/app/sitemap.ts:9` (el sitemap también se regenera en cada request de un bot)
  - `src/components/plans/planes-lead-box.tsx:9` (componente async dentro de las tres páginas de planes)
- Además, `src/proxy.ts:26` llama a `supabase.auth.getUser()` en **todas** las rutas (el matcher de la línea 33 incluye `/api/*` y las páginas). Con sesión iniciada es una llamada de red a Supabase Auth por request, antes de renderizar.
- Solo deben ser dinámicas: `cuenta/compras`, `gracias`, `login`, `auth/callback`, y el bloque “¿ya lo compraste?” de `tienda/[slug]`.
- **Arreglo propuesto:** un cliente de Supabase **sin cookies** (anon key, `@supabase/supabase-js`) para datos públicos, más caché con revalidación. En Next 16 hay dos caminos (ver `node_modules/next/dist/docs/01-app/01-getting-started/08-caching.md` y `02-guides/caching-without-cache-components.md`): `cacheComponents` + `"use cache"`, o el modelo anterior con `export const revalidate` / `unstable_cache`. Ojo con los planes: el filtro `valid_until >= hoy` debe revalidarse al menos a medianoche de Nueva York. En `tienda/[slug]`, mover la comprobación de compra a un componente aparte (o al cliente) para que el resto de la página se pueda cachear.

## Medio

### 7. `select("*")` y consultas sin límite
| Archivo:línea | Tabla | Problema |
|---|---|---|
| `src/app/blog/page.tsx:21` | posts | Trae el `content` completo (Markdown) de **todos** los posts, **sin `.limit()`** ni paginación; la tarjeta solo usa título, extracto, categoría y portada |
| `src/app/page.tsx:39` | posts | Trae `content` de 3 posts para mostrar solo título/categoría/portada |
| `src/app/page.tsx:46` | products | Incluye `long_description`, `preview_images`, `file_path` |
| `src/app/planes/page.tsx:19` | plans | Trae `content` de todos los planes vigentes, sin límite |
| `src/app/planes/[city]/page.tsx:38` | plans | Ídem (y de todas las ciudades, ver hallazgo 9) |
| `src/app/tienda/plantillas/page.tsx:16`, `src/app/tienda/productos/page.tsx:16` | products | Ídem hallazgo de `page.tsx:46` |
| `src/app/tienda/[slug]/page.tsx:50`, `src/app/blog/[slug]/page.tsx:43`, `src/app/planes/[city]/[slug]/page.tsx:23` | — | Aceptable (es la página de detalle), pero trae `file_path`/campos que no se muestran |
| `src/app/api/checkout/route.ts:22` | products | Solo necesita `id, name, slug, price_cents, currency` |

Columnas necesarias en las tarjetas: `PlanCard` (`components/plans/plan-card.tsx`) usa `id, slug, city, title, description, cover_image, featured`; `ProductCard` usa `id, slug, name, description, price_cents, currency, cover_image, file_format`.

### 8. Consultas en serie y duplicadas
- `src/app/page.tsx:37-50` — posts y productos se piden uno después del otro; son independientes → `Promise.all`.
- `src/app/sitemap.ts:12-26` — tres consultas en serie (posts, products, plans) → `Promise.all`.
- `src/app/tienda/[slug]/page.tsx:22-27` y `:48-53` — `generateMetadata` y la página consultan el mismo producto dos veces (no usan `cache()` como sí hace `planes/[city]/[slug]/page.tsx:19`). Después, `getUser()` (`:63`) y `orders` (`:66`) van en serie.
- `src/app/blog/[slug]/page.tsx:16-21` y `:41-46` — el mismo post se consulta dos veces.
- `src/components/plans/planes-lead-box.tsx:10-17` — consulta adicional que arranca después de la consulta de planes de la página (cascada) y repite la de productos.

### 9. `/planes/[city]` descarga todos los planes de todas las ciudades
- `src/app/planes/[city]/page.tsx:36-45` — trae todos los planes publicados y vigentes (`select("*")`) y filtra la ciudad en JavaScript por las variantes de escritura.
- La PARTE 3 de `mejoras.sql` normaliza la columna. Una vez aplicada, filtrar en la base: `.eq("city", slug)` (y quitar el filtro JS).

### 10. Carrera webhook ↔ `/gracias` al crear la orden
- `src/lib/orders/fulfill.ts:22-53` hace “leer, y si no existe, insertar”. El webhook y `/gracias` (`gracias/page.tsx:52`) llegan casi al mismo tiempo cuando falló el INSERT “pending” de `checkout/route.ts:76-87`.
- **Con** el índice único de la PARTE 5 (`mejoras.sql:77-78`): uno de los dos INSERT falla → `db_error` → el webhook responde 500 y Stripe reintenta (se arregla solo, pero deja errores en los logs).
- **Sin** el índice (la migración se corre a mano, “si 5a devolvió 0 filas”): **órdenes duplicadas**.
- **Arreglo:** `upsert(..., { onConflict: "stripe_session_id" })` y confirmar que el índice existe.

### 11. `/api/checkout` sin manejo de errores de Stripe
- `src/app/api/checkout/route.ts:52-73` — si `checkout.sessions.create` lanza error (moneda nula en `product.currency`, llave mal configurada, monto inválido), la ruta responde un 500 en HTML. `components/tienda/buy-button.tsx:45` hace `res.json()`, que falla y muestra “Error de conexión”: se pierde el motivo real.
- `src/lib/stripe/server.ts:11-13` lanza error si falta `STRIPE_SECRET_KEY`, con el mismo efecto.
- **Arreglo:** try/catch con `console.error` y JSON `{ error }`.

### 12. Imágenes del Markdown sin optimizar (egress de Supabase)
- `src/components/ui/markdown.tsx:8-22` solo personaliza `a`; las imágenes `![...](...)` de `post.content` (`blog/[slug]/page.tsx:100`) y `plan.content` (`planes/[city]/[slug]/page.tsx:107`) se renderizan como `<img>` con la URL original de Supabase: sin redimensionar, sin WebP y sin lazy loading.
- `src/app/tienda/[slug]/page.tsx:143` usa `ReactMarkdown` directamente (ni siquiera el componente `Markdown`), mismo problema y sin la protección de links externos.
- Contradice el objetivo del último commit (`6241017`, bajar el egress). **Arreglo:** añadir `img: (props) => <RemoteImage fill={false} .../>` en `Markdown` y usar `Markdown` también en la tienda.

### 13. Imagen OG del sitio: PNG de 2,5 MB
- `src/app/layout.tsx:31` — `openGraph.images` apunta a `/tatakoa-hero.png` (2.569 KB, 1672×941). Los metadatos no pasan por el optimizador: las redes descargan el original. WhatsApp no muestra miniaturas de más de ~300 KB, y el tamaño recomendado es 1200×630.
- **Arreglo:** una imagen JPG/WebP de 1200×630 de menos de 300 KB, o `opengraph-image.jpg` en `src/app/`.

### 14. Fotos pesadas en `public/`
| Archivo | Peso | Dimensiones | Uso |
|---|---|---|---|
| `public/destinos/new-york.png` | 2.935 KB | 1200×1600 | foto en PNG; tarjeta del inicio (`page.tsx:30`) |
| `public/sobre-tatakoa/punto-de-partida.png` | 2.593 KB | — | `sobre-tatakoa/page.tsx:105` |
| `public/tatakoa-hero.png` | 2.569 KB | 1672×941 | hero del inicio (`page.tsx:58`) + OG |
| `public/sobre-tatakoa/hero.png` | 2.158 KB | — | `sobre-tatakoa/page.tsx:67` |
| `public/destinos/washington-dc.jpg` | 493 KB | 842×1500 | tarjeta del inicio |
| `public/logo/sub-brands/accessories-badge.png` | 430 KB | **6894×4980** | se muestra a ~160–186 px de ancho |
| `public/logo/isotipo_terracotta.png` | 79 KB | — | ícono de 24 px (los otros dos isotipos son SVG) |

- Todas pasan por `next/image`, así que el visitante recibe una versión optimizada. El costo está en la primera optimización de cada tamaño (lenta, en frío), el peso del repo y los deploys. Convertir las fotos a JPG/WebP ~1600 px de ancho (≈200–400 KB) y exportar el isotipo terracota como SVG.
- `public/destinos/miami.jpg` es lo contrario: 438×699 se ve borrosa en la tarjeta de escritorio (≈400 px a 2x = 800 px).
- `src/app/sobre-tatakoa/page.tsx:105-110` — `<Image fill>` **sin `sizes`**: Next asume 100vw y descarga hasta 1920 px para una columna de media pantalla. Añadir `sizes="(min-width: 768px) 50vw, 100vw"`.
- `src/app/sobre-tatakoa/page.tsx:178-184` — logos con `width` de 3201–8000 sin `sizes`: el srcset termina pidiendo la variante de 1920 px para un logo de ~80 px de alto.

### 15. AdSense: sin aviso legal y con ID duplicado
- `src/components/analytics/adsense.tsx:4-13` carga `adsbygoogle.js` desde `NEXT_PUBLIC_ADSENSE_CLIENT_ID`, pero `src/app/layout.tsx:34` tiene el ID `ca-pub-3914373007497165` escrito a mano. Si la variable falta en Vercel, no se cargan anuncios y no aparece ningún error; si no coincide, se verifica una cuenta y se sirven anuncios de otra.
- `src/app/legal/cookies/page.tsx` y `src/app/legal/privacidad/page.tsx` mencionan Google Analytics y Maps, pero **no AdSense** ni cookies publicitarias de terceros. Las políticas de AdSense exigen ese aviso.
- No hay bloques `<ins class="adsbygoogle">`: solo pueden funcionar los anuncios automáticos (Auto ads).

### 16. Los anuncios pueden aparecer fuera del blog
- `src/app/blog/layout.tsx:3-4` dice que AdSense va solo en el blog para no distraer en tienda y planes. Pero `next/script` deja el script cargado en el documento: si el visitante entra al blog y luego navega (navegación del lado del cliente) a `/tienda` o `/planes`, Auto ads sigue activo en esa misma página. Para garantizarlo hay que excluir esas rutas en la configuración de Auto ads del panel de AdSense (exclusión de páginas). Conviene comprobarlo en producción.

### 17. Google Analytics sin consentimiento
- `src/app/layout.tsx:50` → `src/components/analytics/google-analytics.tsx:10-21`: GA4 se carga en todas las páginas con `afterInteractive` y sin Consent Mode. La política de cookies (`legal/cookies/page.tsx:80`) describe `_ga` pero solo ofrece el complemento de exclusión de Google.
- El público es de EE. UU. (`locale: es_US`), así que el riesgo legal es menor que en la UE, pero California (CCPA/CPRA) y otros estados piden un mecanismo de exclusión. Valorar Consent Mode v2 con un aviso simple.
- Informativo: `gtag('config')` solo registra la carga inicial; las navegaciones del lado del cliente se miden solo si “Medición mejorada → cambios en el historial” está activo en GA4 (viene activado por defecto). Verificar en la propiedad.

### 18. Fechas formateadas en UTC
- `src/app/blog/[slug]/page.tsx:74` y `src/app/cuenta/compras/page.tsx:60` — `toLocaleDateString("es-MX", …)` **sin `timeZone`**. En Vercel el servidor está en UTC: un post o compra creados después de las 7–8 p. m. de Nueva York aparecen con la fecha del día siguiente.
- **Arreglo:** pasar `timeZone: SITE_TIME_ZONE` (ya existe en `src/lib/dates.ts:3`).
- Bien resuelto: los filtros de vigencia de planes usan `todayInSiteZone()` (`lib/dates.ts:5-12`) en `planes/page.tsx:21`, `planes/[city]/page.tsx:40`, `planes/[city]/[slug]/page.tsx:36,63` y `sitemap.ts:26`. Si en el futuro se cachean estas páginas (hallazgo 6), la revalidación debe cubrir el cambio de día en Nueva York.
- Menor: `src/components/layout/footer.tsx:74` (`getFullYear()` en UTC) muestra el año nuevo unas horas antes el 31 de diciembre.

### 19. Ciudades repetidas fuera de `src/lib/cities.ts`
`cities.ts` es la fuente oficial (`CITY_LABELS`), y el navbar y el menú de planes ya la usan (`navbar.tsx:27`, `planes-dropdown.tsx:8`). Pero hay copias a mano que habría que cambiar una por una al agregar o quitar una ciudad:
- `src/app/page.tsx:13-32` — `FEATURED_CITIES` repite nombres y slugs (y añade etiqueta + imagen). Mejor: mover `tag` e `image` a `cities.ts` y derivar la lista.
- Textos con “DC, New York y Miami”:
  - `src/app/layout.tsx:26` (descripción global)
  - `src/app/planes/page.tsx:8`, `:10`, `:29`
  - `src/app/page.tsx:252`
  - `src/components/plans/planes-lead-box.tsx:25`
  
  Se pueden generar con un helper tipo `formatCityList()` sobre `CITY_LABELS`.

## Bajo

20. **Alias faltante de Miami** — `src/lib/cities.ts:13-23` no tiene `"miami-fl"`. Un plan con `city = "Miami, FL"` (la PARTE 3b del SQL lo corrige, pero solo si se ejecutó) genera `/planes/miami-fl/...` en `PlanCard` (`plan-card.tsx:8-11`) y en el sitemap (`sitemap.ts:61`), que da 404 por `isKnownCity` (`planes/[city]/page.tsx:30`). El plan tampoco aparece en `/planes/miami`.
21. **Webhook sin secreto configurado** — `src/app/api/webhooks/stripe/route.ts:20` usa `STRIPE_WEBHOOK_SECRET!`. Si falta la variable, todos los eventos fallan como “Invalid signature” (400) y el error de configuración queda oculto. Comprobar la variable al inicio y responder 500 con un mensaje claro.
22. **Órdenes `pending` huérfanas** — cada clic en “Comprar” crea una sesión y una fila `pending` (`checkout/route.ts:52-82`); no se manejan `checkout.session.expired` ni `async_payment_failed` (`webhooks/stripe/route.ts:27-30`), así que se acumulan para siempre. Reutilizar la sesión abierta o limpiar con el evento `expired`.
23. **URLs de Stripe fijas a producción** — `success_url`/`cancel_url` (`checkout/route.ts:67-68`) usan `SITE_URL`; en previews de Vercel sin `NEXT_PUBLIC_SITE_URL` el pago regresa a tatakoa.co.
24. **`/gracias` muestra el producto a cualquiera con el `session_id`** — `gracias/page.tsx:59-70` muestra el nombre del producto aunque no sea el dueño (`isOwner` solo controla el botón). Riesgo bajo: el id de sesión es difícil de adivinar.
25. **Formularios públicos sin límite de envíos** — `/api/subscribe`, `/api/contact`, `/api/free-download` solo tienen el campo trampa `website`. Se puede inscribir cualquier email de terceros (sin doble confirmación) o llenar `contact_submissions`. Valorar rate limit (Vercel Firewall/Upstash) y doble confirmación.
26. **`priority` está obsoleto en Next 16** — `src/app/page.tsx:61`, `src/components/layout/navbar.tsx:92`, `src/app/sobre-tatakoa/page.tsx:70`. Según `node_modules/next/dist/docs/01-app/03-api-reference/02-components/image.md:294`, se reemplaza por `preload` (que `RemoteImage` ya usa).
27. **`robots.ts` con dominio fijo** — `src/app/robots.ts:10` usa `https://tatakoa.co/sitemap.xml` en lugar de `SITE_URL` (`lib/site.ts:3`).
28. **El sitemap incluye productos físicos** — `sitemap.ts:17-20` lista todos los productos activos, pero la página solo dice “Próximamente” para los físicos (`tienda/[slug]/page.tsx:120-121`).
29. **El link “volver” de producto siempre lleva a plantillas** — `tienda/[slug]/page.tsx:81` lleva a `/tienda/plantillas` también en productos físicos.
30. **`async` redundante en `<Script>`** — `adsense.tsx:10`; `next/script` ya lo carga de forma asíncrona.
31. **Moneda nula** — `tienda/[slug]/page.tsx:136` hace `product.currency.toUpperCase()`; si la columna es `null`, la página falla. Ídem `lib/format.ts:4`.
32. **Indentación rota en el post** — `src/app/blog/[slug]/page.tsx:53-103` (y el comentario “todo el contenido existente…” en la línea 55). Es solo estético.

---

## Lo que se revisó y está bien

- **Clases de Tailwind (punto 5):** se validaron las 332 clases distintas de todos los `className` (y de `sub-brands.ts` y `ui/button.tsx`) contra el design system real de Tailwind v4 cargado desde `src/app/globals.css`. **No hay ninguna clase inexistente**: no aparecen `bg-primary`, `text-muted-foreground`, `bg-cream` ni similares. Todos los colores de marca usan los tokens `tatakoa-*` definidos en `globals.css:6-10` (`terracotta`, `sand`, `slate`, `white`, `charcoal`). También se confirmó que el validador detecta clases inválidas: `bg-primary` y `bg-cream` dieron `NULL` en la prueba.
- **`<img>` vs `next/image` (punto 2):** todas las imágenes del código usan `next/image`, directamente o a través de `RemoteImage`. El único `<img>` (`components/ui/remote-image.tsx:41`) es el respaldo intencional para URLs que no son del Storage público de Supabase, y coincide con `remotePatterns` (`next.config.ts:12`) por medio de `lib/images.ts`. La excepción son las imágenes del Markdown (hallazgo 12).
- **Firma del webhook:** se verifica con el cuerpo crudo (`request.text()`) y `constructEvent` (`webhooks/stripe/route.ts:7-25`); se responde 500 en errores de base de datos para que Stripe reintente (`:35-37`); `fulfillCheckoutSession` es idempotente cuando existe el índice único.
- **Checkout:** precio y producto se toman del servidor, no del cliente (`checkout/route.ts:20-36`), y se evita cobrar dos veces el mismo producto (`:39-50`).
- **Redirección después del login:** `safeNextPath` (`lib/site.ts:18-23`) bloquea redirecciones abiertas (`//`, `/\`).
- **Búsqueda del blog:** se limpian los caracteres especiales del filtro de PostgREST (`blog/page.tsx:26`).
- **Links externos del Markdown:** se reparan y abren con `noopener noreferrer` (`components/ui/markdown.tsx`).
- **GA y AdSense** usan `next/script` con `afterInteractive` y no bloquean el render. AdSense solo se carga desde el layout del blog.

## Orden sugerido de trabajo

1. Ejecutar la PARTE 6 de `mejoras.sql` en Supabase y revisar RLS de `orders`, `contact_submissions`, `products`, `plans`, `posts` y el bucket `products` (hallazgos 1, 2, 3, 5).
2. Aceptar `no_payment_required` (4) y leer el producto con admin en descarga y compras (5).
3. `upsert` en `fulfill.ts` + confirmar índice único (10); try/catch en checkout (11).
4. Cliente de Supabase sin cookies + caché para páginas públicas; columnas explícitas y `Promise.all` (6, 7, 8, 9).
5. Imágenes: Markdown con `RemoteImage`, OG ligera, recomprimir `public/` (12, 13, 14).
6. AdSense/GA: aviso legal, un solo ID, exclusiones de Auto ads (15, 16, 17).
7. Zona horaria en fechas y ciudades desde `cities.ts` (18, 19, 20).
