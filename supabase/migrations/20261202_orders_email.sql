-- Compra sin cuenta: la orden guarda el correo que el cliente dio en Stripe.
-- "Mis compras" muestra las órdenes del usuario o de su correo.
alter table public.orders add column if not exists email text;
create index if not exists orders_email_idx on public.orders (lower(email));
