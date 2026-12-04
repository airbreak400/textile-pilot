# TextilePilot: AI Control Tower for Textile Factories

Built for Business Challenge Xakaton, Business Track (Textile Production).

TextilePilot puts orders, production stages, workforce hours, cash exposure, and partner listings in one web app. Python code runs the delay, skill-gap, and margin math. Gemini Flash-Lite explains the numbers in plain Uzbek, Russian, and English.

## Run with OrbStack or Docker Compose

```bash
docker compose up -d --build
```

Open http://localhost:8080 (or http://127.0.0.1:5173). The Django API runs on http://localhost:8000/api/ backed by PostgreSQL 16 and auto-seeds on first start.

To enable live Gemini Flash-Lite explanations, put your key in `.env`:

```env
GEMINI_API_KEY=your-key
GEMINI_MODEL=gemini-3.5-flash-lite
```

Without a key, or when offline, the app serves deterministic explanations and cached `AIInsight` rows.

## Run locally without Docker

```bash
chmod +x start_dev.sh
./start_dev.sh
```

Frontend: http://127.0.0.1:5173. API: http://127.0.0.1:8000/api/.

## 3-minute checkpoint demo path

Use the Demo Path bar in the header and switch languages (`O'zbek`, `Русский`, `English`) at any time:

1. Daily Digest: review the top 3 priorities for Nurafshon Trikotaj (Namangan) and copy the Telegram morning brief.
2. At-Risk Order (`ORD-2026-101`): open Priority #1 for Baltika Kids Retail (Poland). Check the deterministic buffer math (`remaining_hours × slip_factor`), the AI root cause, and the 352 kg Navy Interlock shortage blocking Cutting.
3. Exchange match and unblock: click "Reserve Match & Unblock Stage" on the shortage card to reserve 352 kg from Chust SpinTex (18 km away). Stock updates and Cutting moves from Blocked to Active.
4. Workforce and Cash: open Workforce to show the Week 1 Sewing shortage (>10% over capacity on `ORD-2026-102`), then open Cash to show the $8,400 overdue invoice and 30-day cash chart.
5. Market Advisor: inspect the Stat.uz export breakdown, margin assumptions note, and 4 recommended product categories moving from yarn ($3.40/kg) to finished kids' knitwear.
6. Reset: click "Reset Demo Data" in the bottom-left sidebar between mentor or judge runs.

## Roadmap (outside hackathon MVP)

- Multi-tenant login and role-based permissions
- 1C / ERP accounting sync and floor QR stage scanning
- Escrow payments and delivery booking on the B2B Exchange
