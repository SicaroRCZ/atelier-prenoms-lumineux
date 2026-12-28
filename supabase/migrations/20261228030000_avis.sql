-- Moments d'envoi de l'avis au vendeur et de l'e-mail d'expédition.
alter table public.commandes add column avis timestamptz, add column expedie timestamptz;
