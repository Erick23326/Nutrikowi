-- NUTRIKOWI ERP · base de datos en Supabase (plan gratis)
--
-- Cada registro del ERP (una recepción, una carga de diésel, una orden de trabajo, un curso...)
-- es una fila de `registros`, con sus datos en JSON. Así el ERP crece sin cambiar tablas.
-- Quién puede ver o modificar qué lo decide la tabla `permisos` por rol, módulo y colección,
-- y lo hace cumplir la propia base de datos (Row Level Security), no la página.

-- ---------------------------------------------------------------------------
-- Usuarios del ERP
-- ---------------------------------------------------------------------------
create table public.perfiles (
  id uuid primary key references auth.users on delete cascade,
  usuario text not null unique check (usuario ~ '^[a-z0-9._-]{3,30}$'),
  nombre text not null check (length(nombre) between 2 and 80),
  rol text not null check (rol in ('jefe', 'almacenista', 'supervisor')),
  activo boolean not null default true,
  creado timestamptz not null default now()
);
alter table public.perfiles enable row level security;

-- Rol del usuario que hace la consulta (null si no tiene perfil o está dado de baja)
create function public.mi_rol() returns text
language sql stable security definer set search_path = '' as $$
  select rol from public.perfiles where id = auth.uid() and activo
$$;
revoke execute on function public.mi_rol() from public, anon;
grant execute on function public.mi_rol() to authenticated;

-- Cada quien ve su propio perfil; el jefe ve a todos. Los cambios los hace la función `usuarios`.
create policy "perfil propio o jefe" on public.perfiles for select to authenticated
  using (id = (select auth.uid()) or (select public.mi_rol()) = 'jefe');

-- ---------------------------------------------------------------------------
-- Permisos por rol
--   leer / escribir: 'todo' | 'propios' | 'no'
--   'propios' = filas que el usuario creó, o que le comparten (visible_para)
-- ---------------------------------------------------------------------------
create table public.permisos (
  rol text not null,
  modulo text not null,
  coleccion text not null,            -- '*' = todas las colecciones del módulo
  leer text not null check (leer in ('todo', 'propios', 'no')),
  escribir text not null check (escribir in ('todo', 'propios', 'no')),
  primary key (rol, modulo, coleccion)
);
alter table public.permisos enable row level security;
create policy "permisos legibles" on public.permisos for select to authenticated using (true);

insert into public.permisos (rol, modulo, coleccion, leer, escribir) values
  -- Jefe de Seguridad Industrial: todo
  ('jefe', 'mp', '*', 'todo', 'todo'),
  ('jefe', 'diesel', '*', 'todo', 'todo'),
  ('jefe', 'patio', '*', 'todo', 'todo'),
  ('jefe', 'cap', '*', 'todo', 'todo'),
  -- Almacenista: materias primas. Registra recepciones, corrige las suyas y da de alta
  -- choferes, unidades, guardias e insumos nuevos.
  ('almacenista', 'mp', '*', 'todo', 'no'),
  ('almacenista', 'mp', 'recepciones', 'todo', 'propios'),
  ('almacenista', 'mp', 'catalogos', 'todo', 'todo'),
  ('almacenista', 'mp', 'productosExtra', 'todo', 'todo'),
  -- Supervisor de patio: catálogos del patio, sus propias solicitudes y las órdenes que salieron
  -- de ellas. Puede dar de alta áreas, equipos y responsables al registrar.
  ('supervisor', 'patio', '*', 'todo', 'no'),
  ('supervisor', 'patio', 'listas', 'todo', 'todo'),
  ('supervisor', 'patio', 'solicitudes', 'propios', 'propios'),
  ('supervisor', 'patio', 'ordenes', 'propios', 'no'),
  ('supervisor', 'patio', 'reportes', 'no', 'no');

-- Permiso efectivo: la regla de la colección manda sobre la regla '*' del módulo
create function public.permiso(p_modulo text, p_coleccion text, p_tipo text) returns text
language sql stable security definer set search_path = '' as $$
  select coalesce((
    select case when p_tipo = 'leer' then p.leer else p.escribir end
    from public.permisos p
    where p.rol = public.mi_rol() and p.modulo = p_modulo and p.coleccion in (p_coleccion, '*')
    order by (p.coleccion = '*') limit 1
  ), 'no')
$$;
revoke execute on function public.permiso(text, text, text) from public, anon;
grant execute on function public.permiso(text, text, text) to authenticated;

-- ---------------------------------------------------------------------------
-- Registros del ERP
-- ---------------------------------------------------------------------------
create table public.registros (
  modulo text not null check (modulo in ('mp', 'diesel', 'patio', 'cap')),
  coleccion text not null check (coleccion ~ '^[A-Za-z]{2,40}$'),
  id text not null check (length(id) between 1 and 80),
  datos jsonb not null,
  autor uuid references auth.users on delete set null,
  visible_para uuid references auth.users on delete set null,
  borrado boolean not null default false,
  creado timestamptz not null default now(),
  actualizado timestamptz not null default now(),
  actualizado_por uuid references auth.users on delete set null,
  primary key (modulo, coleccion, id)
);
create index registros_actualizado on public.registros (actualizado);
create index registros_autor on public.registros (autor);
create index registros_visible on public.registros (visible_para);
alter table public.registros enable row level security;

create policy "leer segun permiso" on public.registros for select to authenticated using (
  case public.permiso(modulo, coleccion, 'leer')
    when 'todo' then true
    when 'propios' then autor = (select auth.uid()) or visible_para = (select auth.uid())
    else false end
);
create policy "crear segun permiso" on public.registros for insert to authenticated with check (
  public.permiso(modulo, coleccion, 'escribir') in ('todo', 'propios')
);
create policy "cambiar segun permiso" on public.registros for update to authenticated using (
  case public.permiso(modulo, coleccion, 'escribir')
    when 'todo' then true
    when 'propios' then autor = (select auth.uid())
    else false end
) with check (public.permiso(modulo, coleccion, 'escribir') in ('todo', 'propios'));
-- No se borra físicamente: se marca `borrado` (así los demás equipos se enteran).

-- Autor, fechas y folios los pone la base de datos, no la página
create table public.folios (serie text primary key, ultimo integer not null);
alter table public.folios enable row level security; -- sin políticas: solo la usan los triggers

create function public.registros_antes() returns trigger
language plpgsql security definer set search_path = '' as $$
declare
  pre text; n integer;
begin
  new.actualizado := now();
  new.actualizado_por := auth.uid();
  if tg_op = 'INSERT' then
    new.autor := auth.uid();
    new.creado := now();
    new.borrado := coalesce(new.borrado, false);
    -- Folio consecutivo para lo que capturan varias personas a la vez: la página manda los
    -- registros nuevos con id 'nuevo-…' y la base les asigna el siguiente folio
    pre := case when new.id not like 'nuevo-%' then null
      when new.modulo = 'mp' and new.coleccion = 'recepciones' then 'MP'
      when new.modulo = 'patio' and new.coleccion = 'solicitudes' then 'HZ'
    end;
    if pre is not null then
      insert into public.folios as f (serie, ultimo)
      values (pre, coalesce((
        select max(nullif(regexp_replace(r.id, '\D', '', 'g'), '')::integer)
        from public.registros r where r.modulo = new.modulo and r.coleccion = new.coleccion and r.id not like 'nuevo-%'), 0) + 1)
      on conflict (serie) do update set ultimo = f.ultimo + 1
      returning ultimo into n;
      new.id := case pre when 'HZ' then 'HZ-' || lpad(n::text, 4, '0') else pre || '-' || n end;
      new.datos := jsonb_set(new.datos, '{id}', to_jsonb(new.id));
    end if;
  else
    new.autor := old.autor;
    new.creado := old.creado;
    new.visible_para := coalesce(new.visible_para, old.visible_para);
  end if;
  -- Una orden de trabajo que salió de una solicitud la ve también quien la reportó
  if new.modulo = 'patio' and new.coleccion = 'ordenes' then
    new.visible_para := coalesce((
      select s.autor from public.registros s
      where s.modulo = 'patio' and s.coleccion = 'solicitudes' and s.datos ->> 'ot' = new.id limit 1
    ), new.visible_para);
  end if;
  return new;
end $$;
create trigger registros_antes before insert or update on public.registros
  for each row execute function public.registros_antes();

create function public.registros_despues() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if new.modulo = 'patio' and new.coleccion = 'solicitudes' and new.datos ? 'ot' then
    update public.registros o set visible_para = new.autor
    where o.modulo = 'patio' and o.coleccion = 'ordenes' and o.id = new.datos ->> 'ot'
      and o.visible_para is distinct from new.autor;
  end if;
  insert into public.bitacora (modulo, coleccion, registro, accion, usuario, datos)
  values (new.modulo, new.coleccion, new.id,
    case when tg_op = 'INSERT' then 'alta' when new.borrado and not old.borrado then 'baja' else 'cambio' end,
    auth.uid(), new.datos);
  return null;
end $$;

-- ---------------------------------------------------------------------------
-- Bitácora: quién creó o cambió cada registro y cuándo (solo la ve el jefe)
-- ---------------------------------------------------------------------------
create table public.bitacora (
  n bigint generated always as identity primary key,
  modulo text not null, coleccion text not null, registro text not null,
  accion text not null, usuario uuid, cuando timestamptz not null default now(), datos jsonb
);
create index bitacora_registro on public.bitacora (modulo, coleccion, registro);
alter table public.bitacora enable row level security;
create policy "bitacora jefe" on public.bitacora for select to authenticated using ((select public.mi_rol()) = 'jefe');

create trigger registros_despues after insert or update on public.registros
  for each row execute function public.registros_despues();

-- Espacio usado (para el medidor del plan gratis)
create function public.espacio() returns json
language sql stable security definer set search_path = '' as $$
  select case when public.mi_rol() = 'jefe' then json_build_object(
    'datos', pg_database_size(current_database()),
    'fotos', coalesce((select sum((o.metadata ->> 'size')::bigint) from storage.objects o where o.bucket_id = 'fotos'), 0),
    'fotosN', (select count(*) from storage.objects o where o.bucket_id = 'fotos')
  ) end
$$;
revoke execute on function public.espacio() from public, anon;
grant execute on function public.espacio() to authenticated;

-- ¿Ya existe algún usuario? (la pantalla de inicio ofrece crear al jefe solo si no hay ninguno)
create function public.hay_usuarios() returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.perfiles)
$$;
grant execute on function public.hay_usuarios() to anon, authenticated;

-- ---------------------------------------------------------------------------
-- Fotos (Storage). Privadas: solo las ven usuarios del ERP con sesión.
-- ---------------------------------------------------------------------------
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('fotos', 'fotos', false, 1048576, array['image/jpeg', 'image/png', 'image/webp'])
on conflict (id) do nothing;

create policy "fotos leer" on storage.objects for select to authenticated
  using (bucket_id = 'fotos' and (select public.mi_rol()) is not null);
create policy "fotos subir" on storage.objects for insert to authenticated
  with check (bucket_id = 'fotos' and (select public.mi_rol()) in ('jefe', 'supervisor', 'almacenista'));
create policy "fotos borrar" on storage.objects for delete to authenticated
  using (bucket_id = 'fotos' and (select public.mi_rol()) = 'jefe');
