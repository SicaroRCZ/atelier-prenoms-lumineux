-- Moment où le récapitulatif a été envoyé : il ne part qu'une seule fois par commande.
alter table public.commandes add column courriel timestamptz;
