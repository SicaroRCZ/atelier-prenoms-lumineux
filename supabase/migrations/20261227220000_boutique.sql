-- Boutique : réglages publics, administrateurs et commandes.
create table public.reglages (id int primary key default 1 check (id = 1), data jsonb not null default '{}'::jsonb);
insert into public.reglages (id) values (1);
create table public.admins (user_id uuid primary key references auth.users (id) on delete cascade);

create sequence public.commande_numero start 1001;
create table public.commandes (
  id uuid primary key default gen_random_uuid(),
  numero int not null unique default nextval('public.commande_numero'),
  user_id uuid references auth.users (id) on delete set null,
  cree timestamptz not null default now(),
  paye timestamptz,
  statut text not null default 'attente' check (statut in ('attente', 'payee', 'fabrication', 'expediee', 'terminee', 'annulee', 'remboursee')),
  email text not null,
  contact jsonb not null,
  design jsonb not null,
  vue text not null default '' check (length(vue) < 200000),
  detail jsonb not null,
  port_centimes int not null check (port_centimes >= 0),
  total_centimes int not null check (total_centimes > 0),
  suivi text not null default '',
  accepte timestamptz not null default now(),
  session text unique,
  paiement text
);
create index commandes_user on public.commandes (user_id, cree desc);
create index commandes_statut on public.commandes (statut, cree desc);

create function public.est_admin() returns boolean language sql stable security definer set search_path = '' as
$$ select exists (select 1 from public.admins where user_id = (select auth.uid())) $$;
revoke all on function public.est_admin() from public;
grant execute on function public.est_admin() to authenticated;

alter table public.reglages enable row level security;
alter table public.admins enable row level security;
alter table public.commandes enable row level security;

create policy "tout le monde lit les réglages" on public.reglages for select to anon, authenticated using (true);
create policy "l'admin change les réglages" on public.reglages for update to authenticated using ((select public.est_admin())) with check ((select public.est_admin()));
create policy "chacun voit s'il est admin" on public.admins for select to authenticated using (user_id = (select auth.uid()));
create policy "chacun lit ses commandes, l'admin les lit toutes" on public.commandes for select to authenticated using (user_id = (select auth.uid()) or (select public.est_admin()));
create policy "l'admin suit les commandes" on public.commandes for update to authenticated using ((select public.est_admin())) with check ((select public.est_admin()));

-- Le navigateur ne crée jamais de commande et ne touche ni au prix ni au paiement : seules les fonctions du serveur le font.
revoke all on public.reglages, public.admins, public.commandes from anon, authenticated;
revoke all on sequence public.commande_numero from anon, authenticated;
grant select on public.reglages to anon, authenticated;
grant update (data) on public.reglages to authenticated;
grant select on public.admins, public.commandes to authenticated;
grant update (statut, suivi) on public.commandes to authenticated;
grant all on public.reglages, public.admins, public.commandes to service_role;
grant usage on sequence public.commande_numero to service_role;
