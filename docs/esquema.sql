-- REA Marketing · esquema base para la app de Lovable
-- Tablas: profiles, reports. Almacenamiento: bucket privado "informes".
-- El worker usa la service role key (no pasa por RLS); el navegador solo lee y crea lo suyo.

create extension if not exists "pgcrypto";

-- ---------- perfiles ----------
create table if not exists public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  full_name text,
  company text,
  created_at timestamptz not null default now()
);

alter table public.profiles enable row level security;

create policy "perfil propio: leer" on public.profiles
  for select using (auth.uid() = id);
create policy "perfil propio: editar" on public.profiles
  for update using (auth.uid() = id);

create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  insert into public.profiles (id, full_name, company)
  values (new.id, coalesce(new.raw_user_meta_data ->> 'full_name', ''), coalesce(new.raw_user_meta_data ->> 'company', ''))
  on conflict (id) do nothing;
  return new;
end; $$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- ---------- informes ----------
create type public.report_status as enum ('queued', 'running', 'done', 'error');

create table if not exists public.reports (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade default auth.uid(),
  brand_name text not null check (char_length(brand_name) between 1 and 80),
  domain text not null check (char_length(domain) between 3 and 120),
  period text not null default 'oct-nov-2026' check (period in ('oct-nov-2026')),
  meta_page_id text not null,
  meta_page_name text,
  ig_username text,
  ig_followers integer,
  status public.report_status not null default 'queued',
  -- pasos del motor: {"ads":"done","catalog":"running",...}
  steps jsonb not null default '{}'::jsonb,
  error text,
  cost_cop integer,                -- costo de datos en pesos
  pdf_path text,                   -- ruta dentro del bucket "informes"
  html_path text,
  worker_id text,
  created_at timestamptz not null default now(),
  started_at timestamptz,
  finished_at timestamptz
);

create index if not exists reports_user_created on public.reports (user_id, created_at desc);
create index if not exists reports_queue on public.reports (status, created_at) where status = 'queued';

alter table public.reports enable row level security;

-- El usuario ve solo sus informes.
create policy "informes propios: leer" on public.reports
  for select using (auth.uid() = user_id);

-- El usuario solo puede crear informes en cola y a su nombre; el resto lo llena el worker.
create policy "informes propios: crear en cola" on public.reports
  for insert with check (
    auth.uid() = user_id
    and status = 'queued'
    and steps = '{}'::jsonb
    and cost_cop is null and pdf_path is null and html_path is null and error is null
  );

-- Sin políticas de update/delete para usuarios: solo el worker (service role) cambia el estado.

-- Avance en vivo en la app.
alter publication supabase_realtime add table public.reports;

-- ---------- almacenamiento ----------
insert into storage.buckets (id, name, public)
values ('informes', 'informes', false)
on conflict (id) do nothing;

-- Los archivos se guardan en informes/<user_id>/<report_id>/<archivo>.
create policy "archivos propios: leer" on storage.objects
  for select using (
    bucket_id = 'informes'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

-- ---------- motor en la nube (26 nov 2026) ----------
-- Periodos por meses (de 1 a 3 meses del mismo año, desde 2026) además del original 'oct-nov-2026'.
alter table public.reports drop constraint if exists reports_period_check;
alter table public.reports add constraint reports_period_check check (
  period = 'oct-nov-2026'
  or (period ~ '^20[0-9]{2}-(0[1-9]|1[0-2])_20[0-9]{2}-(0[1-9]|1[0-2])$'
      and substr(period, 1, 4)::int >= 2026
      and substr(period, 9, 4) = substr(period, 1, 4)
      and substr(period, 14, 2)::int >= substr(period, 6, 2)::int
      and substr(period, 14, 2)::int - substr(period, 6, 2)::int <= 2)
);
alter table public.reports alter column period set default '2026-10_2026-11';

-- Estado del motor por informe (solo el servidor).
create table if not exists public.report_jobs (
  report_id uuid primary key references public.reports(id) on delete cascade,
  estado jsonb not null default '{}'::jsonb,
  fase int not null default 0,
  intentos int not null default 0,
  lock_until timestamptz,
  actualizado timestamptz not null default now()
);
alter table public.report_jobs enable row level security;

-- Disparador: pg_cron llama cada 30 s a /api/public/motor con el secreto WORKER_SECRET (ver docs/DESARROLLO.md).

-- ---------- informe gratis y créditos (7 dic 2026) ----------
-- Tablas paquetes, creditos y pagos; columna reports.uso; funciones cobrar_informe (trigger antes de insertar en
-- reports), devolver_credito (trigger al pasar a error) y acreditar_pago (solo service_role). Ver docs/DESARROLLO.md.

-- ---------- plan mensual (9 dic 2026) ----------
-- Se quita el paquete de 1 informe (USD 12): el primer informe ya es gratis. Nuevo plan mensual: USD 69 por 10
-- créditos cada mes. No hay cobro automático: cada mes pagado suma 10 créditos y extiende mensual_hasta 1 mes.
alter table public.paquetes add column if not exists tipo text not null default 'paquete' check (tipo in ('paquete','mensual'));
alter table public.creditos add column if not exists mensual_hasta timestamptz;
update public.paquetes set activo = false, orden = 9 where id = 'uno';
update public.paquetes set orden = 1 where id = 'cinco';
update public.paquetes set orden = 2 where id = 'diez';
insert into public.paquetes (id, nombre, informes, precio_usd, activo, orden, tipo)
values ('mensual', 'Plan mensual', 10, 69, true, 3, 'mensual')
on conflict (id) do update set nombre = excluded.nombre, informes = excluded.informes, precio_usd = excluded.precio_usd, activo = true, orden = 3, tipo = 'mensual';
create or replace function public.acreditar_pago(p_order text, p_payment text)
 returns integer language plpgsql security definer set search_path to ''
as $function$
declare p public.pagos%rowtype; t text;
begin
  update public.pagos set estado = 'aprobado', bold_payment_id = coalesce(p_payment, bold_payment_id), actualizado = now()
   where order_id = p_order and estado <> 'aprobado' returning * into p;
  if not found then return 0; end if;
  select tipo into t from public.paquetes where id = p.paquete_id;
  insert into public.creditos (user_id, saldo) values (p.user_id, p.informes)
  on conflict (user_id) do update set saldo = public.creditos.saldo + excluded.saldo, actualizado = now();
  if t = 'mensual' then
    update public.creditos
       set mensual_hasta = greatest(coalesce(mensual_hasta, now()), now()) + interval '1 month', actualizado = now()
     where user_id = p.user_id;
  end if;
  return p.informes;
end; $function$;
revoke execute on function public.acreditar_pago(text, text) from public, anon, authenticated;

-- 9 dic 2026: plan mensual a 30 informes por USD 199.
update public.paquetes set informes = 30, precio_usd = 199 where id = 'mensual';

-- 29 dic 2026: un solo plan mensual, 30 informes por USD 19; los paquetes sueltos quedan inactivos.
update public.paquetes set informes = 30, precio_usd = 19 where id = 'mensual';
update public.paquetes set activo = false where id <> 'mensual';

-- 1 ene 2027: el plan mensual sube a USD 30 (mismos 30 informes).
update public.paquetes set precio_usd = 30 where id = 'mensual';

-- ---------- sin informe gratis (29 dic 2026) ----------
-- Cada informe usa 1 crédito desde el primero. 'gratis' sigue permitido en reports.uso solo por los informes viejos.
create or replace function public.cobrar_informe()
 returns trigger language plpgsql security definer set search_path to ''
as $function$
declare c public.creditos%rowtype;
begin
  select * into c from public.creditos where user_id = new.user_id for update;
  if found and c.ilimitado then new.uso := 'ilimitado'; return new; end if;
  if found and c.saldo > 0 then
    update public.creditos set saldo = saldo - 1, actualizado = now() where user_id = new.user_id;
    new.uso := 'credito'; return new;
  end if;
  raise exception 'SIN_CREDITOS' using errcode = 'P0001', hint = 'No tienes créditos. Suscríbete para pedir un informe.';
end; $function$;


-- ---------- los créditos vencen con el plan (29 dic 2026) ----------
-- Pasada mensual_hasta, el saldo deja de servir, menos los `sin_vencer`: los comprados antes de esta fecha, cuando la
-- página decía que no vencían, y los devueltos por un informe que falló con el plan ya vencido. Al renovar después de
-- vencer se empieza de 30; al renovar antes, los que quedan pasan al mes nuevo.
alter table public.creditos add column if not exists sin_vencer integer not null default 0 check (sin_vencer >= 0);
-- Una sola vez, al activar la regla: update public.creditos set sin_vencer = saldo where not ilimitado and saldo > 0;
create or replace function public.creditos_disponibles(c public.creditos)
 returns integer language sql stable set search_path to ''
as $function$
  select case when c.mensual_hasta is null or c.mensual_hasta > now() then c.saldo else least(c.saldo, c.sin_vencer) end
$function$;
create or replace function public.cobrar_informe()
 returns trigger language plpgsql security definer set search_path to ''
as $function$
declare c public.creditos%rowtype; d integer;
begin
  select * into c from public.creditos where user_id = new.user_id for update;
  if found and c.ilimitado then new.uso := 'ilimitado'; return new; end if;
  d := public.creditos_disponibles(c);
  if d > 0 then
    update public.creditos set saldo = d - 1, sin_vencer = least(sin_vencer, d - 1), actualizado = now() where user_id = new.user_id;
    new.uso := 'credito'; return new;
  end if;
  raise exception 'SIN_CREDITOS' using errcode = 'P0001', hint = 'No tienes créditos. Suscríbete para pedir un informe.';
end; $function$;
create or replace function public.devolver_credito()
 returns trigger language plpgsql security definer set search_path to ''
as $function$
begin
  if new.status = 'error' and old.status <> 'error' and new.uso = 'credito' then
    update public.creditos c set saldo = public.creditos_disponibles(c) + 1,
      sin_vencer = c.sin_vencer + case when c.mensual_hasta <= now() then 1 else 0 end, actualizado = now()
     where c.user_id = new.user_id;
  end if;
  return new;
end; $function$;
create or replace function public.acreditar_pago(p_order text, p_payment text)
 returns integer language plpgsql security definer set search_path to ''
as $function$
declare p public.pagos%rowtype; t text;
begin
  update public.pagos set estado = 'aprobado', bold_payment_id = coalesce(p_payment, bold_payment_id), actualizado = now()
   where order_id = p_order and estado <> 'aprobado' returning * into p;
  if not found then return 0; end if;
  select tipo into t from public.paquetes where id = p.paquete_id;
  insert into public.creditos as c (user_id, saldo) values (p.user_id, p.informes)
  on conflict (user_id) do update set saldo = public.creditos_disponibles(c) + excluded.saldo, actualizado = now();
  if t = 'mensual' then
    update public.creditos
       set mensual_hasta = greatest(coalesce(mensual_hasta, now()), now()) + interval '1 month', actualizado = now()
     where user_id = p.user_id;
  end if;
  return p.informes;
end; $function$;

-- 31 dic 2026: captación de correos y campañas de email (panel /emails, envío con Brevo).
create table if not exists public.suscriptores (
  id uuid primary key default gen_random_uuid(),
  email text not null unique check (email = lower(email) and length(email) <= 254),
  origen text not null check (origen in ('portada', 'blog', 'articulo', 'registro')),
  ruta text,
  estado text not null default 'activo' check (estado in ('activo', 'baja')),
  -- Prueba de la autorización (Ley 1581): cuándo se dio y sobre qué versión de la política.
  autorizado timestamptz not null default now(),
  version_privacidad text not null,
  baja timestamptz,
  en_brevo timestamptz
);
create index if not exists suscriptores_autorizado on public.suscriptores (autorizado desc);
create table if not exists public.campanas_email (
  id uuid primary key default gen_random_uuid(),
  asunto text not null default '',
  preheader text not null default '',
  cuerpo text not null default '',
  estado text not null default 'borrador' check (estado in ('borrador', 'enviando', 'enviada')),
  brevo_id bigint,
  enviada timestamptz,
  creado timestamptz not null default now(),
  actualizado timestamptz not null default now()
);
alter table public.suscriptores enable row level security;
alter table public.campanas_email enable row level security;
revoke all on public.suscriptores, public.campanas_email from anon, authenticated;
grant select, update, delete on public.suscriptores to authenticated;
grant select, insert, update, delete on public.campanas_email to authenticated;
grant all on public.suscriptores, public.campanas_email to service_role;
drop policy if exists "solo admins" on public.suscriptores;
create policy "solo admins" on public.suscriptores for all to authenticated
  using ((select public.es_admin())) with check ((select public.es_admin()));
drop policy if exists "solo admins" on public.campanas_email;
create policy "solo admins" on public.campanas_email for all to authenticated
  using ((select public.es_admin())) with check ((select public.es_admin()));
-- Única puerta pública. No revela si el correo ya estaba, y no reactiva a quien se dio de baja.
create or replace function public.suscribir(p_email text, p_origen text, p_ruta text, p_version text)
 returns void language plpgsql security definer set search_path to ''
as $function$
declare e text := lower(trim(p_email));
begin
  if e is null or length(e) > 254 or e !~ '^[a-z0-9][a-z0-9._%+-]*@([a-z0-9-]+\.)+[a-z]{2,}$' then
    raise exception 'CORREO_INVALIDO' using errcode = 'P0001';
  end if;
  if coalesce(p_version, '') = '' then raise exception 'SIN_AUTORIZACION' using errcode = 'P0001'; end if;
  if (select count(*) from public.suscriptores where autorizado > now() - interval '1 hour') >= 200 then
    raise exception 'DEMASIADOS' using errcode = 'P0001';
  end if;
  insert into public.suscriptores (email, origen, ruta, version_privacidad)
  values (e, p_origen, left(p_ruta, 200), left(p_version, 20))
  on conflict (email) do nothing;
end; $function$;
revoke all on function public.suscribir(text, text, text, text) from public;
grant execute on function public.suscribir(text, text, text, text) to anon, authenticated, service_role;
