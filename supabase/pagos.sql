-- =====================================================================
-- TATAKOA · Pagos: órdenes únicas por sesión de Stripe
-- Correr en Supabase → SQL Editor, EN ORDEN y paso por paso.
-- Ningún paso borra datos.
-- =====================================================================


-- ---------------------------------------------------------------------
-- PASO 1 · Detectar órdenes duplicadas por stripe_session_id
-- ---------------------------------------------------------------------
-- Debe devolver 0 filas. Si devuelve filas, el PASO 2 fallará: hay que
-- decidir a mano cuál fila se queda (normalmente la 'completed') y borrar
-- las demás ANTES de crear el índice.
select
  stripe_session_id,
  count(*)                                   as copias,
  array_agg(id order by created_at)          as order_ids,
  array_agg(status order by created_at)      as estados,
  min(created_at)                            as primera,
  max(created_at)                            as ultima
from public.orders
where stripe_session_id is not null
group by stripe_session_id
having count(*) > 1
order by ultima desc;


-- ---------------------------------------------------------------------
-- PASO 2 · Índice único (solo si el PASO 1 devolvió 0 filas)
-- ---------------------------------------------------------------------
-- Lo necesita el upsert de src/lib/orders/fulfill.ts. Sin él, el código
-- funciona igual con un método más lento, y lo avisa en los logs.
create unique index if not exists orders_stripe_session_id_key
  on public.orders (stripe_session_id);


-- ---------------------------------------------------------------------
-- PASO 3 · Órdenes 'pending' de más de 1 hora
-- ---------------------------------------------------------------------
-- Una sesión de Checkout normal se paga en minutos. Lo que aparece aquí es:
--   a) checkouts abandonados (normal; Stripe los expira a las 24 h), o
--   b) pagos que se cobraron pero no se completaron (revisar en Stripe
--      Dashboard → Pagos, buscando por stripe_session_id).
select
  o.id,
  o.created_at,
  now() - o.created_at   as antiguedad,
  o.stripe_session_id,
  o.user_id,
  o.product_id,
  p.name                 as producto,
  o.amount_cents
from public.orders o
left join public.products p on p.id = o.product_id
where o.status = 'pending'
  and o.created_at < now() - interval '1 hour'
order by o.created_at desc;
