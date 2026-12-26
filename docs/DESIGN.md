# Travelerly — Design Direction & Unslop Audit (`redesign` branch)

*Follows the **unslop** skill by Damir Sokolovsky ([@heydamir](https://x.com/heydamir)), CC BY 4.0.*

## 1. Unslop Audit of Previous Home (`main` @ `ba41c83`)

Findings from inspecting `before-home-1440.png` and source components:
- **Heavy sidebar on Home:** `src/components/app-shell.tsx` locked the 240px maroon sidebar onto `/`, stealing horizontal room and framing a public landing page like a back-office tool.
- **Two animation toggles:** Both `app-shell.tsx` (pause icon button) and `home-journey-client.tsx` (`Animations: On` pill) exposed duplicate toggles for the exact same state.
- **Developer text in demo banner:** Top banner mentioned `server memory` and `.env.local` — internal engineering copy shown to end users.
- **Flat shape art & floating rectangles:** `src/components/state-theme-art.tsx` drew flat polygons with floating rectangle blocks on hills that looked unfinished and sat inside an empty beige strip.
- **Dead vertical emptiness & broken flow:** The hero ended with a large empty band containing only sparse arch linework; the `"Try themes below"` CTA pointed down when the theme picker sat above the stops.
- **Static route marker:** On desktop/initial render the SVG vehicle did not travel noticeably along the journey.
- **Inconsistent pill overload & mismatched radii:** Buttons, chips, badges, and pills mixed weights (`700` on body labels) and bordered boxes competed for attention.
- **No focal moment:** Flat chrome everywhere — no rich atmospheric scene anchoring India / Maharashtra.

*Assessment:* **Heavy structural slop** on the Home experience. Full Dusk redesign justified while keeping the data layer, trust rules, routes, and fonts (`Cormorant Garamond` + `Mukta`).

## 2. Five-Line Direction (unslop)

- **Product:** Verified, source-backed local travel facts for India (Pune launch) so interstate, solo, women, disabled, and foreign travellers can check doctors, WiFi, charging, and access before they go.
- **Character:** Calm, grounded, nocturnal-warm, honest.
- **World:** Western Ghats at dusk — monsoon mist over dark basalt ridges, warm low saffron sun on the horizon, quiet glass instruments over twilight.
- **Moments:** (1) A real WebGL **3D Western Ghats & Sahyadri hill-fort terrain** behind the entire Home page that drifts softly as you scroll, paired with a single crisp saffron-lit glass card showing one real Pune record. (2) Four clean feature cards anchored by real photography/icons.
- **Signature:** Every fact carries an inline trust line (`status dot + word + source + date`) — never a hidden badge, never a fake metric.

## 3. Dusk Design System Tokens (All Pages)

| Token | Value | Role |
| --- | --- | --- |
| `--bg` | `#0E1116` | Page background (tinted dusk charcoal) |
| `--surface` | `#171C24` | Cards, panels, glass base |
| `--surface-raised` | `#1F2631` | Active rows, inputs, dropdown menus |
| `--hairline` | `rgba(244, 239, 230, 0.10)` | Quiet 1px borders |
| `--text` | `#F4EFE6` | Primary warm off-white ink (`~15.6:1` on `#0E1116`) |
| `--muted` | `#A8B0BC` | Secondary/meta ink (`~8.2:1` on `#0E1116`, `~7.0:1` on `#171C24`) |
| `--accent` | `#E2A83B` | Saffron-gold (primary highlights, selection, focus ring; `#0E1116` text on accent = `~9.1:1`) |
| `--emergency` | `#C0392B` | Emergency red (`112` / `181` / `1363` / `139` only) |
| `--verified` | `#4CC38A` | Verified fact indicator |
| `--pending` | `#E2A83B` | Needs verification indicator |
| `--unknown` | `#7F8896` | Unknown indicator |

- **Per-state theme overrides (sky, terrain, and one accent only):**
  - Maharashtra (built first): saffron-gold `#E2A83B`, Western Ghats dusk mist
  - Rajasthan (after screenshot OK): sandstone amber `#D98C3F`, desert dunes
  - Kerala (after screenshot OK): backwater sage `#56B48F`, calm water
  - Himachal (after screenshot OK): glacier blue `#7BB4D6`, snow peaks
- **Typography:**
  - Display: `Cormorant Garamond` (weights `500`, `600`, tight `-0.02em` tracking on hero)
  - Body / UI: `Mukta` (weights `400`, `500`, `600`; `16px` minimum body; `tabular-nums` for figures & phones)
- **Geometry & Rhythm:**
  - Content max-width: `1200px`
  - Section vertical rhythm: `96px` desktop, `56px` phone
  - Card radius: `16px`; Control radius: `10px`; Filter chips: `9999px`
- **Navigation:**
  - **Home (`/`):** No sidebar. Floating glass top bar with logo, concise dropdown links, single **Animation On/Off** switch, tiny **"Demo data"** pill, and **Emergency** quick link; compact bottom bar on phones (`<768px`).
  - **App pages (`/explore`, `/admin`, etc.):** Slim collapsible sidebar reusing exact Dusk tokens and components.

## 4. 3D Scene Spec (Maharashtra First)

- Fixed full-viewport WebGL canvas (`<canvas>`) rendered with `three` + `@react-three/fiber` + `@react-three/drei` (loaded dynamically *after* first text paint).
- **Maharashtra geometry:** Layered noise-displaced basalt mountain meshes (Western Ghats ridges), simple low-poly hilltop fort (bastions, rampart wall, gate), drifting translucent cloud layers, warm low saffron sun disc & hemisphere/directional lighting, atmospheric dusk fog, gradient sky dome.
- **Scroll & Parallax:** Native window scroll updates camera position smoothly along a Catmull-Rom spline (one viewpoint per section) without locking or hijacking scroll. Subtle mouse parallax dampened via lerp.
- **Performance & Fallback:** `dpr={[1, 1.5]}`, reduced mesh segments on mobile viewports (`<768px`), pauses rendering when tab is hidden (`frameloop="never"` when hidden/off), graceful CSS dusk poster image/gradient fallback when WebGL is unavailable, `prefers-reduced-motion` is active, or the animation switch is off.
- **Contrast:** Dark radial/vertical vignette overlay behind content guarantees `≥4.5:1` contrast over every scroll position.
