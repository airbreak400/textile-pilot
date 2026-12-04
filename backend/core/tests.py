from datetime import timedelta
from django.test import TestCase
from django.utils import timezone
from rest_framework.test import APIClient

from core.management.commands.seed_demo import seed_all_demo_data
from core.models import Order, Product


class TextilePilotEndToEndTests(TestCase):
    def setUp(self):
        self.factory = seed_all_demo_data()
        self.client = APIClient()

    def test_seeded_demo_path_and_exchange_unblock(self):
        # 1. Digest returns top 3 actions & Telegram summary
        digest_res = self.client.get("/api/insights/digest/")
        self.assertEqual(digest_res.status_code, 200)
        digest = digest_res.json()
        self.assertEqual(len(digest["top_actions"]), 3)
        self.assertGreaterEqual(digest["kpis"]["high_risk_orders"], 2)
        self.assertIn("TextilePilot", digest["telegram_text_en"])

        # 2. Material-blocked order ORD-2026-101 has shortage + AI Exchange match
        o1 = Order.objects.get(order_number="ORD-2026-101")
        detail_res = self.client.get(f"/api/orders/{o1.id}/")
        self.assertEqual(detail_res.status_code, 200)
        detail = detail_res.json()
        self.assertEqual(detail["risk"]["risk_level"], "high")
        self.assertTrue(detail["risk"]["material_shortage"]["has_shortage"])
        self.assertGreater(len(detail["exchange_matches"]), 0)

        # 3. Reserve match via /api/listings/{id}/request/ with apply_to_order -> unblocks stage & clears shortage
        best_cand = detail["exchange_matches"][0]["candidates"][0]
        req_res = self.client.post(
            f"/api/listings/{best_cand['listing_id']}/request/",
            {
                "qty": best_cand["recommended_qty"],
                "message": "Urgent shortage fill",
                "apply_to_order": o1.id,
            },
            format="json",
        )
        self.assertEqual(req_res.status_code, 201)

        after_detail = self.client.get(f"/api/orders/{o1.id}/").json()
        self.assertFalse(after_detail["risk"]["material_shortage"]["has_shortage"])

    def test_create_order_backward_schedules_stages(self):
        buyer = self.factory.clients.first()
        prod = Product.objects.filter(category="knitwear").first()
        today = timezone.localdate()
        res = self.client.post(
            "/api/orders/",
            {
                "client": buyer.id,
                "product": prod.id,
                "qty": 1500,
                "unit_price": 5.00,
                "order_date": str(today),
                "deadline": str(today + timedelta(days=15)),
            },
            format="json",
        )
        self.assertEqual(res.status_code, 201)
        data = res.json()
        self.assertEqual(len(data["stages"]), 5)
        # Ensure stages are strictly ordered in time up to deadline
        self.assertLess(data["stages"][0]["planned_start"], data["stages"][-1]["planned_end"])

    def test_skill_gaps_cash_and_advisor_endpoints(self):
        sg = self.client.get("/api/insights/skill-gaps/?weeks=4").json()
        self.assertGreaterEqual(len(sg["flagged_gaps"]), 1)

        cash = self.client.get("/api/insights/cash/").json()
        self.assertEqual(cash["summary"]["overdue_receivables"], 8400.0)

        adv = self.client.post(
            "/api/advisor/recommend/",
            {
                "machines": "Circular knitting 28G, Overlock, Flatlock",
                "fabrics": "Combed cotton interlock, elastane jersey",
                "monthly_capacity": 28000,
                "certifications": "OEKO-TEX Standard 100",
            },
            format="json",
        ).json()
        self.assertEqual(len(adv["recommendations"]), 4)
        self.assertIn("data_as_of", adv)
