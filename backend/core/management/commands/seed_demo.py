from datetime import datetime, time, timedelta
from decimal import Decimal
from django.core.management.base import BaseCommand
from django.db import transaction
from django.utils import timezone

from core.models import (
    AIInsight,
    Client,
    Factory,
    Listing,
    ListingRequest,
    Material,
    Order,
    OrderStage,
    Payment,
    Product,
    StageTemplate,
    Worker,
)
from core.services.engines import (
    get_cash_insights,
    get_daily_digest,
    get_delay_risk_insights,
    get_exchange_matches,
    get_market_advisor_recommendations,
    get_skill_gap_insights,
    schedule_order_stages,
)


def seed_all_demo_data():
    with transaction.atomic():
        AIInsight.objects.all().delete()
        ListingRequest.objects.all().delete()
        Listing.objects.all().delete()
        Payment.objects.all().delete()
        OrderStage.objects.all().delete()
        Order.objects.all().delete()
        Material.objects.all().delete()
        Worker.objects.all().delete()
        Client.objects.all().delete()
        Product.objects.all().delete()
        StageTemplate.objects.all().delete()
        Factory.objects.all().delete()

        # 1. Stage templates across categories
        templates_data = [
            # Knitwear
            ("knitwear", "Knitting & Relaxation", "To'quv va mato tindirish", 1, "1.80", "knitting"),
            ("knitwear", "Pattern & Cutting", "Andoza va bichish", 2, "2.20", "cutting"),
            ("knitwear", "Sewing & Assembly", "Tikuv va yig'ish", 3, "6.80", "sewing"),
            ("knitwear", "Washing & Steam Press", "Yuvish va dazmollash", 4, "1.60", "dyeing_finishing"),
            ("knitwear", "Final QC & Export Packing", "Sifat nazorati va qadoqlash", 5, "1.80", "quality_packing"),
            # Workwear
            ("workwear", "Fabric Inspection & Cutting", "Mato tekshiruvi va bichish", 1, "2.50", "cutting"),
            ("workwear", "Heavy Sewing & Bartack", "Maxsus tikuv va mustahkamlash", 2, "7.40", "sewing"),
            ("workwear", "Logo Finishing & Pressing", "Kashta va dazmollash", 3, "2.00", "dyeing_finishing"),
            ("workwear", "QC & Carton Packing", "Sifat nazorati va qadoqlash", 4, "1.80", "quality_packing"),
            # Fabric
            ("fabric", "Circular Knitting", "Aylana to'quv", 1, "3.20", "knitting"),
            ("fabric", "Reactive Dyeing & Stenter", "Reaktiv bo'yash va stenter", 2, "3.50", "dyeing_finishing"),
            ("fabric", "Roll Inspection & Wrapping", "Rulon nazorati va o'rash", 3, "1.20", "quality_packing"),
        ]
        for cat, name, name_uz, seq, hrs, skill in templates_data:
            StageTemplate.objects.create(
                product_category=cat,
                name=name,
                name_uz=name_uz,
                sequence=seq,
                standard_hours_per_100_units=Decimal(hrs),
                required_skill=skill,
            )

        # 2. Primary Namangan Factory + 3 Partner Exchange Factories
        primary = Factory.objects.create(
            name="Nurafshon Trikotaj",
            region="Namangan",
            machines=[
                {"type": "Circular Knitting 28G/30G", "count": 5},
                {"type": "Automated Spreading & Cutting Table", "count": 2},
                {"type": "4-Thread Overlock (Juki)", "count": 14},
                {"type": "3-Needle Flatlock / Coverstitch", "count": 6},
                {"type": "Lockstitch & Bartack", "count": 5},
                {"type": "Steam Press & Metal Detector", "count": 3},
            ],
            fabrics_handled=[
                "Combed Cotton Interlock 30/1",
                "Cotton-Elastane Single Jersey 95/5",
                "3-Thread Brushed Fleece 330gsm",
                "2x2 Cotton Rib",
                "Cotton-Poly Piqué 210gsm",
            ],
            monthly_capacity=28000,
            certifications=["OEKO-TEX Standard 100", "ISO 9001:2015"],
            hourly_labor_rate=Decimal("3.20"),
            daily_crew_hours=Decimal("32.0"),
            profile_notes="Mid-size family-owned knitwear exporter in Namangan industrial zone (25 floor specialists).",
            is_primary=True,
        )

        f_chust = Factory.objects.create(
            name="Chust SpinTex",
            region="Namangan (Chust)",
            machines=[{"type": "Ring Spinning & Interlock Knitting", "count": 12}],
            monthly_capacity=45000,
            certifications=["OEKO-TEX Standard 100"],
        )
        f_margilan = Factory.objects.create(
            name="Margilan FineKnit",
            region="Fergana (Margilan)",
            machines=[{"type": "Jet Dyeing & Stenter Line", "count": 4}],
            monthly_capacity=38000,
            certifications=["ISO 9001:2015"],
        )
        f_andijan = Factory.objects.create(
            name="Andijan Garment Hub",
            region="Andijan",
            machines=[{"type": "Overlock & Coverstitch Sewing Lines", "count": 28}],
            monthly_capacity=50000,
            certifications=["BSCI", "OEKO-TEX Standard 100"],
        )

        # 3. 25 Workers across 5 skills in Nurafshon Trikotaj
        # Note: knitting has 4 workers (192h/wk) with light W1 load -> triggers idle capacity monetization tip!
        # sewing has 10 workers (456h/wk) with heavy W1 load (>540h) -> triggers >10% skill gap alert!
        workers_spec = [
            # Knitting (4 workers = 192h/wk)
            ("Azizbek Rahimov", "knitting", "day", 48),
            ("Sardor Mahmudov", "knitting", "day", 48),
            ("bekzod Turgunov", "knitting", "evening", 48),
            ("Jasur Karimov", "knitting", "day", 48),
            # Cutting (3 workers = 144h/wk)
            ("Otabek Nishonov", "cutting", "day", 48),
            ("Dilshod Yuldashev", "cutting", "day", 48),
            ("Farrukh Sobirov", "cutting", "flexible", 48),
            # Sewing (10 workers = 456h/wk; two on partial 36h availability)
            ("Gulnora Usmanova", "sewing", "day", 48),
            ("Malika Abdullaeva", "sewing", "day", 48),
            ("Zarina Toshmatova", "sewing", "day", 48),
            ("Nilufar Qodirova", "sewing", "day", 48),
            ("Feruza Holmatova", "sewing", "day", 48),
            ("Shahnoza Umarova", "sewing", "day", 48),
            ("DildoraErgasheva", "sewing", "evening", 48),
            ("Madina Rasulova", "sewing", "evening", 48),
            ("Sevara Mirzayeva", "sewing", "day", 36),
            ("Umida Nazarova", "sewing", "day", 36),
            # Dyeing & Finishing (4 workers = 192h/wk)
            ("Rustam Alimov", "dyeing_finishing", "day", 48),
            ("Sherzod Kadirov", "dyeing_finishing", "day", 48),
            ("Ulugbek Sattorov", "dyeing_finishing", "evening", 48),
            ("Sanjar Jurayev", "dyeing_finishing", "day", 48),
            # Quality & Packing (4 workers = 192h/wk)
            ("Mohira Saidova", "quality_packing", "day", 48),
            ("Barno Ismoilova", "quality_packing", "day", 48),
            ("Kamola Sharipova", "quality_packing", "day", 48),
            ("Nodira Mamadalieva", "quality_packing", "flexible", 48),
        ]
        for w_name, sk, sh, hrs in workers_spec:
            Worker.objects.create(
                factory=primary,
                name=w_name[:1].upper() + w_name[1:].replace("Ergasheva", " Ergasheva"),
                skill=sk,
                shift=sh,
                available_hours_per_week=Decimal(str(hrs)),
            )

        # 4. Clients
        c_poland = Client.objects.create(
            factory=primary,
            name="Baltika Kids Retail",
            country="Poland",
            contact="anna.kowalska@baltikakids.pl | +48 22 509 1120",
            payment_terms_days=21,
        )
        c_kazakh = Client.objects.create(
            factory=primary,
            name="Almaty Moda Group",
            country="Kazakhstan",
            contact="timur.s@almatymoda.kz | +7 727 311 4088",
            payment_terms_days=15,
        )
        c_germany = Client.objects.create(
            factory=primary,
            name="Berlin EcoBasics GmbH",
            country="Germany",
            contact="m.weber@ecobasics.de | +49 30 884 2091",
            payment_terms_days=30,
        )
        c_tashkent = Client.objects.create(
            factory=primary,
            name="Tashkent Uniform Trade",
            country="Uzbekistan",
            contact="sherali@uzuniform.uz | +998 90 945 2210",
            payment_terms_days=14,
        )
        c_russia = Client.objects.create(
            factory=primary,
            name="Nordic Star Apparel",
            country="Russia",
            contact="zakupki@nordicstar.ru | +7 495 771 3902",
            payment_terms_days=20,
        )

        # 5. Products
        p_kids_set = Product.objects.create(
            name="Kids' OEKO-TEX Interlock Set",
            name_uz="Bolalar OEKO-TEX interlok to'plami",
            category="knitwear",
            unit="pcs",
            default_material_type="Combed Cotton Interlock 30/1",
            material_per_unit=Decimal("0.240"),
            estimated_material_unit_cost=Decimal("4.20"),
        )
        p_hoodie = Product.objects.create(
            name="Brushed 3-Thread Fleece Hoodie",
            name_uz="3-ipli futer xudi",
            category="knitwear",
            unit="pcs",
            default_material_type="3-Thread Brushed Fleece 330gsm",
            material_per_unit=Decimal("0.520"),
            estimated_material_unit_cost=Decimal("4.60"),
        )
        p_tee = Product.objects.create(
            name="Men's Cotton-Elastane Crewneck Tee",
            name_uz="Erkaklar paxta-elastan futbolkasi",
            category="knitwear",
            unit="pcs",
            default_material_type="Cotton-Elastane Jersey 95/5",
            material_per_unit=Decimal("0.210"),
            estimated_material_unit_cost=Decimal("4.35"),
        )
        p_polo = Product.objects.create(
            name="Corporate Piqué Polo Shirt",
            name_uz="Korporativ pike polo ko'ylak",
            category="workwear",
            unit="pcs",
            default_material_type="Cotton-Poly Piqué 210gsm",
            material_per_unit=Decimal("0.260"),
            estimated_material_unit_cost=Decimal("3.85"),
        )
        p_romper = Product.objects.create(
            name="Infant Organic Rib Romper",
            name_uz="Chaqaloqlar ribana kombinezoni",
            category="knitwear",
            unit="pcs",
            default_material_type="2x2 Cotton Rib",
            material_per_unit=Decimal("0.170"),
            estimated_material_unit_cost=Decimal("4.50"),
        )

        # 6. Materials in Nurafshon Warehouse (note Navy Interlock has 320 kg vs 672 kg required -> 352 kg shortage!)
        materials_data = [
            ("Combed Cotton Interlock 30/1", "Navy", "Grade A (OEKO-TEX)", "320.00", "kg", "4.20", "Warehouse A - Rack 1"),
            ("Combed Cotton Interlock 30/1", "Ecru / White", "Grade A (OEKO-TEX)", "940.00", "kg", "4.05", "Warehouse A - Rack 2"),
            ("3-Thread Brushed Fleece 330gsm", "Heather Grey", "Grade A", "2100.00", "kg", "4.60", "Warehouse B - Bay 1"),
            ("Cotton-Elastane Jersey 95/5", "Jet Black", "Compact Grade A", "680.00", "kg", "4.35", "Warehouse A - Rack 4"),
            ("Cotton-Poly Piqué 210gsm", "Royal Blue", "Grade A", "750.00", "kg", "3.85", "Warehouse B - Bay 3"),
            ("2x2 Cotton Rib", "Sage Green", "Grade A (OEKO-TEX)", "480.00", "kg", "4.50", "Warehouse A - Rack 5"),
        ]
        for m_type, col, grd, qty, unit, cost, loc in materials_data:
            Material.objects.create(
                factory=primary,
                type=m_type,
                color=col,
                grade=grd,
                qty=Decimal(qty),
                unit=unit,
                cost_per_unit=Decimal(cost),
                location=loc,
            )

        now = timezone.now()
        today = timezone.localdate()

        # 7. Orders (9 realistic orders)
        # ORDER 101: HIGH RISK — Material Shortage (Navy Interlock short by 352 kg!)
        o1 = Order.objects.create(
            factory=primary,
            order_number="ORD-2026-101",
            client=c_poland,
            product=p_kids_set,
            qty=2800,
            unit_price=Decimal("4.85"),
            order_date=today - timedelta(days=10),
            deadline=today + timedelta(days=4),
            status="in_production",
            required_material_type="Combed Cotton Interlock 30/1",
            required_material_color="Navy",
            required_material_qty=Decimal("672.00"),
            notes="Priority EU GSP+ retail launch; strict delivery window.",
        )
        st1 = schedule_order_stages(o1)
        st1[0].status = "done"
        st1[0].progress_pct = 100
        st1[0].actual_start = st1[0].planned_start
        st1[0].actual_end = st1[0].planned_end + timedelta(hours=5)
        st1[0].save()
        st1[1].status = "blocked"
        st1[1].progress_pct = 45
        st1[1].actual_start = now - timedelta(days=2)
        st1[1].blocked_reason = "Short 352 kg of Navy Combed Cotton Interlock 30/1; supplier delivery slipped"
        st1[1].save()

        # ORDER 102: HIGH RISK — Skill Shortage on Sewing!
        o2 = Order.objects.create(
            factory=primary,
            order_number="ORD-2026-102",
            client=c_kazakh,
            product=p_hoodie,
            qty=3200,
            unit_price=Decimal("7.40"),
            order_date=today - timedelta(days=12),
            deadline=today + timedelta(days=5),
            status="in_production",
            required_material_type="3-Thread Brushed Fleece 330gsm",
            required_material_color="Heather Grey",
            required_material_qty=Decimal("1664.00"),
            notes="Winter drop for Almaty retail stores.",
        )
        st2 = schedule_order_stages(o2)
        for idx in (0, 1):
            st2[idx].status = "done"
            st2[idx].progress_pct = 100
            st2[idx].actual_start = st2[idx].planned_start
            st2[idx].actual_end = st2[idx].planned_end + timedelta(hours=6)
            st2[idx].save()
        st2[2].status = "blocked"
        st2[2].progress_pct = 30
        st2[2].actual_start = now - timedelta(days=2)
        st2[2].blocked_reason = "Sewing line bottleneck (122% weekly load) and 2 operators on sick leave"
        st2[2].save()

        # ORDER 103: MEDIUM RISK — Tight buffer (< 20%)
        o3 = Order.objects.create(
            factory=primary,
            order_number="ORD-2026-103",
            client=c_germany,
            product=p_tee,
            qty=2400,
            unit_price=Decimal("3.95"),
            order_date=today - timedelta(days=8),
            deadline=today + timedelta(days=8),
            status="in_production",
            required_material_type="Cotton-Elastane Jersey 95/5",
            required_material_color="Jet Black",
            required_material_qty=Decimal("504.00"),
        )
        st3 = schedule_order_stages(o3)
        st3[0].status = "done"
        st3[0].progress_pct = 100
        st3[0].actual_start = st3[0].planned_start
        st3[0].actual_end = st3[0].planned_end + timedelta(hours=3)
        st3[0].save()
        st3[1].status = "done"
        st3[1].progress_pct = 100
        st3[1].actual_start = st3[1].planned_start
        st3[1].actual_end = st3[1].planned_end + timedelta(hours=2)
        st3[1].save()
        st3[2].status = "active"
        st3[2].progress_pct = 15
        st3[2].actual_start = now - timedelta(days=1)
        st3[2].save()

        # ORDER 104: LOW RISK — Active Workwear order (also contributes to W1/W2 sewing demand)
        o4 = Order.objects.create(
            factory=primary,
            order_number="ORD-2026-104",
            client=c_tashkent,
            product=p_polo,
            qty=2200,
            unit_price=Decimal("5.20"),
            order_date=today - timedelta(days=5),
            deadline=today + timedelta(days=13),
            status="in_production",
            required_material_type="Cotton-Poly Piqué 210gsm",
            required_material_color="Royal Blue",
            required_material_qty=Decimal("572.00"),
        )
        st4 = schedule_order_stages(o4)
        st4[0].status = "done"
        st4[0].progress_pct = 100
        st4[0].actual_start = st4[0].planned_start
        st4[0].actual_end = st4[0].planned_end
        st4[0].save()
        st4[1].status = "active"
        st4[1].progress_pct = 35
        st4[1].actual_start = now - timedelta(hours=18)
        st4[1].save()

        # ORDER 105: LOW RISK — Infant Romper (in_production)
        o5 = Order.objects.create(
            factory=primary,
            order_number="ORD-2026-105",
            client=c_poland,
            product=p_romper,
            qty=2000,
            unit_price=Decimal("4.30"),
            order_date=today - timedelta(days=3),
            deadline=today + timedelta(days=17),
            status="in_production",
            required_material_type="2x2 Cotton Rib",
            required_material_color="Sage Green",
            required_material_qty=Decimal("340.00"),
        )
        st5 = schedule_order_stages(o5)
        st5[0].status = "active"
        st5[0].progress_pct = 50
        st5[0].actual_start = now - timedelta(hours=12)
        st5[0].save()

        # ORDER 106: NEW Order — scheduled for Weeks 2-3
        o6 = Order.objects.create(
            factory=primary,
            order_number="ORD-2026-106",
            client=c_russia,
            product=p_kids_set,
            qty=3000,
            unit_price=Decimal("4.75"),
            order_date=today - timedelta(days=1),
            deadline=today + timedelta(days=22),
            status="new",
            required_material_type="Combed Cotton Interlock 30/1",
            required_material_color="Ecru / White",
            required_material_qty=Decimal("720.00"),
        )
        schedule_order_stages(o6)

        # ORDER 107: SHIPPED Order (has OVERDUE balance invoice from Tashkent Uniform Trade!)
        o7 = Order.objects.create(
            factory=primary,
            order_number="ORD-2026-107",
            client=c_tashkent,
            product=p_polo,
            qty=2500,
            unit_price=Decimal("5.10"),
            order_date=today - timedelta(days=28),
            deadline=today - timedelta(days=10),
            status="shipped",
            required_material_type="Cotton-Poly Piqué 210gsm",
            required_material_color="Royal Blue",
            required_material_qty=Decimal("650.00"),
        )
        st7 = schedule_order_stages(o7)
        for st in st7:
            st.status = "done"
            st.progress_pct = 100
            st.actual_start = st.planned_start
            st.actual_end = st.planned_end + timedelta(hours=4)
            st.save()

        # ORDER 108 & 109: DELIVERED Orders (give realistic ~1.12x historical slip factor)
        o8 = Order.objects.create(
            factory=primary,
            order_number="ORD-2026-108",
            client=c_germany,
            product=p_tee,
            qty=3000,
            unit_price=Decimal("3.90"),
            order_date=today - timedelta(days=40),
            deadline=today - timedelta(days=18),
            status="delivered",
            required_material_type="Cotton-Elastane Jersey 95/5",
            required_material_color="Jet Black",
            required_material_qty=Decimal("630.00"),
        )
        st8 = schedule_order_stages(o8)
        for st in st8:
            st.status = "done"
            st.progress_pct = 100
            st.actual_start = st.planned_start
            dur = st.planned_end - st.planned_start
            st.actual_end = st.planned_start + timedelta(seconds=dur.total_seconds() * 1.12)
            st.save()

        o9 = Order.objects.create(
            factory=primary,
            order_number="ORD-2026-109",
            client=c_kazakh,
            product=p_hoodie,
            qty=1800,
            unit_price=Decimal("7.30"),
            order_date=today - timedelta(days=45),
            deadline=today - timedelta(days=24),
            status="delivered",
            required_material_type="3-Thread Brushed Fleece 330gsm",
            required_material_color="Heather Grey",
            required_material_qty=Decimal("936.00"),
        )
        st9 = schedule_order_stages(o9)
        for st in st9:
            st.status = "done"
            st.progress_pct = 100
            st.actual_start = st.planned_start
            dur = st.planned_end - st.planned_start
            st.actual_end = st.planned_start + timedelta(seconds=dur.total_seconds() * 1.10)
            st.save()

        # 8. Payments (6 realistic payments, including 1 overdue!)
        Payment.objects.create(
            order=o7,
            amount=Decimal("4350.00"),
            label="35% Deposit",
            due_date=today - timedelta(days=25),
            paid_date=today - timedelta(days=25),
        )
        Payment.objects.create(
            order=o7,
            amount=Decimal("8400.00"),
            label="65% Delivery Balance (OVERDUE)",
            due_date=today - timedelta(days=9),
            paid_date=None,
        )
        Payment.objects.create(
            order=o1,
            amount=Decimal("5432.00"),
            label="40% Advance Deposit",
            due_date=today - timedelta(days=8),
            paid_date=today - timedelta(days=8),
        )
        Payment.objects.create(
            order=o1,
            amount=Decimal("8148.00"),
            label="60% Dispatch Balance",
            due_date=today + timedelta(days=6),
            paid_date=None,
        )
        Payment.objects.create(
            order=o2,
            amount=Decimal("9472.00"),
            label="40% Advance Deposit",
            due_date=today - timedelta(days=10),
            paid_date=today - timedelta(days=9),
        )
        Payment.objects.create(
            order=o8,
            amount=Decimal("11700.00"),
            label="100% Export Invoice",
            due_date=today - timedelta(days=14),
            paid_date=today - timedelta(days=15),
        )

        # 9. Exchange Listings (7 listings across 3 partner factories!)
        Listing.objects.create(
            factory=f_chust,
            kind="material",
            item_name="Combed Cotton Interlock 30/1",
            color="Navy",
            grade="Grade A (OEKO-TEX)",
            qty=Decimal("420.00"),
            unit="kg",
            price=Decimal("4.15"),
            location="Chust Industrial Zone, Namangan",
            distance_km=18,
            description="Fresh reactive-dyed Navy interlock lot (OEKO-TEX dye house certificate). Ready for same-day pickup.",
            status="open",
        )
        Listing.objects.create(
            factory=f_margilan,
            kind="material",
            item_name="Combed Cotton Interlock 30/1",
            color="Navy",
            grade="Grade A",
            qty=Decimal("600.00"),
            unit="kg",
            price=Decimal("4.05"),
            location="Margilan Textile Park, Fergana",
            distance_km=74,
            description="Surplus export lot from completed Polish kids wear contract; 195 gsm.",
            status="open",
        )
        Listing.objects.create(
            factory=f_andijan,
            kind="capacity",
            item_name="4-Thread Overlock & Coverstitch Sewing Line (12 operators)",
            color="",
            grade="ISO 9001 / BSCI",
            qty=Decimal("160.00"),
            unit="hours",
            price=Decimal("5.20"),
            location="Andijan Northern Zone",
            distance_km=65,
            description="Available next 10 days between seasonal drops; experienced on fleece hoodies & kids knitwear.",
            status="open",
        )
        Listing.objects.create(
            factory=f_chust,
            kind="remnant",
            item_name="2x2 Cotton-Elastane Rib Cuff Rolls",
            color="Heather Grey & Black Mix",
            grade="End-of-Roll A-",
            qty=Decimal("185.00"),
            unit="kg",
            price=Decimal("2.90"),
            location="Chust, Namangan",
            distance_km=18,
            description="Clean 8–15 kg roll ends suitable for hoodie cuffs, collars, and waistbands.",
            status="open",
        )
        Listing.objects.create(
            factory=f_margilan,
            kind="material",
            item_name="Compact Combed Cotton Yarn Ne 30/1",
            color="Raw Ecru",
            grade="Uster 5%",
            qty=Decimal("1500.00"),
            unit="kg",
            price=Decimal("3.35"),
            location="Margilan, Fergana",
            distance_km=74,
            description="Ring-spun compact knitting yarn on cones, waxed for 28G–32G circular machines.",
            status="open",
        )
        Listing.objects.create(
            factory=f_andijan,
            kind="remnant",
            item_name="3-Thread Brushed Fleece Panels / Roll Ends",
            color="Olive & Charcoal",
            grade="Grade A Remnant",
            qty=Decimal("240.00"),
            unit="kg",
            price=Decimal("3.10"),
            location="Andijan City",
            distance_km=65,
            description="330 gsm fleece roll remnants (12–25 m lengths), ideal for kids joggers or contrast panels.",
            status="open",
        )
        Listing.objects.create(
            factory=f_margilan,
            kind="capacity",
            item_name="HT Jet Reactive Dyeing + Stenter Finishing",
            color="Dark & Medium Shades",
            grade="OEKO-TEX Dyes",
            qty=Decimal("3500.00"),
            unit="kg",
            price=Decimal("1.15"),
            location="Margilan, Fergana",
            distance_km=74,
            description="Open dye-house slot mid-week for cotton jersey, rib, or French terry.",
            status="reserved",
        )

        # Warm up cached insights so first demo load is instant & offline-ready
        get_delay_risk_insights(primary, force_refresh=True)
        get_skill_gap_insights(primary, weeks=4)
        get_cash_insights(primary, force_refresh=True)
        get_exchange_matches(primary, force_refresh=True)
        get_daily_digest(primary, force_refresh=True)
        get_market_advisor_recommendations(
            primary,
            {
                "factory_name": primary.name,
                "region": primary.region,
                "machines": primary.machines,
                "fabrics": primary.fabrics_handled,
                "monthly_capacity": primary.monthly_capacity,
                "certifications": primary.certifications,
                "current_product_mix": "Basic cotton T-shirts, children's knit sets, fleece sweatshirts",
            },
            force_refresh=True,
        )

    return primary


class Command(BaseCommand):
    help = "Seeds realistic Namangan knitwear factory data for the TextilePilot hackathon demo."

    def handle(self, *args, **options):
        factory = seed_all_demo_data()
        self.stdout.write(
            self.style.SUCCESS(
                f"Seeded TextilePilot demo data for '{factory.name}' ({factory.region}) successfully!"
            )
        )
