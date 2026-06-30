-- =====================================================================
--  Chako Dressing — schéma Supabase (PostgreSQL)
--  À coller dans : Supabase Dashboard > SQL Editor > New query > Run
--  Couvre : profils, garde-robe, tenues, historique, Row Level Security,
--  et le bucket Storage pour les photos de vêtements.
-- =====================================================================

-- ----- Types énumérés -------------------------------------------------
create type clothing_category as enum ('haut', 'bas', 'chaussure', 'outer', 'accessoire');
create type occasion_type    as enum ('travail', 'casual', 'soiree', 'sport');

-- ----- 1. PROFIL (1 ligne par utilisateur, lié à auth.users) ----------
create table public.profiles (
  id          uuid primary key references auth.users (id) on delete cascade,
  display_name text,
  taille_cm   integer,
  poids_kg    integer,
  morphologie char(1),               -- 'V' | 'A' | 'H' | 'O' | 'X'
  carnation   text,                  -- 'light' | 'medium' | 'tan' | 'deep'
  genre       text,                  -- 'femme' | 'homme' | 'neutre'
  styles      text[] default '{}',   -- ['casual','classique',...]
  created_at  timestamptz default now(),
  updated_at  timestamptz default now()
);

-- ----- 2. VÊTEMENTS (la garde-robe) ----------------------------------
create table public.garments (
  id            uuid primary key default gen_random_uuid(),
  user_id       uuid not null references auth.users (id) on delete cascade,
  name          text not null,
  category      clothing_category not null,
  -- métadonnées détectées (TensorFlow.js / Vision) puis corrigeables :
  detected_type text,                       -- ex. 'running shoe' renvoyé par MobileNet
  color_name    text,                       -- 'bleu', 'noir'...
  color_hex     text,                       -- '#3E5C86'
  color_family  text,                       -- 'neutre','bleu','rouge'...
  warmth        smallint default 1,         -- 0 léger · 1 mi-saison · 2 chaud
  styles        text[] default '{}',
  occasions     occasion_type[] default '{}',
  image_path    text,                       -- chemin dans le bucket Storage
  is_clean      boolean default true,       -- disponibilité (propre / au linge)
  worn_count    integer default 0,
  created_at    timestamptz default now()
);
create index on public.garments (user_id);
create index on public.garments (user_id, is_clean);

-- ----- 3. TENUES SAUVEGARDÉES / LIKÉES -------------------------------
create table public.outfits (
  id          uuid primary key default gen_random_uuid(),
  user_id     uuid not null references auth.users (id) on delete cascade,
  garment_ids uuid[] not null,              -- pièces composant la tenue
  occasion    occasion_type,
  liked       boolean default false,
  created_at  timestamptz default now()
);
create index on public.outfits (user_id);

-- ----- 4. HISTORIQUE DES TENUES PORTÉES ------------------------------
create table public.wear_history (
  id          uuid primary key default gen_random_uuid(),
  user_id     uuid not null references auth.users (id) on delete cascade,
  garment_ids uuid[] not null,
  occasion    occasion_type,
  weather_temp numeric,
  worn_on     date default current_date,
  created_at  timestamptz default now()
);
create index on public.wear_history (user_id, worn_on);

-- =====================================================================
--  ROW LEVEL SECURITY — chaque utilisateur ne voit que ses données
-- =====================================================================
alter table public.profiles     enable row level security;
alter table public.garments     enable row level security;
alter table public.outfits      enable row level security;
alter table public.wear_history enable row level security;

-- Politique générique "owner only" pour chaque table
create policy "own profile"  on public.profiles
  for all using (auth.uid() = id) with check (auth.uid() = id);

create policy "own garments" on public.garments
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

create policy "own outfits"  on public.outfits
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

create policy "own history"  on public.wear_history
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

-- =====================================================================
--  Création auto du profil à l'inscription
-- =====================================================================
create or replace function public.handle_new_user()
returns trigger language plpgsql security definer as $$
begin
  insert into public.profiles (id, display_name)
  values (new.id, new.email);
  return new;
end; $$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- =====================================================================
--  STORAGE — bucket privé pour les photos de vêtements
--  (À créer aussi dans Dashboard > Storage > New bucket "garments", privé)
--  Les fichiers sont rangés par dossier = user_id ; RLS ci-dessous.
-- =====================================================================
insert into storage.buckets (id, name, public)
values ('garments', 'garments', false)
on conflict (id) do nothing;

create policy "read own garment images" on storage.objects
  for select using (bucket_id = 'garments' and auth.uid()::text = (storage.foldername(name))[1]);

create policy "upload own garment images" on storage.objects
  for insert with check (bucket_id = 'garments' and auth.uid()::text = (storage.foldername(name))[1]);

create policy "delete own garment images" on storage.objects
  for delete using (bucket_id = 'garments' and auth.uid()::text = (storage.foldername(name))[1]);
