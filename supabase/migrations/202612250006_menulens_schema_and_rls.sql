-- ============================================================================
-- Phase 4 (Feature #5 — MenuLens) Migration 006:
-- menulens_-prefixed Tables, Relationships, Constraints, Indexes,
-- Read-Only Public RLS & Grants (Adapted from menu_lens/schema_and_seed.sql)
-- ============================================================================

-- ----------------------------------------------------------------------------
-- Table: public.menulens_allergens
-- Reference taxonomy: FSSAI packaged-food categories + sesame/mustard additions.
-- ----------------------------------------------------------------------------
create table if not exists public.menulens_allergens (
  code text primary key check (char_length(trim(code)) > 0),
  label text not null check (char_length(trim(label)) > 0),
  taxonomy text not null check (taxonomy in ('fssai_reference', 'app_addition')),
  is_published boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_menulens_allergens_published_taxonomy
  on public.menulens_allergens (is_published, taxonomy);

drop trigger if exists trg_menulens_allergens_updated_at on public.menulens_allergens;
create trigger trg_menulens_allergens_updated_at
  before update on public.menulens_allergens
  for each row
  execute function public.set_updated_at();

-- ----------------------------------------------------------------------------
-- Table: public.menulens_ingredients
-- ----------------------------------------------------------------------------
create table if not exists public.menulens_ingredients (
  id integer primary key check (id > 0),
  slug text not null unique check (char_length(trim(slug)) > 0),
  name text not null unique check (char_length(trim(name)) > 0),
  diet_group text not null check (
    diet_group in (
      'plant_or_other',
      'dairy',
      'meat',
      'fish',
      'shellfish',
      'egg',
      'honey',
      'onion',
      'garlic',
      'root_vegetable'
    )
  ),
  is_demo boolean not null default true,
  is_published boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_menulens_ingredients_published_group
  on public.menulens_ingredients (is_published, diet_group);

drop trigger if exists trg_menulens_ingredients_updated_at on public.menulens_ingredients;
create trigger trg_menulens_ingredients_updated_at
  before update on public.menulens_ingredients
  for each row
  execute function public.set_updated_at();

-- ----------------------------------------------------------------------------
-- Table: public.menulens_ingredient_allergens
-- ----------------------------------------------------------------------------
create table if not exists public.menulens_ingredient_allergens (
  ingredient_id integer not null references public.menulens_ingredients(id) on delete cascade,
  allergen_code text not null references public.menulens_allergens(code) on delete cascade,
  is_published boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  primary key (ingredient_id, allergen_code)
);

create index if not exists idx_menulens_ingredient_allergens_code
  on public.menulens_ingredient_allergens (allergen_code);

drop trigger if exists trg_menulens_ingredient_allergens_updated_at on public.menulens_ingredient_allergens;
create trigger trg_menulens_ingredient_allergens_updated_at
  before update on public.menulens_ingredient_allergens
  for each row
  execute function public.set_updated_at();

-- ----------------------------------------------------------------------------
-- Table: public.menulens_dishes
-- ----------------------------------------------------------------------------
create table if not exists public.menulens_dishes (
  id integer primary key check (id > 0),
  slug text not null unique check (char_length(trim(slug)) > 0),
  name text not null check (char_length(trim(name)) > 0),
  name_mr text not null check (char_length(trim(name_mr)) > 0),
  description text not null default '',
  region text not null check (char_length(trim(region)) > 0),
  spice_estimate text not null check (
    spice_estimate in ('mild', 'mild-medium', 'medium', 'medium-hot', 'hot')
  ),
  is_demo boolean not null default true,
  is_published boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_menulens_dishes_published_region
  on public.menulens_dishes (is_published, region);

drop trigger if exists trg_menulens_dishes_updated_at on public.menulens_dishes;
create trigger trg_menulens_dishes_updated_at
  before update on public.menulens_dishes
  for each row
  execute function public.set_updated_at();

-- ----------------------------------------------------------------------------
-- Table: public.menulens_dish_ingredients
-- Preserves typical vs optional ingredient roles.
-- ----------------------------------------------------------------------------
create table if not exists public.menulens_dish_ingredients (
  dish_id integer not null references public.menulens_dishes(id) on delete cascade,
  ingredient_id integer not null references public.menulens_ingredients(id) on delete cascade,
  role text not null check (role in ('typical', 'optional')),
  is_published boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  primary key (dish_id, ingredient_id)
);

create index if not exists idx_menulens_dish_ingredients_ingredient
  on public.menulens_dish_ingredients (ingredient_id);

drop trigger if exists trg_menulens_dish_ingredients_updated_at on public.menulens_dish_ingredients;
create trigger trg_menulens_dish_ingredients_updated_at
  before update on public.menulens_dish_ingredients
  for each row
  execute function public.set_updated_at();

-- ----------------------------------------------------------------------------
-- Table: public.menulens_menus
-- Fictional demo menus only; enforces fictional = true.
-- ----------------------------------------------------------------------------
create table if not exists public.menulens_menus (
  id integer primary key check (id > 0),
  slug text not null unique check (char_length(trim(slug)) > 0),
  name text not null check (char_length(trim(name)) > 0),
  scenario text not null check (char_length(trim(scenario)) > 0),
  fictional boolean not null default true check (fictional),
  is_demo boolean not null default true,
  is_published boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_menulens_menus_published
  on public.menulens_menus (is_published, id);

drop trigger if exists trg_menulens_menus_updated_at on public.menulens_menus;
create trigger trg_menulens_menus_updated_at
  before update on public.menulens_menus
  for each row
  execute function public.set_updated_at();

-- ----------------------------------------------------------------------------
-- Table: public.menulens_menu_items
-- ----------------------------------------------------------------------------
create table if not exists public.menulens_menu_items (
  id integer primary key check (id > 0),
  menu_id integer not null references public.menulens_menus(id) on delete cascade,
  dish_id integer references public.menulens_dishes(id) on delete set null,
  original_name text not null check (char_length(trim(original_name)) > 0),
  description text,
  price_inr numeric(10, 2) check (price_inr is null or price_inr >= 0),
  menu_language text not null check (menu_language in ('en', 'mr', 'hi')),
  match_status text not null check (match_status in ('confirmed', 'uncertain', 'unmatched')),
  halal_statement text,
  halal_certification_stated boolean not null default false,
  is_demo boolean not null default true,
  is_published boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_menulens_menu_items_menu
  on public.menulens_menu_items (menu_id, id);

create index if not exists idx_menulens_menu_items_dish
  on public.menulens_menu_items (dish_id);

drop trigger if exists trg_menulens_menu_items_updated_at on public.menulens_menu_items;
create trigger trg_menulens_menu_items_updated_at
  before update on public.menulens_menu_items
  for each row
  execute function public.set_updated_at();

-- ----------------------------------------------------------------------------
-- Table: public.menulens_item_evidence
-- Explicit deterministic PK so repeatable upserts never duplicate evidence rows.
-- Preserves stated_on_menu, typical_recipe, and unknown provenance separation.
-- ----------------------------------------------------------------------------
create table if not exists public.menulens_item_evidence (
  id integer primary key check (id > 0),
  item_id integer not null references public.menulens_menu_items(id) on delete cascade,
  ingredient_id integer references public.menulens_ingredients(id) on delete set null,
  allergen_code text references public.menulens_allergens(code) on delete set null,
  source text not null check (source in ('stated_on_menu', 'typical_recipe', 'unknown')),
  supporting_text text,
  is_demo boolean not null default true,
  is_published boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (ingredient_id is not null or allergen_code is not null),
  check (source <> 'stated_on_menu' or (supporting_text is not null and char_length(trim(supporting_text)) > 0))
);

create index if not exists idx_menulens_item_evidence_item_source
  on public.menulens_item_evidence (item_id, source);

create index if not exists idx_menulens_item_evidence_allergen
  on public.menulens_item_evidence (allergen_code);

drop trigger if exists trg_menulens_item_evidence_updated_at on public.menulens_item_evidence;
create trigger trg_menulens_item_evidence_updated_at
  before update on public.menulens_item_evidence
  for each row
  execute function public.set_updated_at();

-- ----------------------------------------------------------------------------
-- Table: public.menulens_staff_phrases
-- All 20 seeded phrases preserve review_status = 'pending' until native review.
-- ----------------------------------------------------------------------------
create table if not exists public.menulens_staff_phrases (
  id integer primary key check (id > 0),
  english text not null check (char_length(trim(english)) > 0),
  hindi text not null check (char_length(trim(hindi)) > 0),
  marathi text not null check (char_length(trim(marathi)) > 0),
  review_status text not null default 'pending' check (review_status in ('pending', 'approved', 'rejected')),
  is_demo boolean not null default true,
  is_published boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_menulens_staff_phrases_published_status
  on public.menulens_staff_phrases (is_published, review_status);

drop trigger if exists trg_menulens_staff_phrases_updated_at on public.menulens_staff_phrases;
create trigger trg_menulens_staff_phrases_updated_at
  before update on public.menulens_staff_phrases
  for each row
  execute function public.set_updated_at();

-- ----------------------------------------------------------------------------
-- Table: public.menulens_diet_rules
-- ----------------------------------------------------------------------------
create table if not exists public.menulens_diet_rules (
  code text primary key check (char_length(trim(code)) > 0),
  description text not null check (char_length(trim(description)) > 0),
  groups_excluded text[] not null default '{}',
  is_published boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

drop trigger if exists trg_menulens_diet_rules_updated_at on public.menulens_diet_rules;
create trigger trg_menulens_diet_rules_updated_at
  before update on public.menulens_diet_rules
  for each row
  execute function public.set_updated_at();

-- ----------------------------------------------------------------------------
-- Row Level Security (RLS) & Read-Only Public Grants
-- Never stores user photos or personal allergy profiles.
-- ----------------------------------------------------------------------------
alter table public.menulens_allergens enable row level security;
alter table public.menulens_ingredients enable row level security;
alter table public.menulens_ingredient_allergens enable row level security;
alter table public.menulens_dishes enable row level security;
alter table public.menulens_dish_ingredients enable row level security;
alter table public.menulens_menus enable row level security;
alter table public.menulens_menu_items enable row level security;
alter table public.menulens_item_evidence enable row level security;
alter table public.menulens_staff_phrases enable row level security;
alter table public.menulens_diet_rules enable row level security;

grant usage on schema public to anon, authenticated;

revoke all on public.menulens_allergens from anon, authenticated;
revoke all on public.menulens_ingredients from anon, authenticated;
revoke all on public.menulens_ingredient_allergens from anon, authenticated;
revoke all on public.menulens_dishes from anon, authenticated;
revoke all on public.menulens_dish_ingredients from anon, authenticated;
revoke all on public.menulens_menus from anon, authenticated;
revoke all on public.menulens_menu_items from anon, authenticated;
revoke all on public.menulens_item_evidence from anon, authenticated;
revoke all on public.menulens_staff_phrases from anon, authenticated;
revoke all on public.menulens_diet_rules from anon, authenticated;

grant select on public.menulens_allergens to anon, authenticated;
grant select on public.menulens_ingredients to anon, authenticated;
grant select on public.menulens_ingredient_allergens to anon, authenticated;
grant select on public.menulens_dishes to anon, authenticated;
grant select on public.menulens_dish_ingredients to anon, authenticated;
grant select on public.menulens_menus to anon, authenticated;
grant select on public.menulens_menu_items to anon, authenticated;
grant select on public.menulens_item_evidence to anon, authenticated;
grant select on public.menulens_staff_phrases to anon, authenticated;
grant select on public.menulens_diet_rules to anon, authenticated;

-- Public read policies (published rows only)
drop policy if exists "Public can read published menulens allergens" on public.menulens_allergens;
create policy "Public can read published menulens allergens"
  on public.menulens_allergens for select to anon, authenticated
  using (is_published = true);

drop policy if exists "Public can read published menulens ingredients" on public.menulens_ingredients;
create policy "Public can read published menulens ingredients"
  on public.menulens_ingredients for select to anon, authenticated
  using (is_published = true);

drop policy if exists "Public can read published menulens ingredient allergens" on public.menulens_ingredient_allergens;
create policy "Public can read published menulens ingredient allergens"
  on public.menulens_ingredient_allergens for select to anon, authenticated
  using (is_published = true);

drop policy if exists "Public can read published menulens dishes" on public.menulens_dishes;
create policy "Public can read published menulens dishes"
  on public.menulens_dishes for select to anon, authenticated
  using (is_published = true);

drop policy if exists "Public can read published menulens dish ingredients" on public.menulens_dish_ingredients;
create policy "Public can read published menulens dish ingredients"
  on public.menulens_dish_ingredients for select to anon, authenticated
  using (is_published = true);

drop policy if exists "Public can read published menulens menus" on public.menulens_menus;
create policy "Public can read published menulens menus"
  on public.menulens_menus for select to anon, authenticated
  using (is_published = true);

drop policy if exists "Public can read published menulens menu items" on public.menulens_menu_items;
create policy "Public can read published menulens menu items"
  on public.menulens_menu_items for select to anon, authenticated
  using (is_published = true);

drop policy if exists "Public can read published menulens item evidence" on public.menulens_item_evidence;
create policy "Public can read published menulens item evidence"
  on public.menulens_item_evidence for select to anon, authenticated
  using (is_published = true);

drop policy if exists "Public can read published menulens staff phrases" on public.menulens_staff_phrases;
create policy "Public can read published menulens staff phrases"
  on public.menulens_staff_phrases for select to anon, authenticated
  using (is_published = true);

drop policy if exists "Public can read published menulens diet rules" on public.menulens_diet_rules;
create policy "Public can read published menulens diet rules"
  on public.menulens_diet_rules for select to anon, authenticated
  using (is_published = true);

-- Admin-only write policies
drop policy if exists "Admins can manage menulens allergens" on public.menulens_allergens;
create policy "Admins can manage menulens allergens"
  on public.menulens_allergens for all to authenticated
  using ((auth.jwt() -> 'app_metadata' ->> 'role') = 'admin')
  with check ((auth.jwt() -> 'app_metadata' ->> 'role') = 'admin');

drop policy if exists "Admins can manage menulens ingredients" on public.menulens_ingredients;
create policy "Admins can manage menulens ingredients"
  on public.menulens_ingredients for all to authenticated
  using ((auth.jwt() -> 'app_metadata' ->> 'role') = 'admin')
  with check ((auth.jwt() -> 'app_metadata' ->> 'role') = 'admin');

drop policy if exists "Admins can manage menulens ingredient allergens" on public.menulens_ingredient_allergens;
create policy "Admins can manage menulens ingredient allergens"
  on public.menulens_ingredient_allergens for all to authenticated
  using ((auth.jwt() -> 'app_metadata' ->> 'role') = 'admin')
  with check ((auth.jwt() -> 'app_metadata' ->> 'role') = 'admin');

drop policy if exists "Admins can manage menulens dishes" on public.menulens_dishes;
create policy "Admins can manage menulens dishes"
  on public.menulens_dishes for all to authenticated
  using ((auth.jwt() -> 'app_metadata' ->> 'role') = 'admin')
  with check ((auth.jwt() -> 'app_metadata' ->> 'role') = 'admin');

drop policy if exists "Admins can manage menulens dish ingredients" on public.menulens_dish_ingredients;
create policy "Admins can manage menulens dish ingredients"
  on public.menulens_dish_ingredients for all to authenticated
  using ((auth.jwt() -> 'app_metadata' ->> 'role') = 'admin')
  with check ((auth.jwt() -> 'app_metadata' ->> 'role') = 'admin');

drop policy if exists "Admins can manage menulens menus" on public.menulens_menus;
create policy "Admins can manage menulens menus"
  on public.menulens_menus for all to authenticated
  using ((auth.jwt() -> 'app_metadata' ->> 'role') = 'admin')
  with check ((auth.jwt() -> 'app_metadata' ->> 'role') = 'admin');

drop policy if exists "Admins can manage menulens menu items" on public.menulens_menu_items;
create policy "Admins can manage menulens menu items"
  on public.menulens_menu_items for all to authenticated
  using ((auth.jwt() -> 'app_metadata' ->> 'role') = 'admin')
  with check ((auth.jwt() -> 'app_metadata' ->> 'role') = 'admin');

drop policy if exists "Admins can manage menulens item evidence" on public.menulens_item_evidence;
create policy "Admins can manage menulens item evidence"
  on public.menulens_item_evidence for all to authenticated
  using ((auth.jwt() -> 'app_metadata' ->> 'role') = 'admin')
  with check ((auth.jwt() -> 'app_metadata' ->> 'role') = 'admin');

drop policy if exists "Admins can manage menulens staff phrases" on public.menulens_staff_phrases;
create policy "Admins can manage menulens staff phrases"
  on public.menulens_staff_phrases for all to authenticated
  using ((auth.jwt() -> 'app_metadata' ->> 'role') = 'admin')
  with check ((auth.jwt() -> 'app_metadata' ->> 'role') = 'admin');

drop policy if exists "Admins can manage menulens diet rules" on public.menulens_diet_rules;
create policy "Admins can manage menulens diet rules"
  on public.menulens_diet_rules for all to authenticated
  using ((auth.jwt() -> 'app_metadata' ->> 'role') = 'admin')
  with check ((auth.jwt() -> 'app_metadata' ->> 'role') = 'admin');
