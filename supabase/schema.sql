-- Macros: esquema de base de datos
-- Pégalo completo en Supabase → SQL Editor → New query → Run

-- Todo se mide en PORCIONES por grupo:
-- protein = proteínas, carbs = carbohidratos (almidones), fat = grasas,
-- fruit = frutas, dairy = lácteos, veggies = vegetales

-- Metas diarias (una fila por usuario). 0 = libre consumo
create table if not exists public.goals (
  user_id uuid primary key default auth.uid() references auth.users on delete cascade,
  protein numeric not null default 13,
  carbs   numeric not null default 7,
  fat     numeric not null default 5,
  fruit   numeric not null default 1,
  dairy   numeric not null default 1,
  veggies numeric not null default 0,
  updated_at timestamptz not null default now()
);

-- Mis alimentos: a cuánto equivale 1 porción y en qué grupos cuenta
create table if not exists public.foods (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users on delete cascade,
  name text not null,
  serving text not null default '1 porción',
  protein numeric not null default 0,
  carbs   numeric not null default 0,
  fat     numeric not null default 0,
  fruit   numeric not null default 0,
  dairy   numeric not null default 0,
  veggies numeric not null default 0,
  created_at timestamptz not null default now()
);

-- Lo que comí cada día (copia las porciones del alimento; servings = cuántas veces)
create table if not exists public.entries (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users on delete cascade,
  day date not null,
  meal text not null check (meal in ('desayuno', 'almuerzo', 'cena', 'snack')),
  food_id uuid references public.foods on delete set null,
  name text not null,
  serving text not null default '',
  servings numeric not null default 1,
  protein numeric not null default 0,
  carbs   numeric not null default 0,
  fat     numeric not null default 0,
  fruit   numeric not null default 0,
  dairy   numeric not null default 0,
  veggies numeric not null default 0,
  created_at timestamptz not null default now()
);
create index if not exists entries_user_day on public.entries (user_id, day);

-- Ejercicio del día (solo registro)
create table if not exists public.exercises (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users on delete cascade,
  day date not null,
  name text not null,
  minutes integer,
  notes text,
  created_at timestamptz not null default now()
);
create index if not exists exercises_user_day on public.exercises (user_id, day);

-- Permisos: los proyectos nuevos de Supabase no dan acceso a las tablas por defecto
grant usage on schema public to authenticated;
grant select, insert, update, delete
  on public.goals, public.foods, public.entries, public.exercises
  to authenticated;

-- Seguridad: cada usuario solo ve y modifica sus propios datos
alter table public.goals     enable row level security;
alter table public.foods     enable row level security;
alter table public.entries   enable row level security;
alter table public.exercises enable row level security;

do $$
declare t text;
begin
  foreach t in array array['goals', 'foods', 'entries', 'exercises'] loop
    execute format('drop policy if exists "own rows" on public.%I', t);
    execute format(
      'create policy "own rows" on public.%I for all to authenticated
         using (user_id = auth.uid()) with check (user_id = auth.uid())', t);
  end loop;
end $$;
