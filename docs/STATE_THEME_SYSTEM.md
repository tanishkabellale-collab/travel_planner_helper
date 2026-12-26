# Safar Go — State Theme System & Visual Assets

> **Status:** Active Multi-State Foundation (Maharashtra Default + Assam Live Visual Identity)  
> **Default & First Demo State:** **Maharashtra** (`maharashtra`) — *never* default to Rajasthan.

---

## 1. Architecture: Shared Chrome (80–85%) + State Layer (15–20%)

Safar Go uses **one CSS design-token architecture** rooted in `src/app/globals.css`. Switching state sets a top-level `data-state="<slug>"` attribute (URL-persisted or context-backed) that overrides only state-scoped CSS custom properties while leaving base surfaces, typography, spacing, borders, and semantic status colors (`success`, `danger`, `warning`) untouched.

| Layer                                       | Responsibility                                                                                                                                                                                                                                           | Stability                       |
| ------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------- |
| **Shared Core Tokens (80–85%)**             | `--surface` (`#fafafa`), `--surface-elevated` (`#ffffff`), `--text-primary` (`#111111`), `--text-muted`, `--border-subtle` (`#e4e4e7`), `Manrope` + `JetBrains Mono`, 8pt spacing, card/button/modal geometry, `My Trip`, `Help Now`, Trust Score badges | Constant across all states      |
| **State Accent & Heritage Tokens (15–20%)** | `--state-accent`, `--state-accent-hover`, `--state-accent-soft`, `--state-earth`, `--state-cream`, `--state-motif` (subtle SVG border/pattern opacity `<= 8%`), hero image, destination stories, state-curated picks                                     | Swaps cleanly by selected state |

### Existing CSS Conflict Note

`src/app/globals.css` currently hardcodes `--accent: #ea580c` and `--navy-brand: #111111` (and earlier Feature #1–#6 components rely on `bg-accent`, `text-accent`, `bg-navy-brand`). To preserve all working features:

- Map `--accent` inside `[data-state="maharashtra"]` (default) cleanly so existing feature pages retain high contrast (`>= 4.5:1` for white text on primary buttons).
- Keep `--navy-brand` as `#111111` across states so monochrome contrast stays clean everywhere.

---

## 2. Six Approved State Identities

| State                       | Primary Heritage & Landscape Direction                                                                                  | Approved Palette Direction                                                                                                                | Subtle Motif                                                     | Hackathon Priority                                     |
| --------------------------- | ----------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------- | ------------------------------------------------------ |
| **Maharashtra** _(Default)_ | Chhatrapati Shivaji Maharaj's legacy, historic hill forts (`Raigad`, `Rajgad`, `Shivneri`, `Sinhagad`), Sahyadri ridges | Saffron, earthy brown, cream, muted forest green                                                                                          | Minimalist **Warli-inspired** geometric linework                 | **#1 (Default Hero & First Demo State)**               |
| **Kerala**                  | Backwaters, coastal greenery                                                                                            | Deep green, cream, muted gold                                                                                                             | Subtle palm / boat-oar border stroke                             | Supported State #2                                     |
| **Uttar Pradesh**           | Heritage architecture, monumental stonework                                                                             | Ivory, maroon, muted gold                                                                                                                 | Subtle sandstone arch geometry                                   | Supported State #3                                     |
| **Assam**                   | Brahmaputra river landscapes, Majuli river island, Gamosa weaving, biodiversity & tea valleys                           | Deep river teal (`#0F3D3E`), Bihu vermilion (`#C63A2E`), soft ivory (`#FAF7F0`), natural bamboo (`#C8B07D`), muted water blue (`#4A7C89`) | Gentle flowing river waves & Phulam **Gamosa** woven border trim | **Supported State #2 (Live Theme via `?state=assam`)** |
| **Rajasthan**               | Desert landscapes, royal fort architecture                                                                              | Terracotta, sand, maroon, muted gold                                                                                                      | Subtle stepwell / lattice trim                                   | Supported State #5                                     |
| **Himachal Pradesh**        | Alpine mountains, pine forests                                                                                          | Forest green, snow white, charcoal                                                                                                        | Minimal contour / pine ridge divider                             | Supported State #6                                     |

---

## 3. Maharashtra Hero & Historical Integrity Rules

- **Primary Hero Heading:** `"Explore the land of Swarajya."`
- **Visual Focus:** **Raigad Fort** and the **Sahyadri** mountain landscape.
- **Tribute Guidelines:**
  - Honor **Chhatrapati Shivaji Maharaj** authentically through fort architecture, administrative history, hill-fort engineering, and verified destination stories.
  - **Never** turn Chhatrapati Shivaji Maharaj into a cartoonish or decorative mascot.
- **Featured Maharashtra Destinations:**
  - **Raigad Fort** (capital of the Maratha Hindavi Swarajya; Takmak Tok, Balekilla, Nagarkhana — verify historical specifics before publishing)
  - **Rajgad Fort** (former capital prior to Raigad; Padmavati, Suvela, and Sanjivani Machis)
  - **Shivneri Fort** (birthplace of Chhatrapati Shivaji Maharaj near Junnar; seven-gate defense)
  - **Sinhagad Fort** (historic hilltop fort near Pune overlooking the Sahyadri ranges)
- **Image Integrity Rule:** **Never** label or display an unrelated fort photograph/illustration as Raigad, Rajgad, Shivneri, or Sinhagad. Every image must have verified provenance and exact alt text / caption matching the depicted monument.

---

## 4. Visual Asset Inventory & Missing Assets Audit

Inspected `public/` via `git ls-files public/`:

| Asset Path                                                                 | Status in Repo | Purpose / Requirement                                                                    |
| -------------------------------------------------------------------------- | -------------- | ---------------------------------------------------------------------------------------- |
| `public/images/safar-go-logo.png`                                          | **Present**    | Safar Go brand logo used in `BrandLogo.tsx` and app icon                                 |
| `public/images/states/maharashtra-raigad.webp` _(or `.png`/`.jpg`)_        | **Missing**    | Verified Raigad Fort + Sahyadri landscape hero asset                                     |
| `public/images/destinations/rajgad.webp`, `shivneri.webp`, `sinhagad.webp` | **Missing**    | Verified destination cards for `Explore Forts`                                           |
| `public/images/states/kerala-backwaters.*`                                 | **Missing**    | Kerala hero illustration/photo (note: prior `generate_image` attempt hit HTTP `503`)     |
| `public/images/states/uttar-pradesh-heritage.*`                            | **Missing**    | UP hero illustration/photo (prior `generate_image` attempt hit HTTP `503`)               |
| `public/images/states/assam-tea.*`                                         | **Missing**    | Assam hero illustration/photo (prior `generate_image` attempt hit HTTP `503`)            |
| `public/images/states/rajasthan-desert.*`                                  | **Missing**    | Rajasthan hero illustration/photo (prior `generate_image` attempt hit HTTP `503`)        |
| `public/images/states/himachal-alpine.*`                                   | **Missing**    | Himachal Pradesh hero illustration/photo (prior `generate_image` attempt hit HTTP `503`) |
| `src/components/maps/IndiaStatesMap.tsx` _(SVG)_                           | **Missing**    | Interactive India vector map highlighting all 6 supported states                         |

### Open Asset & Design Decisions

1. **Verified Photography vs. Editorial Illustrations:** Confirm whether Raigad, Rajgad, Shivneri, and Sinhagad should use properly attributed public-domain/Wikimedia Commons photographs (guaranteeing architectural accuracy) while the 5 remaining states use commissioned/generated editorial illustrations or verified photos.
2. **Contrast Validation on Accent Tokens:** Confirm exact hex values for each state's `--state-accent` (for example `#C2410C` / `#B45309` saffron on cream `#FFFBF2` for Maharashtra) so white button labels pass WCAG AA (`>= 4.5:1`) across every state.
3. **Existing Features + State Theme Scoping:** Confirm whether feature pages (`/connectivity`, `/features/powermap`, `/features/verified-care`, `/features/menulens`, `/features/localpicks`) automatically inherit `--state-accent` from the active state header selector or keep neutral orange (`#EA580C`) until state filtering is added to their datasets.
