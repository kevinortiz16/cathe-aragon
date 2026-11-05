-- =====================================================================
-- TATAKOA · Cuentas para suscriptores
-- Correr en Supabase → SQL Editor, en orden. Ningún paso borra datos.
-- =====================================================================


-- ---------------------------------------------------------------------
-- PASO 1 · Enlace suscriptor → usuario de Auth
-- ---------------------------------------------------------------------
-- Se llena al confirmar (primer POST /api/descargar) o cuando un usuario con
-- sesión y el mismo correo abre /cuenta/descargas. Si se borra el usuario de
-- Auth, el suscriptor se queda (user_id vuelve a null).
alter table public.subscribers
  add column if not exists user_id uuid references auth.users(id) on delete set null;

-- Un usuario, un suscriptor. (Varios null están permitidos.)
create unique index if not exists subscribers_user_id_key
  on public.subscribers (user_id);


-- ---------------------------------------------------------------------
-- PASO 2 · Límite de enlaces de acceso por correo (POST /api/auth/enlace)
-- ---------------------------------------------------------------------
-- Una fila por correo con la hora del último enlace enviado. Solo el
-- servidor (service role) la lee y escribe: RLS activado y sin políticas.
create table if not exists public.login_links (
  email         text primary key,
  last_sent_at  timestamptz not null default now()
);

alter table public.login_links enable row level security;
