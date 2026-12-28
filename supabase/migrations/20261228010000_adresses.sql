-- Carnet d'adresses : chaque client ne voit et ne change que les siennes.
create table public.adresses (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  cree timestamptz not null default now(),
  nom text not null check (length(nom) between 1 and 80),
  rue text not null check (length(rue) between 1 and 120),
  cp text not null check (length(cp) between 1 and 12),
  ville text not null check (length(ville) between 1 and 80),
  pays text not null check (pays in ('BE', 'FR', 'LU', 'NL')),
  tel text not null default '' check (length(tel) <= 30),
  defaut boolean not null default false
);
create index adresses_user on public.adresses (user_id, cree);
create unique index adresses_defaut on public.adresses (user_id) where defaut;

create function public.limite_adresses() returns trigger language plpgsql security definer set search_path = '' as
$$ begin if (select count(*) from public.adresses where user_id = new.user_id) >= 10 then raise exception 'trop d''adresses'; end if; return new; end $$;
create trigger limite_adresses before insert on public.adresses for each row execute function public.limite_adresses();
revoke all on function public.limite_adresses() from public, anon, authenticated;

alter table public.adresses enable row level security;
create policy "chacun gère ses adresses" on public.adresses for all to authenticated using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
revoke all on public.adresses from anon, authenticated;
grant select, delete on public.adresses to authenticated;
grant insert (nom, rue, cp, ville, pays, tel, defaut), update (nom, rue, cp, ville, pays, tel, defaut) on public.adresses to authenticated;
grant all on public.adresses to service_role;
