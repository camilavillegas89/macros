-- Cambio de gramos a porciones (para proyectos creados con la versión anterior del esquema)
alter table public.goals
  add column if not exists fruit   numeric not null default 1,
  add column if not exists dairy   numeric not null default 1,
  add column if not exists veggies numeric not null default 0,
  alter column protein set default 13,
  alter column carbs   set default 7,
  alter column fat     set default 5;

alter table public.foods
  add column if not exists fruit   numeric not null default 0,
  add column if not exists dairy   numeric not null default 0,
  add column if not exists veggies numeric not null default 0,
  alter column serving set default '1 porción';

alter table public.entries
  add column if not exists fruit   numeric not null default 0,
  add column if not exists dairy   numeric not null default 0,
  add column if not exists veggies numeric not null default 0;

-- Las metas viejas estaban en gramos: pasarlas a las porciones nuevas
update public.goals set protein = 13, carbs = 7, fat = 5, fruit = 1, dairy = 1, veggies = 0;
