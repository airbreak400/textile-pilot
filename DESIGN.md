---
version: alpha
name: TextilePilot Control Tower
description: >-
  Operations control tower for small and mid-size textile factories in Uzbekistan.
  Industrial precision with calm executive clarity. Light cards hold deterministic
  numbers; dark slate panels hold AI explanations. Every alert ends in an action button.
  Trilingual UI (Uzbek, Russian, English).

colors:
  primary: "#4F46E5"
  primary-hover: "#4338CA"
  primary-soft: "#EEF2FF"
  on-primary: "#FFFFFF"
  background: "#F8FAFC"
  surface: "#FFFFFF"
  surface-muted: "#F1F5F9"
  command: "#020617"
  command-raised: "#0F172A"
  command-border: "#1E293B"
  ai-panel: "#0F172A"
  ai-panel-indigo: "#1E1B4B"
  ai-panel-border: "#1E293B"
  on-dark: "#F8FAFC"
  on-dark-muted: "#94A3B8"
  foreground: "#0F172A"
  text-secondary: "#475569"
  text-muted: "#64748B"
  border: "#E2E8F0"
  border-strong: "#CBD5E1"
  risk-high: "#E11D48"
  risk-high-text: "#BE123C"
  risk-high-soft: "#FFF1F2"
  risk-high-border: "#FECDD3"
  risk-medium: "#D97706"
  risk-medium-text: "#B45309"
  risk-medium-soft: "#FFFBEB"
  risk-medium-border: "#FDE68A"
  status-good: "#059669"
  status-good-text: "#047857"
  success-action: "#047857"
  status-good-soft: "#ECFDF5"
  status-good-border: "#A7F3D0"
  stage-pending: "#CBD5E1"
  chart-demand: "#4F46E5"
  chart-supply: "#CBD5E1"
  chart-inflow: "#059669"
  chart-outflow: "#94A3B8"
  chart-threshold: "#E11D48"
  focus-ring: "#A5B4FC"

typography:
  page-title:
    fontFamily: Inter
    fontSize: 20px
    fontWeight: 700
    lineHeight: 28px
    letterSpacing: -0.01em
  kpi-hero:
    fontFamily: Inter
    fontSize: 30px
    fontWeight: 700
    lineHeight: 36px
    letterSpacing: -0.02em
  section-title:
    fontFamily: Inter
    fontSize: 16px
    fontWeight: 700
    lineHeight: 24px
  card-title:
    fontFamily: Inter
    fontSize: 15px
    fontWeight: 600
    lineHeight: 22px
  body:
    fontFamily: Inter
    fontSize: 14px
    fontWeight: 400
    lineHeight: 20px
  body-strong:
    fontFamily: Inter
    fontSize: 14px
    fontWeight: 600
    lineHeight: 20px
  table:
    fontFamily: Inter
    fontSize: 13px
    fontWeight: 500
    lineHeight: 18px
  label:
    fontFamily: Inter
    fontSize: 12px
    fontWeight: 600
    lineHeight: 16px
  overline:
    fontFamily: Inter
    fontSize: 11px
    fontWeight: 600
    lineHeight: 16px
    letterSpacing: 0.06em
  mono:
    fontFamily: JetBrains Mono
    fontSize: 13px
    fontWeight: 400
    lineHeight: 20px
  mono-code:
    fontFamily: JetBrains Mono
    fontSize: 13px
    fontWeight: 600
    lineHeight: 18px

rounded:
  sm: 8px
  md: 12px
  lg: 16px
  full: 9999px

spacing:
  xxs: 4px
  xs: 8px
  sm: 12px
  md: 16px
  lg: 20px
  xl: 24px
  xxl: 32px
  page-desktop: 24px
  page-mobile: 16px
  card-padding: 20px
  sidebar-width: 256px
  header-height: 64px
  bottom-nav-height: 64px
  touch-target: 44px

components:
  button-primary:
    backgroundColor: "{colors.primary}"
    textColor: "{colors.on-primary}"
    typography: "{typography.body-strong}"
    rounded: "{rounded.md}"
    padding: 10px 16px
    height: 40px
  button-primary-hover:
    backgroundColor: "{colors.primary-hover}"
    textColor: "{colors.on-primary}"
  button-secondary:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.foreground}"
    typography: "{typography.body-strong}"
    rounded: "{rounded.md}"
    padding: 10px 16px
    height: 40px
  button-success:
    backgroundColor: "{colors.success-action}"
    textColor: "{colors.on-primary}"
    typography: "{typography.body-strong}"
    rounded: "{rounded.md}"
    padding: 10px 16px
    height: 40px
  button-danger-ghost:
    backgroundColor: "{colors.risk-high-soft}"
    textColor: "{colors.risk-high-text}"
    typography: "{typography.body-strong}"
    rounded: "{rounded.md}"
    padding: 10px 16px
  card:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.foreground}"
    rounded: "{rounded.lg}"
    padding: "{spacing.card-padding}"
  card-ai:
    backgroundColor: "{colors.ai-panel}"
    textColor: "{colors.on-dark}"
    rounded: "{rounded.lg}"
    padding: "{spacing.card-padding}"
  card-ai-indigo:
    backgroundColor: "{colors.ai-panel-indigo}"
    textColor: "{colors.on-dark}"
    rounded: "{rounded.lg}"
    padding: "{spacing.card-padding}"
  stat-tile:
    backgroundColor: "{colors.surface-muted}"
    textColor: "{colors.foreground}"
    rounded: "{rounded.md}"
    padding: 12px
  kpi-card:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.foreground}"
    typography: "{typography.kpi-hero}"
    rounded: "{rounded.lg}"
    padding: "{spacing.card-padding}"
  badge-risk-high:
    backgroundColor: "{colors.risk-high-soft}"
    textColor: "{colors.risk-high-text}"
    typography: "{typography.label}"
    rounded: "{rounded.full}"
    padding: 4px 10px
  badge-risk-medium:
    backgroundColor: "{colors.risk-medium-soft}"
    textColor: "{colors.risk-medium-text}"
    typography: "{typography.label}"
    rounded: "{rounded.full}"
    padding: 4px 10px
  badge-good:
    backgroundColor: "{colors.status-good-soft}"
    textColor: "{colors.status-good-text}"
    typography: "{typography.label}"
    rounded: "{rounded.full}"
    padding: 4px 10px
  badge-neutral:
    backgroundColor: "{colors.surface-muted}"
    textColor: "{colors.text-secondary}"
    typography: "{typography.label}"
    rounded: "{rounded.full}"
    padding: 4px 10px
  input:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.foreground}"
    typography: "{typography.body}"
    rounded: "{rounded.md}"
    padding: 10px 12px
    height: 40px
  sidebar:
    backgroundColor: "{colors.command}"
    textColor: "{colors.on-dark-muted}"
    width: "{spacing.sidebar-width}"
  nav-item-active:
    backgroundColor: "{colors.primary}"
    textColor: "{colors.on-primary}"
    typography: "{typography.body-strong}"
    rounded: "{rounded.md}"
    padding: 10px 14px
  top-header:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.foreground}"
    height: "{spacing.header-height}"
  language-switcher:
    backgroundColor: "{colors.surface-muted}"
    textColor: "{colors.text-secondary}"
    typography: "{typography.label}"
    rounded: "{rounded.md}"
    padding: 4px
  language-switcher-active:
    backgroundColor: "{colors.primary}"
    textColor: "{colors.on-primary}"
    typography: "{typography.label}"
    rounded: "{rounded.sm}"
    padding: 6px 12px
  telegram-brief:
    backgroundColor: "{colors.ai-panel}"
    textColor: "{colors.on-dark}"
    typography: "{typography.mono}"
    rounded: "{rounded.lg}"
    padding: "{spacing.card-padding}"
  alert-banner-high:
    backgroundColor: "{colors.risk-high-soft}"
    textColor: "{colors.foreground}"
    rounded: "{rounded.lg}"
    padding: 16px
  alert-banner-medium:
    backgroundColor: "{colors.risk-medium-soft}"
    textColor: "{colors.foreground}"
    rounded: "{rounded.lg}"
    padding: 16px
  badge-active:
    backgroundColor: "{colors.primary-soft}"
    textColor: "{colors.primary-hover}"
    typography: "{typography.label}"
    rounded: "{rounded.full}"
    padding: 4px 10px
  sidebar-factory-card:
    backgroundColor: "{colors.command-raised}"
    textColor: "{colors.on-dark}"
    rounded: "{rounded.md}"
    padding: 12px
  sidebar-divider:
    backgroundColor: "{colors.command-border}"
    height: 1px
  ai-inner-box:
    backgroundColor: "{colors.ai-panel-border}"
    textColor: "{colors.on-dark}"
    rounded: "{rounded.md}"
    padding: 12px
  divider:
    backgroundColor: "{colors.border}"
    height: 1px
  input-border:
    backgroundColor: "{colors.border-strong}"
    height: 1px
  alert-accent-high:
    backgroundColor: "{colors.risk-high-border}"
    width: 4px
  alert-accent-medium:
    backgroundColor: "{colors.risk-medium-border}"
    width: 4px
  alert-accent-good:
    backgroundColor: "{colors.status-good-border}"
    width: 4px
  stage-segment-done:
    backgroundColor: "{colors.status-good}"
    rounded: "{rounded.sm}"
    height: 8px
  stage-segment-active:
    backgroundColor: "{colors.primary}"
    rounded: "{rounded.sm}"
    height: 8px
  stage-segment-blocked:
    backgroundColor: "{colors.risk-high}"
    rounded: "{rounded.sm}"
    height: 8px
  stage-segment-pending:
    backgroundColor: "{colors.stage-pending}"
    rounded: "{rounded.sm}"
    height: 8px
  stage-segment-warning:
    backgroundColor: "{colors.risk-medium}"
    rounded: "{rounded.sm}"
    height: 8px
  chart-bar-demand:
    backgroundColor: "{colors.chart-demand}"
    rounded: "{rounded.sm}"
    height: 12px
  chart-bar-supply:
    backgroundColor: "{colors.chart-supply}"
    rounded: "{rounded.sm}"
    height: 8px
  chart-bar-inflow:
    backgroundColor: "{colors.chart-inflow}"
    rounded: "{rounded.sm}"
  chart-bar-outflow:
    backgroundColor: "{colors.chart-outflow}"
    rounded: "{rounded.sm}"
  chart-threshold-line:
    backgroundColor: "{colors.chart-threshold}"
    width: 1px
  focus-outline:
    backgroundColor: "{colors.focus-ring}"
    width: 2px
  bottom-nav:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.text-muted}"
    height: "{spacing.bottom-nav-height}"
---

# TextilePilot Design System

> Upload this file in Stitch under **Settings → Design System → Import DESIGN.md**. Tokens live in the YAML front matter; the sections below explain how to use them and describe all 7 screens with realistic sample data. Screen-by-screen generation prompts live in `STITCH_PROMPTS.md`.

## Overview

**Product.** TextilePilot is an AI operations control tower for small and mid-size textile factories in Uzbekistan. The demo factory is **Nurafshon Trikotaj, Namangan**: 25 specialists, 28,000 pcs/month, knitwear for export to Poland, Germany, Kazakhstan and Russia.

**Users and moments.**
- **Factory director** opens the Daily Digest at 07:30 on a 13–14" laptop. They need the 3 most important actions within 3 seconds.
- **Floor manager** walks the sewing floor with a phone in one hand. They need large touch targets, one-thumb navigation and stage status buttons they can tap without zooming.
- **Pitch audience** watches a 4-step live demo: Digest → Risk → Exchange → Advisor.

**Personality.** Industrial precision with calm executive clarity. Think air-traffic control board, not marketing dashboard. Quiet neutral surfaces, one indigo accent, and semantic color used only to mean something (risk, shortage, success).

**Four principles.**
1. **Math vs. AI is visible at a glance.** Deterministic numbers (hours, kg, USD, days of buffer) sit in **light** cards with tabular numerals. AI explanations, Telegram briefs and value-chain advice sit in **dark slate** panels (`ai-panel` `#0F172A`) with a small `AI` sparkle label. Never mix the two in one card.
2. **Action over reporting.** Every alert ends in one specific verb-first button: `Reserve Match & Unblock Stage`, `Mark Paid Today`, `Publish Idle Capacity Now`. No dead-end warnings.
3. **One glance, one meaning.** Rose = act now. Amber = watch / shortage. Emerald = on track / done / money in. Indigo = active / selected / primary action. Do not use these colors decoratively.
4. **Trilingual resilience.** Russian and Uzbek strings run 15–40% longer than English. Every label must survive the longest language without clipping (see *Trilingual Rules*).

## Colors

The palette is Tailwind slate + indigo with three semantic ramps. Each semantic color has a strong value (text, dots, bars), a soft value (fills) and a border value.

| Role | Token | Hex | Use it for |
| :--- | :--- | :--- | :--- |
| Canvas | `background` | `#F8FAFC` | App background behind all cards |
| Surface | `surface` | `#FFFFFF` | Cards, tables, modals, sticky header, bottom nav |
| Muted surface | `surface-muted` | `#F1F5F9` | Inner stat tiles, table header row, segmented-control track |
| Command | `command` | `#020617` | Desktop left sidebar |
| Command raised | `command-raised` | `#0F172A` | Active-factory card inside the sidebar |
| AI panel | `ai-panel` | `#0F172A` | AI root cause, Telegram brief, AI cash brief, value-chain callouts |
| AI panel (indigo) | `ai-panel-indigo` | `#1E1B4B` | Second AI feature card when two dark cards sit side by side |
| Text primary | `foreground` | `#0F172A` | Headings, KPI values, order codes |
| Text secondary | `text-secondary` | `#475569` | Body copy, table metadata |
| Text muted | `text-muted` | `#64748B` | Captions, timestamps, helper text |
| Border | `border` | `#E2E8F0` | Card borders, table dividers |
| Primary | `primary` | `#4F46E5` | Active nav, primary buttons, active stage, selected tab |
| Primary hover | `primary-hover` | `#4338CA` | Primary button hover / pressed |
| Primary soft | `primary-soft` | `#EEF2FF` | Selected row tint, active week tab background |
| Risk high | `risk-high` / `risk-high-soft` | `#E11D48` / `#FFF1F2` | High delay risk, blocked stages, >110% skill load, overdue cash, negative buffer |
| Risk medium | `risk-medium` / `risk-medium-soft` | `#D97706` / `#FFFBEB` | Medium risk, material shortage, reserved listings, 100–110% load |
| Good | `status-good` / `status-good-soft` | `#059669` / `#ECFDF5` | On-track orders, done stages, Exchange matches, cash inflow, paid |

**Color rules**
- Semantic color always appears with a second cue: a dot, an icon or a word. Never color alone (color-blind safe).
- **Text vs. fill shades:** the 600 shades (`risk-high`, `risk-medium`, `status-good`) are for dots, bars, icons and large KPI numbers. Small text on soft fills (badges, banner labels) uses the 700 shades (`risk-high-text` `#BE123C`, `risk-medium-text` `#B45309`, `status-good-text` `#047857`) to pass WCAG AA 4.5:1. Success buttons use `success-action` `#047857` with white text.
- Body text on `surface` uses `foreground` or `text-secondary` only. Minimum contrast 4.5:1.
- On dark panels, body text is `on-dark` (`#F8FAFC`) and secondary text is `on-dark-muted` (`#94A3B8`). Semantic accents on dark use the 400 shades: rose `#FB7185`, amber `#FBBF24`, emerald `#34D399`, indigo `#A5B4FC`.
- Rose fills are reserved for at most **one** banner per screen. If two high alerts exist, stack them inside one banner.

**Chart colors**
- Demand bars `chart-demand` (indigo); supply bars `chart-supply` (slate-300); demand bars that exceed the threshold turn `risk-high`.
- Cash inflow `chart-inflow` (emerald); outflow `chart-outflow` (slate-400).
- Threshold / reference lines: 1px dashed `chart-threshold` with a small rose label chip at the right end (`110% limit`).

## Typography

- **Family:** `Inter` for everything; system sans-serif fallback. `JetBrains Mono` (fallback `ui-monospace`) for the Telegram brief preview and order codes like `ORD-2026-101`.
- **Numbers:** every KPI, currency amount, hour value, percentage, quantity and date uses tabular numerals (`font-variant-numeric: tabular-nums`) and is right-aligned in tables so digits line up.
- **Scale**

| Token | Size / weight | Use |
| :--- | :--- | :--- |
| `page-title` | 20 / 700, -0.01em | One per screen, top-left |
| `kpi-hero` | 30 / 700, -0.02em | KPI figures, deadline, buffer days |
| `section-title` | 16 / 700 | Card and section headings |
| `card-title` | 15 / 600 | Priority card titles, listing titles |
| `body` | 14 / 400 | Paragraphs, AI explanations |
| `table` | 13 / 500 | Table cells, metadata rows |
| `label` | 12 / 600 | Badges, buttons in dense areas, chart labels |
| `overline` | 11 / 600, +0.06em, uppercase | Table headers, KPI captions, card eyebrows |
| `mono` | 13 / 400 | Telegram brief body |

- **Units** sit next to numbers in a smaller, lighter style: `319.5` (kpi-hero) + ` h` (label, `text-muted`). Currency symbol stays the same size as the number: `$8,400`.
- **Number formats:** USD `$43,276`; hours `59.1 h`; weight `352 kg`; percentage `113%`; signed buffers `−6.9 d` / `+3.2 d` with a true minus sign; dates `08 Dec 2026` (EN), `08 dek 2026` (UZ), `08 дек 2026` (RU).
- Line length for AI prose: max 72 characters.

## Layout

**Breakpoints**
- **Desktop ≥ 1024px:** fixed 256px dark sidebar + sticky 64px header + content area max-width 1280px, 24px padding, 12-column grid, 24px gutters.
- **Tablet 640–1023px:** sidebar hidden; top bar + bottom nav; 6-column grid, 16px gutters.
- **Mobile < 640px ("Factory Floor View"):** single column, 16px padding, cards stack, tables become stacked cards, bottom tab bar fixed.

**Spacing rhythm.** 4px base unit. Card padding 20px. Gaps between cards 16px (mobile) / 24px (desktop). Inside cards: 12px between related rows, 20px between groups.

**Screen anatomy (every screen, same order)**
1. Page header row: `page-title` + one-line subtitle in `text-secondary` on the left; at most one primary button and one secondary button on the right.
2. Alert / AI banner (optional, max one rose + one dark).
3. KPI strip (optional).
4. Main content grid.
5. Secondary tables.

### Desktop shell

**Left command sidebar (256px, `command` #020617)**
- Brand lockup: 36px indigo square with `TP` in white, then `TextilePilot` (white, 15/700) over `AI Control Tower` (11px, `on-dark-muted`).
- Active Factory card (`command-raised`, 12px radius): overline `ACTIVE FACTORY`, name `Nurafshon Trikotaj`, meta `Namangan • 28,000 pcs/mo`.
- 6 nav items, 44px tall, 20px icon (lucide-style outline), label wraps to two lines if needed instead of truncating. Active item: indigo fill, white text. Inactive: `on-dark-muted`, hover `command-raised`. A small rose count badge can sit on the right (`Orders 2`, `Cash 1`).
  1. `Daily Digest` · icon layout-dashboard
  2. `Orders & CRM` · icon package
  3. `Workforce & Skills` · icon users
  4. `Cash & Margins` · icon banknote
  5. `Market Advisor` · icon compass
  6. `B2B Exchange` · icon repeat
- Bottom: `Reset Demo Data` ghost button (rotate-ccw icon). The language switcher lives **only** in the header on desktop (remove the duplicate sidebar switcher).

**Sticky top header (64px, white at 95% opacity + backdrop blur, bottom border)**
- Left: `Nurafshon Trikotaj` (15/700) + `(Namangan)` (13/400 muted); below it the subtitle `AI Control Tower for Textile Factories`.
- Center-right (≥1280px only): demo path stepper — 4 numbered chips `1 Digest → 2 Risk → 3 Exchange → 4 Advisor`; the current step is indigo-filled, finished steps get a check.
- Right: language switcher (see *Trilingual Rules*), then a 32px avatar circle `AD`.

### Mobile shell
- Top bar 56px: `TP` badge + factory name (truncate the region first, never the name) + compact language switcher `UZ | RU | EN`.
- Fixed bottom tab bar, 64px tall + safe-area inset, 6 equal tabs, 20px icon over a short label (11px/600). Each tab ≥ 44×44px touch target. Active tab: indigo icon + label + 3px indigo top indicator. Use the dedicated short labels from the *Trilingual Rules* table, never a truncated long label.
- Primary screen actions become a full-width sticky button above the bottom nav when the screen has one dominant action (e.g. `Reserve Match & Unblock Stage`).

## Elevation & Depth

Flat, quiet surfaces. Depth comes from borders and contrast, not shadows.

| Level | Treatment | Used by |
| :--- | :--- | :--- |
| 0 | `background`, no border | Canvas |
| 1 | `surface` + 1px `border` + shadow `0 1px 2px rgba(15,23,42,0.04)` | Cards, tables, KPI cards |
| 2 | `surface` + 1px `border` + shadow `0 4px 12px rgba(15,23,42,0.08)` | Hovered clickable cards, dropdown menus, sticky header |
| 3 | `surface` + shadow `0 20px 40px rgba(15,23,42,0.18)` + scrim `rgba(2,6,23,0.5)` | Modals, slide-over drawers |
| Dark | `ai-panel`, 1px `ai-panel-border`, no shadow | AI cards (contrast is the elevation) |

Clickable cards (KPI cards, priority cards, listing cards) lift to level 2 on hover and show a chevron-right in the top-right corner.

## Shapes

- `rounded.lg` 16px: cards, modals, drawers, banners, dark AI panels.
- `rounded.md` 12px: buttons, inputs, selects, inner stat tiles, segmented-control track.
- `rounded.sm` 8px: segments inside segmented controls, chart bar ends, chips inside cards.
- `rounded.full`: status and risk badges (with a 6px leading dot), avatars, priority number circles.
- Icons: 1.75px stroke outline icons, 16px inline, 20px in navigation and card headers.

## Components

**Buttons.** 40px tall desktop, 44px mobile. Label `body-strong`, 16px horizontal padding, optional 16px leading icon. Buttons grow to fit their label and wrap onto two centered lines rather than truncate. Variants: primary (indigo), success (emerald, only for "resolve" actions: reserve, mark paid), secondary (white + border), ghost, danger-ghost. One primary button per card.

**KPI card.** Overline caption on top (`ACTIVE ORDERS`), `kpi-hero` value, one-line context below in `table` style with a semantic dot (`● 1 medium risk`). Optional tiny 24px-tall sparkline at the right. Risk KPIs color only the value and the dot, not the whole card. Whole card is clickable.

**Status & risk badge.** Pill, 6px dot + label, `label` type, 4px × 10px padding, min-width none, never fixed width. Variants: `High Risk` (rose), `Medium Risk` (amber), `On Track` (emerald), `Blocked` (rose, ban icon instead of dot), `In Production` (indigo-soft), `New` (neutral), `OPEN` (emerald), `RESERVED` (amber), `CLOSED` (neutral).

**5-segment stage progress bar.** 5 equal segments, 8px tall, 2px gaps, 4px radius. Done = emerald, Active = indigo, Blocked = rose with diagonal stripes, Pending = `stage-pending`. Caption under it: `Stage 2/5 · Pattern & Cutting`.

**Buffer chip.** Signed days with tabular numerals: `−6.9 d` rose, `+0.8 d` amber (0–2 days), `+5.4 d` emerald.

**Dark AI card.** `ai-panel` background, header row with a sparkle icon + overline `AI ANALYSIS` in indigo-300, title in `on-dark`, body in `on-dark-muted`, numbered action list with 22px indigo circles. Footer badge `✓ Numbers verified in code` (emerald-400 text on emerald 10% fill) to signal that every figure in the AI text comes from the deterministic engine.

**Alert banner.** Soft semantic fill + 1px semantic border + 4px left accent bar. Icon, title (`section-title`), one-line explanation, chips for affected entities, and the action button aligned right (stacks below on mobile).

**Segmented control.** `surface-muted` track, 4px padding, 12px radius; segments 8px radius; active segment white with level-1 shadow (light contexts) or indigo (language switcher). Segments are equal width, sized to the longest label across all three languages.

**Data table.** White card, `surface-muted` header row with `overline` labels, 52px rows, 1px `border` dividers, numbers right-aligned, first column sticky on horizontal scroll, row hover `surface-muted`, whole row clickable. On mobile each row becomes a stacked card.

**Charts.** Live inside their own white card with a header (title + legend + period control) separated from the plot by 16px. Gridlines 1px `#F1F5F9`, axis labels 11px `text-muted`, values printed at bar ends (tabular). No 3D, no gradients, no pie charts.

**Modals & drawers.** Modal 560px wide, drawer 480px from the right, 16px radius on exposed corners, sticky footer with Cancel (secondary) + Save (primary).

**Empty, loading and error states.** Skeleton blocks in `surface-muted` matching final layout; empty states show a 40px outline icon, one sentence and one button.

## Trilingual Rules (UZ / RU / EN)

Default language is Uzbek. All three must fit without clipping.

**Language switcher**
- Desktop header: 3 equal segments, each **min-width 104px**, label `🇺🇿 O'zbek` · `🇷🇺 Русский` · `🇬🇧 English`, `label` type, 32px tall. Width does not change when the language changes.
- Mobile / tablet: 3 equal segments, **min-width 48px**, codes only `UZ` · `RU` · `EN` (flag optional), 36px tall.
- Active segment: indigo fill, white text. Never wrap inside the switcher.

**Mobile bottom-nav short labels (use these, never truncate)**

| Tab | EN | UZ | RU |
| :--- | :--- | :--- | :--- |
| Daily Digest | Digest | Xulosa | Сводка |
| Orders & CRM | Orders | Buyurtma | Заказы |
| Workforce & Skills | Workforce | Ishchilar | Цех |
| Cash & Margins | Cash | Pul | Деньги |
| Market Advisor | Advisor | Bozor | Рынок |
| B2B Exchange | Exchange | Birja | Биржа |

**Stress-test strings (design every component against the longest one)**

| Element | EN | Longest variant |
| :--- | :--- | :--- |
| Primary CTA | Reserve Match & Unblock Stage | RU `Забронировать на Бирже и разблокировать этап` |
| Value-chain callout | Move Up the Value Chain | UZ `Qo'shilgan qiymat zanjirida yuqoriga ko'tarilish` |
| Page title | Uzbekistan Export Market Advisor | RU `Экспортный советник текстильного рынка Узбекистана` |
| Exchange title | Shared Textile B2B Exchange | UZ `Fabrikalararo B2B Xomashyo va Quvvat Birjasi` |
| Cash button | Mark Paid Today | UZ `Bugun to'landi deb belgilash` |
| Nav item | Workforce & Skills | UZ `Ishchi kuchi va Malaka` |
| KPI caption | High Delay Risk | UZ `Yuqori kechikish xavfi` |
| Stage name | Washing & Steam Press | RU `Стирка и ВТО (паропрессы)` |

**Rules:** buttons and badges hug content (no fixed widths); titles wrap to max 2 lines; nav labels wrap to 2 lines in the sidebar; table headers wrap; KPI captions wrap to 2 lines with the value aligned to the card bottom so the 4 KPI values stay on one baseline.

## Do's and Don'ts

**Do**
- Put deterministic figures in light cards and AI text in dark cards, every time.
- End every alert with one verb-first action button.
- Use tabular numerals and right-align numbers.
- Show order codes in `mono-code` (`ORD-2026-101`) so they read as identifiers.
- Pair every semantic color with an icon, dot or word.
- Keep one primary button per card and one primary page action per header.

**Don't**
- Don't use gradients, glassmorphism, neon glows, illustrations or stock photos.
- Don't put AI-generated numbers in a light card without the `Numbers verified in code` badge.
- Don't use more than one rose banner per screen.
- Don't truncate translated labels with ellipses on buttons, nav or badges.
- Don't use fixed-width pills or icon-only buttons without a text label (except the mobile switcher codes).
- Don't use pie or donut charts; use horizontal bars.

---

# Screen Blueprints

All sample data below is the canonical demo dataset. "Today" is **Fri 04 Dec 2026**, time zone Asia/Tashkent. Use these exact values so the screens tell one consistent story.

**Demo story:** ORD-2026-101 for Baltika Kids Retail (Poland) is blocked at cutting because the warehouse is 352 kg short of Navy Combed Cotton Interlock 30/1. That delay pushes sewing work into week 1, where the sewing line is already at 113% load. Meanwhile Chust SpinTex, 18 km away, has the exact yarn, and Nurafshon has 74 idle knitting hours to sell.

## Screen 1 — Daily Digest (Dashboard)

**Goal:** the director knows the top 3 actions within 3 seconds.

**Header:** title `Daily Digest`, subtitle `Fri 04 Dec 2026 · updated 07:30`. Right: secondary button `Refresh`.

**KPI strip (4 equal cards, clickable, one row on desktop, 2×2 on mobile)**

| Caption | Value | Context line |
| :--- | :--- | :--- |
| ACTIVE ORDERS | `6` | ● amber `1 medium risk` |
| HIGH DELAY RISK | `2` (rose value) | ● rose `1 skill bottleneck` |
| OVERDUE RECEIVABLES | `$8,400` (rose value) | ● emerald `+$43,276 inflow next 30 d` |
| AI EXCHANGE MATCHES | `3` (emerald value) | `Shortage & idle-capacity matches` |

**Main split (desktop 7 / 5 columns)**

*Left (7 cols) — card `Today's Top 3 Priorities`, subtitle `Ranked from live stage delays, skill shortages, overdue invoices and Exchange matches`.*
Each priority is a compact row-card with a fixed micro-hierarchy, scannable left to right:
1. 32px number circle (rose fill for Critical, amber for High).
2. Severity badge + category overline (`CRITICAL · MATERIAL`).
3. Title (`card-title`, max 2 lines).
4. One **impact metric** in bold tabular type on the right edge (the number the director remembers).
5. CTA button bottom-right (secondary style; the #1 card uses primary).
6. A 4px left accent bar in the severity color.

| # | Severity | Title | Impact metric | CTA |
| :--- | :--- | :--- | :--- | :--- |
| 1 | Critical (rose) | Unblock ORD-2026-101 (Baltika Kids Retail) via Exchange match | `−6.9 d` buffer | `Inspect ORD-2026-101 & Reserve Material` |
| 2 | High (amber) | Close 59.1 h Sewing & Assembly deficit in week 1 | `113%` load | `Open Workforce Forecast` |
| 3 | High (amber) | Collect overdue invoice from Tashkent Uniform Trade | `$8,400` · 9 d late | `Review Cash & Receivables` |

Under each title, one line of muted reason text, e.g. `352 kg Navy Interlock short · Chust SpinTex has stock 18 km away (99% match)`.

*Right (5 cols) — dark card `Telegram Morning Brief`.*
- Header: Telegram paper-plane icon, `@TextilePilotBot`, meta `07:30 · Asia/Tashkent`, and a small `Copy Brief` button (ghost on dark) that turns into `✓ Copied`.
- Body: a chat-bubble preview (`#1E293B` bubble, 12px radius, mono text) of the brief in the active language. Bold lines render as bold. Under the bubble: `Sent to 3 managers · Delivered ✓✓`.

EN sample:
```
🏭 Nurafshon Trikotaj — 04 Dec, 07:30
🔴 ORD-2026-101 Baltika: −6.9 d. Cutting blocked, 352 kg Navy Interlock short.
   → Chust SpinTex has stock, 18 km, $4.15/kg. Reserve today.
🟠 Sewing W1: 113% load (−59.1 h). Add evening shift or move ORD-2026-104.
🟠 Tashkent Uniform Trade: $8,400 overdue 9 days.
🟢 74 idle knitting hours → publish on Exchange.
```
UZ sample:
```
🏭 Nurafshon Trikotaj — 04 dek, 07:30
🔴 ORD-2026-101 Baltika: −6,9 kun. Bichish to'xtagan, 352 kg Navy Interlock yetishmaydi.
   → Chust SpinTex'da bor, 18 km, $4,15/kg. Bugun band qiling.
🟠 Tikuv 1-hafta: 113% yuklama (−59,1 soat).
🟠 Tashkent Uniform Trade: $8 400 to'lov 9 kun kechikdi.
🟢 74 soat bo'sh to'quv quvvati → Birjaga chiqaring.
```
RU sample:
```
🏭 Nurafshon Trikotaj — 04 дек, 07:30
🔴 ORD-2026-101 Baltika: −6,9 дн. Раскрой остановлен, не хватает 352 кг интерлока Navy.
   → У Chust SpinTex есть, 18 км, $4,15/кг. Забронировать сегодня.
🟠 Пошив, неделя 1: загрузка 113% (−59,1 ч).
🟠 Tashkent Uniform Trade: просрочка $8 400, 9 дней.
🟢 74 свободных часа вязания → выставить на Биржу.
```

## Screen 2 — Orders & CRM Board

**Header:** title `Orders & CRM`, subtitle `9 orders · 6 active · $69,610 in production`. Right: secondary `Warehouse Stock & Clients`, primary `+ New Order`.

**Toolbar (one row desktop, wraps on smaller screens):** search input (`Search order #, client, product…`, 320px), filter selects `Status`, `Risk Level`, `Client` (hug content), segmented control `List View | Stage Kanban` on the far right. Active filters appear as removable chips below the toolbar.

**List view — data table columns**
1. `ORDER` — mono code + status badge below (`ORD-2026-101` / `In Production`)
2. `CLIENT` — name + country flag and name (`Baltika Kids Retail` / `🇵🇱 Poland`)
3. `PRODUCT` — product name + `2,800 pcs × $4.85` (muted)
4. `STAGE PROGRESS` — 5-segment bar + caption `2/5 · Pattern & Cutting`
5. `DEADLINE` — `08 Dec 2026` + buffer chip `−6.9 d`
6. `RISK` — risk badge
7. Row action — ghost button `Open Timeline` with chevron

Sample rows (sorted by risk, then deadline):

| Order | Client | Product | Qty × price | Stage | Deadline | Buffer | Risk |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| ORD-2026-101 | Baltika Kids Retail 🇵🇱 | Kids' OEKO-TEX Interlock Set | 2,800 × $4.85 | 2/5 blocked | 08 Dec | −6.9 d | High |
| ORD-2026-102 | Almaty Moda Group 🇰🇿 | Brushed 3-Thread Fleece Hoodie | 1,900 × $7.40 | 3/5 active | 09 Dec | −2.1 d | High |
| ORD-2026-103 | Berlin EcoBasics GmbH 🇩🇪 | Men's Cotton-Elastane Crewneck Tee | 4,200 × $3.95 | 3/5 active | 12 Dec | +0.8 d | Medium |
| ORD-2026-104 | Tashkent Uniform Trade 🇺🇿 | Corporate Piqué Polo Shirt | 2,400 × $5.20 | 2/5 active | 17 Dec | +3.2 d | On Track |
| ORD-2026-105 | Baltika Kids Retail 🇵🇱 | Infant Organic Rib Romper | 3,000 × $4.30 | 1/5 active | 21 Dec | +5.4 d | On Track |
| ORD-2026-106 | Nordic Star Apparel 🇷🇺 | Men's Cotton-Elastane Crewneck Tee | 3,500 × $4.75 | 0/5 new | 26 Dec | +9.0 d | On Track |

**Kanban view:** 4 columns `Knitting & Cutting` · `Sewing & Assembly` · `Finishing & QC` · `Shipped / Delivered`, each with a header count and total pcs (`Sewing & Assembly · 2 · 6,100 pcs`). Column body `surface-muted`. Compact white cards: mono code + risk badge row, product (2 lines max), `2,800 pcs · due 08 Dec`, buffer chip. Blocked cards get a 4px rose left bar and a `Blocked: material` line.

**`+ New Order` modal (560px):** fields in a 2-column grid — Client (select + "add new"), Product (select), Quantity (pcs), Unit Price (USD), Color, Order Date, Deadline. Live computed summary tile at the bottom: `Order value $13,580 · Material need 672 kg · 5 stages auto-scheduled backward from deadline`. Footer: `Cancel` / `Create Order`.

**`Warehouse Stock & Clients` drawer (480px, right):** tabs `Raw Materials | Clients`. Materials table: Material, Color, On hand (kg, tabular), Reserved, Cost/kg, with low-stock rows tinted amber; a quick-add row at the bottom. Clients: 2-column mini-card grid (name, country flag, active orders, lifetime value) + quick-add row.

## Screen 3 — Order Detail & Stage Timeline (hero demo screen)

**Header card (white):**
- Top row: ghost `← Back to Orders`.
- Left: `ORD-2026-101` in 20px mono bold, badges `In Production` + `High Risk`. Second line: `Baltika Kids Retail (🇵🇱 Poland) · Kids' OEKO-TEX Interlock Set · Navy · 2,800 pcs × $4.85 = $13,580`.
- Right: stacked stat block `DEADLINE` / `08 Dec 2026` (kpi-hero) / `4 days left` and next to it `PROJECTED FINISH` / `15 Dec 2026` in rose.

**Analysis row (desktop 5 / 7)**
- *Left 5 cols — light card `Deterministic Delay-Risk Formula`* with a calculator icon. 2×2 stat tiles:
  - `REMAINING STD HOURS` `319.5 h`
  - `FACTORY SLIP FACTOR` `1.1×`
  - `PROJECTED FINISH` `15 Dec 2026`
  - `SCHEDULE BUFFER` `−6.9 d` (rose tile: rose-soft fill, rose value)
  - Caption in mono 12px: `finish = today + (remaining_hours × slip) ÷ daily_capacity  →  buffer = deadline − finish`.
- *Right 7 cols — dark card `AI Operations Root Cause & Actions`*:
  - Cause box (`#1E293B`, 12px radius): `Cutting stopped on 01 Dec: warehouse holds 320 kg of the 672 kg Navy Interlock this order needs. Every downstream stage has slipped 7 days.`
  - Actions (numbered):
    1. `Reserve 352 kg from Chust SpinTex today; truck arrives tomorrow 10:00.`
    2. `Run cutting on the evening shift on 05–06 Dec to recover 2 days.`
    3. `Move ORD-2026-104 sewing to week 2 to free 38 h for this order.`
  - Footer: badge `✓ Numbers verified in code` + muted `Generated 07:30`.

**Shortage & Exchange match banner (amber, full width)** — appears only when stock < requirement.
- Left: alert-triangle icon, title `Material shortage detected`, body `352 kg short of Navy Combed Cotton Interlock 30/1 · need 672 kg, have 320 kg`. Tiny stock bar (320 of 672 filled amber).
- Middle: 2 match cards side by side (white, 12px radius):
  - `Chust SpinTex` · `Namangan (Chust) · 18 km` · badge `99% AI match` (emerald) · `$4.15/kg` · `420 kg available` — selected (indigo 2px border).
  - `Margilan FineKnit` · `Fergana (Margilan) · 74 km` · badge `91% match` · `$4.05/kg` · `600 kg available`.
- Right / bottom: success button `Reserve Match & Unblock Stage` with sub-label `352 kg · ~$1,461`.

**Production Stage Timeline — horizontal Gantt (key upgrade)**
- Card title `Production Stage Timeline (Planned vs Actual)`, legend on the right: hollow bar = Planned, solid = Actual / Forecast, striped rose = Blocked.
- Layout: left label column 280px + time grid. Time axis = day columns from 22 Nov to 18 Dec 2026, labeled every 2 days, weekends shaded `#F8FAFC`.
- Vertical markers: **Today (04 Dec)** solid indigo line with label chip on top; **Deadline (08 Dec)** dashed rose line with `Deadline` chip; **Projected finish (15 Dec)** dotted rose line.
- Each row (56px): label column shows stage number + name, skill tag chip, and a compact 4-option segmented status control `Pending · Active · Blocked · Done` (icons + labels; collapses to a single status dropdown on mobile). In the grid: a hollow 1.5px slate-400 outlined bar for the planned window, and over it a 12px solid bar for actual / forecast. A slip label sits at the right end of the solid bar (`+1 d`, `+7 d`).
- Blocked rows get a rose-soft row tint and an inline reason strip below the bar: `⛔ Blocked since 01 Dec — waiting for 352 kg Navy Interlock` + link `Fix with Exchange match`.

| # | Stage | Skill | Planned | Actual / Forecast | Status | Slip |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| 1 | Knitting & Relaxation | Knitting | 22–26 Nov | 22–27 Nov | Done | +1 d |
| 2 | Pattern & Cutting | Cutting | 27–30 Nov | 28 Nov → blocked since 01 Dec, forecast to 06 Dec | Blocked | +6 d |
| 3 | Sewing & Assembly | Sewing | 01–05 Dec | forecast 07–12 Dec | Pending | +7 d |
| 4 | Washing & Steam Press | Dyeing & Finishing | 05–06 Dec | forecast 12–14 Dec | Pending | +8 d |
| 5 | Final QC & Export Packing | QC & Packing | 07–08 Dec | forecast 14–15 Dec | Pending | +7 d |

- Mobile: the Gantt becomes a vertical stepper (one card per stage with planned vs actual date pairs and a mini two-line bar), with the status dropdown on the right.

**Bottom card — Order Payment Milestones:** two rows with progress line between them:
- `Deposit 30%` · `$4,074` · due 15 Nov · badge `Paid 14 Nov` (emerald).
- `Balance 70%` · `$9,506` · due on shipment (net 30) · badge `Unpaid` (neutral) + ghost `Record Payment`.

## Screen 4 — Workforce & 4-Week Skill-Gap Forecast

**Header:** title `4-Week Skill-Gap & Capacity Forecast`, subtitle `Flags weeks where scheduled order hours exceed worker supply by more than 10%`. Right: primary `+ Add Worker`.

**Skill shortage banner (rose):** title `Skill shortage in week 1 (07–13 Dec)`. Body: `Sewing & Assembly: 113% load · demand 515.1 h vs supply 456 h · −59.1 h`. Affected order chips (mono, clickable): `ORD-2026-101` `ORD-2026-102` `ORD-2026-104`. Actions: primary `Plan evening shift (+48 h)` and secondary `Rebalance orders`.

**Demand vs. supply chart card (clean, separated)**
- Card header: title `Demand vs. Supply by Skill`, legend (indigo = Demand, slate = Supply, rose = Over limit), week tabs as a segmented control `W1 07–13 Dec ●` · `W2` · `W3` · `W4`; overloaded weeks carry a 6px rose dot.
- Plot: one row per skill, label column 160px (skill name + `10 workers`). Each row has two stacked horizontal bars on a shared hour axis (0–600 h): demand on top (12px), supply below (8px, lighter). The utilization % sits at the right in a badge (emerald < 100%, amber 100–110%, rose > 110%).
- **110% overload reference:** for each row, a short rose dashed tick at 110% of that skill's supply; a global legend item `┆ 110% limit`. Plus a utilization mini-axis variant: a vertical dashed rose line at 110% labeled `110% limit` if the chart is shown in % mode (toggle `Hours | %`).

W1 data:

| Skill | Workers | Demand | Supply | Load |
| :--- | :--- | :--- | :--- | :--- |
| Knitting | 4 | 118 h | 192 h | 61% (idle 74 h) |
| Cutting | 3 | 131 h | 144 h | 91% |
| Sewing & Assembly | 10 | 515.1 h | 456 h | **113%** |
| Dyeing & Finishing | 4 | 160 h | 192 h | 83% |
| QC & Packing | 4 | 150 h | 192 h | 78% |

Below the chart, an idle-capacity hint row (emerald soft): `Knitting has 74 idle hours this week` + ghost button `Publish on Exchange`.

**Specialist roster:** section header `Specialists (25)` with skill filter chips (`All 25` `Knitting 4` `Cutting 3` `Sewing 10` `Dyeing 4` `QC 4`) and a search. 3-column grid (1 on mobile) of compact cards: 36px initials avatar, name (`Gulnora Usmanova`), skill chip (`Sewing`), shift (`Day`), `48 h/wk` tabular, overflow menu with `Remove`. Sample names: Azizbek Rahimov (Knitting, Day, 48 h), Otabek Nishonov (Cutting, Day, 48 h), Malika Abdullaeva (Sewing, Day, 48 h), Sevara Mirzayeva (Sewing, Day, 36 h), Rustam Alimov (Dyeing & Finishing, Day, 48 h), Mohira Saidova (QC & Packing, Day, 48 h).

## Screen 5 — Cash Exposure & Order Margins

**Header:** title `Cash Exposure & Order Margins`, subtitle `30-day inflow vs. outflow, locked working capital and per-order unit economics`. Right: primary `+ Record Payment`.

**AI cash brief (dark, single line + action):** sparkle icon, `$8,400 from Tashkent Uniform Trade is 9 days late. That is more than next week's production outflow (~$7,900); call before Monday payroll.` Right: ghost-on-dark `Open receivable`.

**4 KPI cards**
- `30-DAY EXPECTED INFLOW` `$43,276` · emerald up-arrow `from 5 invoices`
- `30-DAY PRODUCTION OUTFLOW` `$27,940` · `materials $15,200 · labor $12,740`
- `OVERDUE RECEIVABLES` `$8,400` · 1px rose border, rose value · `1 invoice · 9 d`
- `CASH TIED IN ACTIVE WIP` `$31,650` · 1px amber border · `6 active orders`

**Middle split (6 / 6), each chart in its own card**
- *Left — `Cash Inflow vs. Production Outflow (30 days)`*: grouped vertical bars, 3 groups, value labels on top, net line below each group (`Net +$7,620`). Legend top-right. Gridlines very light.

| Period | Inflow | Outflow | Net |
| :--- | :--- | :--- | :--- |
| Days 1–10 | $18,920 | $11,300 | +$7,620 |
| Days 11–20 | $16,356 | $9,840 | +$6,516 |
| Days 21–30 | $8,000 | $6,800 | +$1,200 |

- *Right — `Overdue Receivables`*: list rows with client, invoice code (mono), amount (tabular, right), days-overdue badge (rose), and a success button `Mark Paid Today`. Row: `Tashkent Uniform Trade · INV-2026-0107 · $8,400 · 9 days overdue`. Below: `Due in next 7 days` group with 2 neutral rows (`Berlin EcoBasics GmbH · $5,530 · due 09 Dec`, `Almaty Moda Group · $4,218 · due 11 Dec`).

**Bottom table — Per-Order Unit Economics:** columns `Order`, `Client`, `Revenue`, `Est. Cost (Material + Labor)`, `Gross Margin $`, `Margin %` (with an inline 60px bar; < 15% amber, < 0% rose), `Payment Status` badge. Totals row in bold at the bottom.

| Order | Client | Revenue | Est. cost | Margin | % | Payment |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| ORD-2026-101 | Baltika Kids Retail | $13,580 | $9,640 | $3,940 | 29.0% | Deposit paid |
| ORD-2026-102 | Almaty Moda Group | $14,060 | $10,870 | $3,190 | 22.7% | Deposit paid |
| ORD-2026-103 | Berlin EcoBasics GmbH | $16,590 | $14,310 | $2,280 | 13.7% | Unpaid |
| ORD-2026-104 | Tashkent Uniform Trade | $12,480 | $9,150 | $3,330 | 26.7% | Unpaid |

## Screen 6 — Uzbekistan Export Market Advisor

**Header:** title `Uzbekistan Export Market Advisor`, subtitle `Recommends high-margin categories matched to your machinery and certifications`. Right: neutral badge with calendar icon `Data as of 01 Oct 2026 · Stat.uz`.

**Assumptions banner (amber, compact, dismissible):** `Export shares come from Stat.uz (Jan–Sep 2026). Margin ranges are planning assumptions, not quotes.`

**Top split (7 / 5)**
- *Left — light card `Factory Capability Profile`* (editable form, 2-column grid): `Monthly Capacity` (28,000 pcs), `Certifications` (chips: `OEKO-TEX 100` `BSCI` `+ Add`), `Installed Machinery` (chips: `Circular knitting ×6` `Overlock ×14` `Flatlock ×8` `Steam tunnel ×1`), `Fabrics & Yarns Handled` (chips: `Interlock` `Single jersey` `3-thread fleece` `Rib`), `Current Product Mix` (3 inline sliders/percent inputs: Kids 45%, Men's tees 35%, Fleece 20%). Footer primary `Analyze Profile & Recommend` with sparkle icon.
- *Right — light card `Uzbekistan Textile Export Structure`*: horizontal bars sorted descending, share % at bar end, YoY chip on the far right (emerald +, rose −):
  - Finished Knitwear 49% · +14% YoY
  - Cotton Yarn 32% · −6% YoY
  - Knitted Fabric 9% · +9% YoY
  - Woven Fabric 5% · +3% YoY
  - Hosiery 3% · +18% YoY
  - Home Textile 2% · +11% YoY
  - Caption: `Source: Stat.uz, Jan–Sep 2026, share of textile export value.`

**Recommendations grid (2×2, 1 column on mobile).** Each card, top to bottom: rank circle + category title + `% Fit` badge (indigo), `Assumed gross margin 24–30%` pill (emerald soft), 2-line AI rationale, 3 compact rows (`Demand trend ↑ +18% EU`, `Required inputs`, `Lead time`), target market chips with flags, and a bottom dark callout `Move Up the Value Chain` with one sentence of advice.

| Rank | Category | Fit | Assumed margin | Markets |
| :--- | :--- | :--- | :--- | :--- |
| 1 | Organic Babywear (GOTS) | 94% | 26–32% | 🇩🇪 Germany (GSP+) · 🇵🇱 Poland |
| 2 | Brushed Fleece Athleisure | 88% | 22–28% | 🇵🇱 Poland · 🇰🇿 Kazakhstan |
| 3 | Premium Piqué Corporate Polos | 81% | 18–24% | 🇰🇿 Kazakhstan · 🇷🇺 Russia |
| 4 | Seamless Rib Loungewear | 76% | 24–30% | 🇩🇪 Germany (GSP+) · 🇳🇱 Netherlands |

## Screen 7 — Shared Textile B2B Exchange

**Header:** title `Shared Textile B2B Exchange`, subtitle `Trade leftover yarn or fabric rolls and sell spare machine hours to nearby factories`. Right: primary `+ Publish Listing`.

**AI matchmaking row (2 dark feature cards, equal width)**
- *Left (`ai-panel` #0F172A) — `AI Shortage Match · 99%`*: two mini entity blocks connected by an arrow: `ORD-2026-101 · needs 352 kg Navy Interlock` → `Chust SpinTex · 420 kg · 18 km · $4.15/kg`. Primary CTA `Inspect & Unblock ORD-2026-101`.
- *Right (`ai-panel-indigo` #1E1B4B) — `Idle Capacity Monetization`*: `74 idle knitting hours this week (07–13 Dec)` + estimate `≈ $385 at $5.20/h`. Amber CTA `Publish Idle Capacity Now`.

**Filter bar:** search, segmented `All · Material · Remnant · Spare Capacity`, region select (`All regions`, `Namangan`, `Fergana`, `Andijan`), sort `Nearest first`.

**Listings grid (3 columns desktop, 2 tablet, 1 mobile).** Card: type pill (Material indigo-soft, Remnant amber-soft, Spare Capacity emerald-soft) + status pill (`OPEN` / `RESERVED` / `CLOSED`), title (item + color), factory + map-pin distance, 2-line description, divider, price/unit (kpi-hero 22px) + available qty, full-width action button (`Request / Reserve` → when reserved by me `Mark Closed`; closed = disabled). Cards with an AI match get a small `AI match` emerald corner badge.

| Type | Item | Color | Factory | Distance | Price | Available | Status |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| Material | Combed Cotton Interlock 30/1 | Navy | Chust SpinTex | 18 km | $4.15/kg | 420 kg | OPEN |
| Material | Combed Cotton Interlock 30/1 | Navy | Margilan FineKnit | 74 km | $4.05/kg | 600 kg | OPEN |
| Spare Capacity | 4-Thread Overlock & Coverstitch Line (12 operators) | — | Andijan Garment Hub | 65 km | $5.20/h | 96 h | OPEN |
| Remnant | 2×2 Cotton-Elastane Rib Cuff Rolls | Heather Grey & Black | Chust SpinTex | 18 km | $2.90/kg | 140 kg | OPEN |
| Material | Compact Combed Cotton Yarn Ne 30/1 | Raw Ecru | Margilan FineKnit | 74 km | $3.35/kg | 1,200 kg | OPEN |
| Spare Capacity | HT Jet Reactive Dyeing + Stenter Finishing | Dark & Medium Shades | Margilan FineKnit | 74 km | $1.15/kg | 2,000 kg | RESERVED |

---

# Upgrade Priorities for This Redesign

1. **Horizontal Gantt on Screen 3.** Planned vs. actual slip and the blocked stage must be readable without reading any date: hollow planned bars, solid actual bars, striped rose blocked bar, Today / Deadline / Projected-finish markers.
2. **Clean chart cards on Screens 4 and 5.** Each chart in its own card with header, legend and controls separated from the plot; the Workforce chart shows a visible **110% overload reference** line or tick per skill.
3. **3-second Dashboard.** Top-3 priority cards use one fixed micro-hierarchy: number → severity → title → impact metric → CTA. The impact metric is the largest text in each card.
4. **Stable trilingual controls.** The language switcher keeps equal, fixed-minimum segment widths (104px desktop, 48px mobile) and never changes size between `O'zbek`, `Русский` and `English`; buttons hug content and wrap rather than clip.
