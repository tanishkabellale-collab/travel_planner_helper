# Media & Data Credits — Travelerly

Every third-party image, map source, and open dataset used in Travelerly is logged here with its original file/source page, author, and licence.

## Landmark Photographs (`public/images/`)

| Local File | Subject | Author | Licence | Source Page |
| --- | --- | --- | --- | --- |
| `public/images/aga-khan-palace.webp` | Aga Khan Palace, Pune (converted from `File:Pune Palace.jpg`) | Khushroo Cooper | CC BY-SA 2.0 | https://commons.wikimedia.org/wiki/File:Pune_Palace.jpg |
| `public/images/shaniwar-wada.webp` | Shaniwar Wada, Pune (converted from `File:Shaniwar Wada, Poone 01.jpg`) | Pragya Sharan | CC BY-SA 4.0 | https://commons.wikimedia.org/wiki/File:Shaniwar_Wada,_Poone_01.jpg |

*Note:* Both photos were downloaded via the official Wikimedia Commons API (`https://commons.wikimedia.org/w/api.php`) and resized/converted to WebP using `sharp`. API sample responses are saved in `docs/samples/`.

## Original SVG Artwork

All state theme illustrations (dunes, Hawa Mahal silhouette, walking camel, Western Ghats hill forts, drifting monsoon clouds, Kerala backwaters, palms, gliding houseboat, Himachal snow peaks, snowfall), compass logo, palace line art, route path, vehicle icon, empty-state artwork, and demo place placeholders are original inline SVGs created for Travelerly (MIT / project-owned).

## Map Tiles & Geospatial Data

- **Base Map:** [OpenFreeMap](https://openfreemap.org) Liberty style (`https://tiles.openfreemap.org/styles/liberty`) — `OpenFreeMap © OpenMapTiles · Data from OpenStreetMap`
- **Imported Places (Phase 3):** © OpenStreetMap contributors, available under the Open Database Licence (ODbL).

## Skills & Design References

- **unslop** design audit & redesign skill by Damir Sokolovsky ([@heydamir](https://x.com/heydamir), https://github.com/heydamir/unslop) — **CC BY 4.0**. Copied into `.agents/skills/unslop/`.

## Open-Source Dependencies (Checked Licences)

- `next`, `react`, `react-dom`, `animejs` (4.5.0), `motion`, `zod`, `clsx`, `tailwind-merge`, `class-variance-authority`, `@radix-ui/*`, `@supabase/supabase-js`, `@supabase/ssr`: MIT
- `lucide-react`: ISC
- `maplibre-gl`: BSD-3-Clause
- `sharp`: Apache-2.0
