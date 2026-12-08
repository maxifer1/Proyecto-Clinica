
create type public.app_role as enum ('admin', 'responsable');
create type public.consulta_estado as enum ('pendiente', 'en_analisis', 'resuelto');

-- Staff profiles
create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  nombre text,
  email text,
  created_at timestamptz not null default now()
);
grant select, update on public.profiles to authenticated;
grant all on public.profiles to service_role;
alter table public.profiles enable row level security;

create table public.user_roles (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users(id) on delete cascade not null,
  role public.app_role not null,
  unique (user_id, role)
);
grant select, insert, delete on public.user_roles to authenticated;
grant all on public.user_roles to service_role;
alter table public.user_roles enable row level security;

create or replace function public.has_role(_user_id uuid, _role public.app_role)
returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.user_roles where user_id = _user_id and role = _role)
$$;
create or replace function public.is_staff(_user_id uuid)
returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.user_roles where user_id = _user_id)
$$;
revoke execute on function public.has_role(uuid, public.app_role) from public, anon;
grant execute on function public.has_role(uuid, public.app_role) to authenticated, service_role;
revoke execute on function public.is_staff(uuid) from public, anon;
grant execute on function public.is_staff(uuid) to authenticated, service_role;

create policy "Staff read profiles" on public.profiles for select to authenticated
  using (id = (select auth.uid()) or (select public.is_staff((select auth.uid()))));
create policy "Own profile update" on public.profiles for update to authenticated
  using (id = (select auth.uid())) with check (id = (select auth.uid()));

create policy "Read roles" on public.user_roles for select to authenticated
  using (user_id = (select auth.uid()) or (select public.has_role((select auth.uid()), 'admin')));
create policy "Admins add roles" on public.user_roles for insert to authenticated
  with check ((select public.has_role((select auth.uid()), 'admin')));
create policy "Admins remove roles" on public.user_roles for delete to authenticated
  using ((select public.has_role((select auth.uid()), 'admin')));

-- New user: profile + first user becomes admin
create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  insert into public.profiles (id, nombre, email)
  values (new.id, coalesce(new.raw_user_meta_data->>'nombre', split_part(new.email, '@', 1)), new.email);
  if not exists (select 1 from public.user_roles where role = 'admin') then
    insert into public.user_roles (user_id, role) values (new.id, 'admin');
  end if;
  return new;
end; $$;
create trigger on_auth_user_created after insert on auth.users
  for each row execute function public.handle_new_user();

-- Sedes with assignment rule (responsable)
create table public.sedes (
  id uuid primary key default gen_random_uuid(),
  nombre text not null unique,
  responsable_id uuid,
  activa boolean not null default true,
  created_at timestamptz not null default now()
);
grant select on public.sedes to anon;
grant select, insert, update, delete on public.sedes to authenticated;
grant all on public.sedes to service_role;
alter table public.sedes enable row level security;
create policy "Anyone reads active sedes" on public.sedes for select to anon using (activa);
create policy "Staff read sedes" on public.sedes for select to authenticated
  using (activa or (select public.is_staff((select auth.uid()))));
create policy "Admins insert sedes" on public.sedes for insert to authenticated
  with check ((select public.has_role((select auth.uid()), 'admin')));
create policy "Admins update sedes" on public.sedes for update to authenticated
  using ((select public.has_role((select auth.uid()), 'admin')))
  with check ((select public.has_role((select auth.uid()), 'admin')));
create policy "Admins delete sedes" on public.sedes for delete to authenticated
  using ((select public.has_role((select auth.uid()), 'admin')));
insert into public.sedes (nombre) values ('Sede Central'), ('Sede Norte');

-- Consultas
create sequence public.consultas_numero_seq;
create table public.consultas (
  id uuid primary key default gen_random_uuid(),
  numero integer not null unique default nextval('public.consultas_numero_seq'),
  codigo text generated always as ('LIQ-' || lpad(numero::text, 4, '0')) stored,
  client_key uuid not null unique,
  nombre text not null,
  email text not null,
  matricula text,
  sede_id uuid references public.sedes(id),
  sede_nombre text not null,
  periodo_mes smallint not null,
  periodo_anio smallint not null,
  tipo text not null,
  motivo text not null,
  descripcion text not null,
  estado public.consulta_estado not null default 'pendiente',
  asignado_a uuid,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
alter sequence public.consultas_numero_seq owned by public.consultas.numero;
create index consultas_asignado_idx on public.consultas (asignado_a, created_at desc);
create index consultas_created_idx on public.consultas (created_at desc);
create index consultas_sede_idx on public.consultas (sede_id);
grant select, update on public.consultas to authenticated;
grant all on public.consultas to service_role;
grant usage on sequence public.consultas_numero_seq to service_role;
alter table public.consultas enable row level security;
create policy "Staff read consultas" on public.consultas for select to authenticated
  using ((select public.has_role((select auth.uid()), 'admin')) or asignado_a = (select auth.uid()));
create policy "Staff update consultas" on public.consultas for update to authenticated
  using ((select public.has_role((select auth.uid()), 'admin')) or asignado_a = (select auth.uid()))
  with check ((select public.has_role((select auth.uid()), 'admin')) or asignado_a = (select auth.uid()));

-- Assign responsable from sede on insert
create or replace function public.assign_consulta()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  if new.asignado_a is null and new.sede_id is not null then
    select responsable_id into new.asignado_a from public.sedes where id = new.sede_id;
  end if;
  return new;
end; $$;
create trigger consultas_assign before insert on public.consultas
  for each row execute function public.assign_consulta();

create or replace function public.touch_updated_at()
returns trigger language plpgsql set search_path = public as $$
begin new.updated_at = now(); return new; end; $$;
create trigger consultas_touch before update on public.consultas
  for each row execute function public.touch_updated_at();

-- History / responses
create table public.consulta_eventos (
  id uuid primary key default gen_random_uuid(),
  consulta_id uuid not null references public.consultas(id) on delete cascade,
  tipo text not null, -- creada | estado | respuesta | nota
  estado public.consulta_estado,
  mensaje text,
  visible_medico boolean not null default true,
  autor_id uuid,
  autor_nombre text,
  created_at timestamptz not null default now()
);
create index consulta_eventos_consulta_idx on public.consulta_eventos (consulta_id, created_at);
grant select, insert on public.consulta_eventos to authenticated;
grant all on public.consulta_eventos to service_role;
alter table public.consulta_eventos enable row level security;
create policy "Staff read eventos" on public.consulta_eventos for select to authenticated
  using (consulta_id in (select id from public.consultas));
create policy "Staff insert eventos" on public.consulta_eventos for insert to authenticated
  with check (autor_id = (select auth.uid()) and consulta_id in (select id from public.consultas));

-- Attachments metadata
create table public.consulta_adjuntos (
  id uuid primary key default gen_random_uuid(),
  consulta_id uuid not null references public.consultas(id) on delete cascade,
  path text not null,
  nombre text not null,
  tamano integer not null,
  tipo_mime text,
  created_at timestamptz not null default now()
);
create index consulta_adjuntos_consulta_idx on public.consulta_adjuntos (consulta_id);
grant select on public.consulta_adjuntos to authenticated;
grant all on public.consulta_adjuntos to service_role;
alter table public.consulta_adjuntos enable row level security;
create policy "Staff read adjuntos" on public.consulta_adjuntos for select to authenticated
  using (consulta_id in (select id from public.consultas));
