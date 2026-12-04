# TextilePilot — Stitch Prompt Pack

How to use:
1. In Stitch, create a **Web** project and import `DESIGN.md` (Settings → Design System → Import DESIGN.md). Check that the colors, type scale and radii were picked up.
2. Paste **Prompt 0** first to lock the shell. Then paste one screen prompt at a time. Stitch does better with one screen per prompt than with all 7 at once.
3. After each desktop screen looks right, paste its **Mobile follow-up** in the same thread.
4. To check the translations, ask: *"Show this screen in Russian using the strings from the Trilingual Rules section"*, then again for Uzbek.

---

## Prompt 0 — App shell

```
Design the TextilePilot desktop app shell (1440×900) using the imported design system.
Left: fixed 256px sidebar, color #020617. Top of sidebar: brand lockup (36px indigo "TP" square, "TextilePilot" over "AI Control Tower"). Below it, an Active Factory card (#0F172A, 12px radius): "ACTIVE FACTORY", "Nurafshon Trikotaj", "Namangan • 28,000 pcs/mo".
6 nav items, 44px tall, outline icons: Daily Digest (active, indigo fill), Orders & CRM (rose badge "2"), Workforce & Skills, Cash & Margins (rose badge "1"), Market Advisor, B2B Exchange. Bottom: ghost "Reset Demo Data" button.
Top: sticky 64px white header. Left: "Nurafshon Trikotaj (Namangan)" with subtitle "AI Control Tower for Textile Factories". Right: a 4-step demo stepper "1 Digest → 2 Risk → 3 Exchange → 4 Advisor" (step 1 active), then a language segmented control with 3 equal 104px segments "🇺🇿 O'zbek | 🇷🇺 Русский | 🇬🇧 English" (English active, indigo), then a 32px avatar "AD".
Content area: #F8FAFC, 24px padding, max-width 1280px. Leave it empty with a page title placeholder.
```

## Prompt 1 — Daily Digest

```
Fill the shell with the Daily Digest screen. Title "Daily Digest", subtitle "Fri 04 Dec 2026 · updated 07:30".
Row 1: 4 equal clickable KPI cards with overline captions and 30px tabular values: ACTIVE ORDERS 6 (amber dot "1 medium risk"); HIGH DELAY RISK 2 in rose (rose dot "1 skill bottleneck"); OVERDUE RECEIVABLES $8,400 in rose (emerald dot "+$43,276 inflow next 30 d"); AI EXCHANGE MATCHES 3 in emerald ("Shortage & idle-capacity matches").
Row 2, 7/5 split. Left: white card "Today's Top 3 Priorities". 3 row-cards, each with a 4px left severity bar, a 32px number circle, severity badge + overline category, a 2-line title, a large impact metric on the right edge, and a CTA bottom-right:
1 CRITICAL (rose) · MATERIAL — "Unblock ORD-2026-101 (Baltika Kids Retail) via Exchange match" — metric "−6.9 d" — reason "352 kg Navy Interlock short · Chust SpinTex has stock 18 km away (99% match)" — primary button "Inspect ORD-2026-101 & Reserve Material".
2 HIGH (amber) · WORKFORCE — "Close 59.1 h Sewing & Assembly deficit in week 1" — metric "113%" — secondary "Open Workforce Forecast".
3 HIGH (amber) · CASH — "Collect overdue invoice from Tashkent Uniform Trade" — metric "$8,400 · 9 d late" — secondary "Review Cash & Receivables".
Right: dark #0F172A card "Telegram Morning Brief", header "@TextilePilotBot · 07:30 Asia/Tashkent" and a ghost "Copy Brief" button. Inside, a #1E293B chat bubble with monospace text: the EN Telegram sample from DESIGN.md. Under it: "Sent to 3 managers · Delivered ✓✓".
The priorities must be scannable in 3 seconds: the impact metric is the largest text in each card.
```
Mobile follow-up:
```
Make the mobile version (390×844): 56px top bar with TP badge, factory name and a compact "UZ | RU | EN" switcher (48px segments). KPIs as a 2×2 grid. Priorities stacked, CTA full width. Telegram brief below. Fixed 64px bottom tab bar with 6 tabs: Digest, Orders, Workforce, Cash, Advisor, Exchange (Digest active, 3px indigo top indicator).
```

## Prompt 2 — Orders & CRM

```
Design the Orders & CRM screen. Title "Orders & CRM", subtitle "9 orders · 6 active · $69,610 in production". Header right: secondary "Warehouse Stock & Clients", primary "+ New Order".
Toolbar: search "Search order #, client, product…", selects Status / Risk Level / Client, segmented control "List View | Stage Kanban" (List active) on the right.
Data table in a white card, uppercase 11px headers on #F1F5F9: ORDER (mono code + status badge), CLIENT (name + flag + country), PRODUCT (name + "qty × price" muted), STAGE PROGRESS (5-segment bar: emerald done, indigo active, rose striped blocked, slate pending + caption "2/5 · Pattern & Cutting"), DEADLINE (date + signed buffer chip), RISK (pill with dot), and a ghost "Open Timeline" button.
Rows: ORD-2026-101 Baltika Kids Retail 🇵🇱, Kids' OEKO-TEX Interlock Set, 2,800 × $4.85, stage 2 blocked, 08 Dec, −6.9 d, High Risk · ORD-2026-102 Almaty Moda Group 🇰🇿, Brushed 3-Thread Fleece Hoodie, 1,900 × $7.40, stage 3 active, 09 Dec, −2.1 d, High · ORD-2026-103 Berlin EcoBasics GmbH 🇩🇪, Men's Cotton-Elastane Crewneck Tee, 4,200 × $3.95, stage 3, 12 Dec, +0.8 d, Medium · ORD-2026-104 Tashkent Uniform Trade 🇺🇿, Corporate Piqué Polo Shirt, 2,400 × $5.20, stage 2, 17 Dec, +3.2 d, On Track · ORD-2026-105 Baltika Kids Retail, Infant Organic Rib Romper, 3,000 × $4.30, stage 1, 21 Dec, +5.4 d, On Track · ORD-2026-106 Nordic Star Apparel 🇷🇺, Crewneck Tee, 3,500 × $4.75, new, 26 Dec, +9.0 d, On Track.
Numbers right-aligned with tabular numerals.
```
Follow-ups:
```
Now show the Stage Kanban view: 4 columns "Knitting & Cutting", "Sewing & Assembly", "Finishing & QC", "Shipped / Delivered" with header counts and pcs totals, #F1F5F9 column bodies, compact white cards (mono code + risk pill, product, "2,800 pcs · due 08 Dec", buffer chip). The blocked ORD-2026-101 card has a 4px rose left bar and "Blocked: material".
```
```
Show the "+ New Order" modal (560px) over the list: 2-column form with Client, Product, Quantity (pcs), Unit Price (USD), Color, Order Date, Deadline. Bottom summary tile: "Order value $13,580 · Material need 672 kg · 5 stages auto-scheduled backward from deadline". Footer Cancel / Create Order.
```

## Prompt 3 — Order Detail & Gantt timeline (hero screen)

```
Design the Order Detail screen for ORD-2026-101.
Header card: ghost "← Back to Orders". "ORD-2026-101" in 20px bold monospace, badges "In Production" and "High Risk". Line 2: "Baltika Kids Retail (🇵🇱 Poland) · Kids' OEKO-TEX Interlock Set · Navy · 2,800 pcs × $4.85 = $13,580". Right: "DEADLINE 08 Dec 2026 · 4 days left" and "PROJECTED FINISH 15 Dec 2026" in rose.
Row, 5/7 split. Left light card "Deterministic Delay-Risk Formula": 2×2 stat tiles REMAINING STD HOURS 319.5 h, FACTORY SLIP FACTOR 1.1×, PROJECTED FINISH 15 Dec 2026, SCHEDULE BUFFER −6.9 d (rose tile). Mono caption "finish = today + (remaining_hours × slip) ÷ daily_capacity → buffer = deadline − finish".
Right dark #0F172A card "AI Operations Root Cause & Actions": cause box "Cutting stopped on 01 Dec: warehouse holds 320 kg of the 672 kg Navy Interlock this order needs. Every downstream stage has slipped 7 days." Numbered actions: 1 "Reserve 352 kg from Chust SpinTex today; truck arrives tomorrow 10:00." 2 "Run cutting on the evening shift on 05–06 Dec to recover 2 days." 3 "Move ORD-2026-104 sewing to week 2 to free 38 h for this order." Footer badge "✓ Numbers verified in code".
Full-width amber banner "Material shortage detected — 352 kg short of Navy Combed Cotton Interlock 30/1 (need 672 kg, have 320 kg)" with 2 match cards: Chust SpinTex · 18 km · 99% AI match · $4.15/kg · 420 kg (selected, indigo border) and Margilan FineKnit · 74 km · 91% · $4.05/kg · 600 kg. Green button "Reserve Match & Unblock Stage" with sub-label "352 kg · ~$1,461".
Then a horizontal Gantt card "Production Stage Timeline (Planned vs Actual)". Left 280px label column (stage name, skill chip, compact segmented status control Pending · Active · Blocked · Done). Time axis 22 Nov – 18 Dec. Hollow outlined bars = planned, solid bars = actual/forecast, slip label at bar end. Vertical markers: Today 04 Dec (solid indigo), Deadline 08 Dec (dashed rose), Projected finish 15 Dec (dotted rose).
1 Knitting & Relaxation · Knitting · planned 22–26 Nov · actual 22–27 Nov · Done · +1 d
2 Pattern & Cutting · Cutting · planned 27–30 Nov · actual from 28 Nov, rose striped bar, blocked since 01 Dec, forecast to 06 Dec · Blocked · +6 d. Rose-tinted row with reason strip "⛔ Blocked since 01 Dec — waiting for 352 kg Navy Interlock · Fix with Exchange match"
3 Sewing & Assembly · Sewing · planned 01–05 Dec · forecast 07–12 Dec · Pending · +7 d
4 Washing & Steam Press · Dyeing & Finishing · planned 05–06 Dec · forecast 12–14 Dec · Pending · +8 d
5 Final QC & Export Packing · QC & Packing · planned 07–08 Dec · forecast 14–15 Dec · Pending · +7 d
Bottom card "Payment Milestones": Deposit 30% $4,074 Paid 14 Nov (emerald) · Balance 70% $9,506 Unpaid + ghost "Record Payment".
```
Mobile follow-up:
```
Mobile version: the Gantt becomes a vertical stepper, one card per stage with planned vs actual date pairs, a 2-line mini bar and a status dropdown. "Reserve Match & Unblock Stage" becomes a sticky full-width green button above the bottom nav.
```

## Prompt 4 — Workforce & skill-gap forecast

```
Design the Workforce screen. Title "4-Week Skill-Gap & Capacity Forecast", subtitle "Flags weeks where scheduled order hours exceed worker supply by more than 10%". Primary "+ Add Worker".
Rose banner: "Skill shortage in week 1 (07–13 Dec) — Sewing & Assembly: 113% load · demand 515.1 h vs supply 456 h · −59.1 h". Clickable mono chips ORD-2026-101, ORD-2026-102, ORD-2026-104. Buttons: primary "Plan evening shift (+48 h)", secondary "Rebalance orders".
A separate white chart card "Demand vs. Supply by Skill". Header: legend (indigo Demand, slate Supply, rose Over limit), segmented week tabs "W1 07–13 Dec" (active, rose dot), W2, W3, W4, and a "Hours | %" toggle. Plot: one row per skill with a 160px label column (name + worker count), a 12px indigo demand bar over an 8px slate supply bar on a shared 0–600 h axis, a short dashed rose tick at 110% of each skill's supply, and a utilization badge on the right. Data: Knitting 4 workers 118/192 h 61% · Cutting 3 workers 131/144 h 91% · Sewing & Assembly 10 workers 515.1/456 h 113% (demand bar rose, rose badge) · Dyeing & Finishing 4 workers 160/192 h 83% · QC & Packing 4 workers 150/192 h 78%. Footer: legend item "┆ 110% limit".
Below the chart: emerald-soft hint row "Knitting has 74 idle hours this week" + ghost "Publish on Exchange".
Roster section "Specialists (25)" with filter chips All 25 · Knitting 4 · Cutting 3 · Sewing 10 · Dyeing 4 · QC 4 and a search. 3-column grid of compact cards: initials avatar, name, skill chip, shift, "48 h/wk", overflow menu. Use: Azizbek Rahimov, Otabek Nishonov, Gulnora Usmanova, Malika Abdullaeva, Sevara Mirzayeva (36 h/wk), Rustam Alimov, Mohira Saidova, Kamola Sharipova, Farrukh Sobirov.
```

## Prompt 5 — Cash & margins

```
Design the Cash Exposure & Order Margins screen. Subtitle "30-day inflow vs. outflow, locked working capital and per-order unit economics". Primary "+ Record Payment".
Dark AI strip: sparkle icon + "$8,400 from Tashkent Uniform Trade is 9 days late. That is more than next week's production outflow (~$7,900); call before Monday payroll." + ghost "Open receivable".
4 KPI cards: 30-DAY EXPECTED INFLOW $43,276 ("from 5 invoices") · 30-DAY PRODUCTION OUTFLOW $27,940 ("materials $15,200 · labor $12,740") · OVERDUE RECEIVABLES $8,400 (rose border and value, "1 invoice · 9 d") · CASH TIED IN ACTIVE WIP $31,650 (amber border, "6 active orders").
6/6 split, each in its own card. Left "Cash Inflow vs. Production Outflow (30 days)": grouped vertical bars, emerald inflow vs slate outflow, value labels on top, net under each group: Days 1–10 $18,920 / $11,300 (Net +$7,620); Days 11–20 $16,356 / $9,840 (+$6,516); Days 21–30 $8,000 / $6,800 (+$1,200). Right "Overdue Receivables": row "Tashkent Uniform Trade · INV-2026-0107 · $8,400 · rose badge 9 days overdue" with green "Mark Paid Today" button; then group "Due in next 7 days": Berlin EcoBasics GmbH $5,530 due 09 Dec, Almaty Moda Group $4,218 due 11 Dec.
Bottom table "Per-Order Unit Economics": Order, Client, Revenue, Est. Cost (Material + Labor), Gross Margin $, Margin % (with a 60px inline bar, amber under 15%), Payment Status. Rows: ORD-2026-101 Baltika Kids Retail $13,580 / $9,640 / $3,940 / 29.0% Deposit paid · ORD-2026-102 Almaty Moda Group $14,060 / $10,870 / $3,190 / 22.7% Deposit paid · ORD-2026-103 Berlin EcoBasics GmbH $16,590 / $14,310 / $2,280 / 13.7% (amber) Unpaid · ORD-2026-104 Tashkent Uniform Trade $12,480 / $9,150 / $3,330 / 26.7% Unpaid. Bold totals row.
```

## Prompt 6 — Market advisor

```
Design the Uzbekistan Export Market Advisor screen. Subtitle "Recommends high-margin categories matched to your machinery and certifications". Header right: badge "Data as of 01 Oct 2026 · Stat.uz".
Compact amber banner: "Export shares come from Stat.uz (Jan–Sep 2026). Margin ranges are planning assumptions, not quotes."
7/5 split. Left card "Factory Capability Profile", editable 2-column form: Monthly Capacity 28,000 pcs; Certifications chips OEKO-TEX 100, BSCI, + Add; Installed Machinery chips Circular knitting ×6, Overlock ×14, Flatlock ×8, Steam tunnel ×1; Fabrics & Yarns chips Interlock, Single jersey, 3-thread fleece, Rib; Current Product Mix Kids 45%, Men's tees 35%, Fleece 20%. Primary "Analyze Profile & Recommend" with sparkle icon.
Right card "Uzbekistan Textile Export Structure": sorted horizontal bars with share and a YoY chip: Finished Knitwear 49% +14% · Cotton Yarn 32% −6% (rose chip) · Knitted Fabric 9% +9% · Woven Fabric 5% +3% · Hosiery 3% +18% · Home Textile 2% +11%. Source caption.
2×2 recommendation cards: rank circle, title, indigo "% Fit" badge, emerald "Assumed gross margin" pill, 2-line AI rationale, rows Demand trend / Required inputs / Lead time, flag chips for markets, and a dark bottom callout "Move Up the Value Chain" with one sentence.
1 Organic Babywear (GOTS) 94% fit, 26–32%, Germany (GSP+), Poland · 2 Brushed Fleece Athleisure 88%, 22–28%, Poland, Kazakhstan · 3 Premium Piqué Corporate Polos 81%, 18–24%, Kazakhstan, Russia · 4 Seamless Rib Loungewear 76%, 24–30%, Germany (GSP+), Netherlands.
```

## Prompt 7 — B2B exchange

```
Design the Shared Textile B2B Exchange screen. Subtitle "Trade leftover yarn or fabric rolls and sell spare machine hours to nearby factories". Primary "+ Publish Listing".
Two equal dark feature cards. Left (#0F172A) "AI Shortage Match · 99%": block "ORD-2026-101 · needs 352 kg Navy Interlock" → arrow → block "Chust SpinTex · 420 kg · 18 km · $4.15/kg", primary "Inspect & Unblock ORD-2026-101". Right (#1E1B4B) "Idle Capacity Monetization": "74 idle knitting hours this week (07–13 Dec)", "≈ $385 at $5.20/h", amber button "Publish Idle Capacity Now".
Filter bar: search, segmented All · Material · Remnant · Spare Capacity, Region select (All regions, Namangan, Fergana, Andijan), sort "Nearest first".
3-column listing grid. Each card: type pill + status pill, title, factory + map-pin distance, 2-line description, divider, price/unit large and available qty, full-width action button. Cards:
Material · Combed Cotton Interlock 30/1, Navy · Chust SpinTex · 18 km · $4.15/kg · 420 kg · OPEN · emerald "AI match" corner badge · "Request / Reserve"
Material · Combed Cotton Interlock 30/1, Navy · Margilan FineKnit · 74 km · $4.05/kg · 600 kg · OPEN
Spare Capacity · 4-Thread Overlock & Coverstitch Line (12 operators) · Andijan Garment Hub · 65 km · $5.20/h · 96 h · OPEN
Remnant · 2×2 Cotton-Elastane Rib Cuff Rolls, Heather Grey & Black · Chust SpinTex · 18 km · $2.90/kg · 140 kg · OPEN
Material · Compact Combed Cotton Yarn Ne 30/1, Raw Ecru · Margilan FineKnit · 74 km · $3.35/kg · 1,200 kg · OPEN
Spare Capacity · HT Jet Reactive Dyeing + Stenter Finishing · Margilan FineKnit · 74 km · $1.15/kg · 2,000 kg · RESERVED (amber) · "Mark Closed"
```

---

## Translation check prompts

```
Switch this screen to Russian. Use: nav "Сводка дня, Заказы и CRM, Персонал и цех, Деньги и маржа, Советник рынка, B2B-Биржа"; CTA "Забронировать на Бирже и разблокировать этап"; risk pills "Высокий риск / Средний риск / По графику". Keep the language switcher segments the same width. No label may be truncated; buttons wrap to 2 lines if needed.
```
```
Switch this screen to Uzbek. Use: nav "Kunlik Xulosa, Buyurtmalar va CRM, Ishchi kuchi va Malaka, Pul oqimi va Marja, Bozor Maslahatchisi, B2B Birja"; CTA "Birjadan band qilish va bosqichni ochish"; risk pills "Yuqori xavf / O'rta xavf / Jadvalda"; value-chain title "Qo'shilgan qiymat zanjirida yuqoriga ko'tarilish". No truncation.
```
