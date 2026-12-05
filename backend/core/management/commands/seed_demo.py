from datetime import datetime, time, timedelta
from decimal import Decimal
from django.core.management.base import BaseCommand
from django.db import transaction
from django.utils import timezone

from html import escape as xml_escape
from urllib.parse import quote
from core.models import (
    AIInsight,
    Appointment,
    Client,
    CrmDeal,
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


def make_studio_visual(title: str, subtitle: str, badge: str, c1: str, c2: str, accent: str, mode: str = "garment") -> str:
    safe_title = xml_escape(title)
    safe_subtitle = xml_escape(subtitle)
    safe_badge = xml_escape(badge)
    motif = ""
    if mode == "garment":
        motif = f"""
        <g transform="translate(260, 58)">
          <path d="M70,22 L105,8 L155,8 L190,22 L232,68 L200,98 L176,74 L176,208 L84,208 L84,74 L60,98 L28,68 Z"
                fill="{accent}" fill-opacity="0.22" stroke="{accent}" stroke-width="3" stroke-linejoin="round"/>
          <path d="M105,8 Q130,32 155,8" fill="none" stroke="#ffffff" stroke-opacity="0.7" stroke-width="2.5"/>
          <line x1="84" y1="188" x2="176" y2="188" stroke="#ffffff" stroke-opacity="0.35" stroke-dasharray="5,4" stroke-width="1.5"/>
          <circle cx="130" cy="95" r="28" fill="#ffffff" fill-opacity="0.08" stroke="#ffffff" stroke-opacity="0.25" stroke-width="1.5"/>
        </g>
        """
    elif mode == "swatch":
        motif = f"""
        <g transform="translate(275, 58)">
          <rect x="20" y="16" width="190" height="190" rx="22" fill="{accent}" fill-opacity="0.28" stroke="#ffffff" stroke-opacity="0.4" stroke-width="2"/>
          <path d="M40,56 L190,56 M40,96 L190,96 M40,136 L190,136 M40,176 L190,176 M70,32 L70,192 M115,32 L115,192 M160,32 L160,192"
                stroke="#ffffff" stroke-opacity="0.28" stroke-width="2" stroke-dasharray="6,6"/>
          <rect x="130" y="142" width="68" height="48" rx="8" fill="#0f172a" fill-opacity="0.75" stroke="#ffffff" stroke-opacity="0.3"/>
          <text x="164" y="171" fill="#ffffff" font-family="Inter, system-ui, sans-serif" font-size="13" font-weight="700" text-anchor="middle">GRADE A</text>
        </g>
        """
    else:
        motif = f"""
        <g transform="translate(270, 62)">
          <rect x="24" y="18" width="188" height="184" rx="16" fill="#0f172a" fill-opacity="0.55" stroke="#ffffff" stroke-opacity="0.3" stroke-width="2"/>
          <line x1="48" y1="58" x2="188" y2="58" stroke="{accent}" stroke-width="3"/>
          <line x1="48" y1="92" x2="168" y2="92" stroke="#ffffff" stroke-opacity="0.5" stroke-width="2"/>
          <line x1="48" y1="122" x2="180" y2="122" stroke="#ffffff" stroke-opacity="0.35" stroke-width="2"/>
          <line x1="48" y1="152" x2="144" y2="152" stroke="#ffffff" stroke-opacity="0.35" stroke-width="2"/>
          <circle cx="176" cy="158" r="18" fill="{accent}" fill-opacity="0.4" stroke="#ffffff" stroke-opacity="0.6" stroke-width="1.5"/>
        </g>
        """
    svg = f"""<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 540 340" width="540" height="340">
      <defs>
        <linearGradient id="bg" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stop-color="{c1}"/>
          <stop offset="100%" stop-color="{c2}"/>
        </linearGradient>
      </defs>
      <rect width="540" height="340" rx="20" fill="url(#bg)"/>
      <circle cx="460" cy="60" r="150" fill="{accent}" fill-opacity="0.16"/>
      <circle cx="70" cy="300" r="120" fill="#ffffff" fill-opacity="0.05"/>
      {motif}
      <rect x="28" y="28" width="142" height="28" rx="14" fill="#ffffff" fill-opacity="0.14" stroke="#ffffff" stroke-opacity="0.24"/>
      <text x="99" y="46" fill="#ffffff" font-family="Inter, system-ui, sans-serif" font-size="11" font-weight="700" letter-spacing="0.06em" text-anchor="middle">{safe_badge}</text>
      <text x="28" y="256" fill="#ffffff" font-family="Inter, system-ui, sans-serif" font-size="22" font-weight="700">{safe_title}</text>
      <text x="28" y="284" fill="#cbd5e1" font-family="Inter, system-ui, sans-serif" font-size="13" font-weight="500">{safe_subtitle}</text>
      <text x="28" y="312" fill="{accent}" font-family="monospace" font-size="11" font-weight="600">NURAFSHON TRIKOTAJ STUDIO · NAMANGAN</text>
    </svg>"""
    return "data:image/svg+xml;utf8," + quote(svg)


def seed_all_demo_data():
    with transaction.atomic():
        AIInsight.objects.all().delete()
        Appointment.objects.all().delete()
        CrmDeal.objects.all().delete()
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
            latitude=40.9983,
            longitude=71.6726,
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
            latitude=41.0011,
            longitude=71.2378,
            machines=[{"type": "Ring Spinning & Interlock Knitting", "count": 12}],
            monthly_capacity=45000,
            certifications=["OEKO-TEX Standard 100"],
        )
        f_margilan = Factory.objects.create(
            name="Margilan FineKnit",
            region="Fergana (Margilan)",
            latitude=40.4716,
            longitude=71.7247,
            machines=[{"type": "Jet Dyeing & Stenter Line", "count": 4}],
            monthly_capacity=38000,
            certifications=["ISO 9001:2015"],
        )
        f_andijan = Factory.objects.create(
            name="Andijan Garment Hub",
            region="Andijan",
            latitude=40.7821,
            longitude=72.3442,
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
            city="Warsaw",
            contact="Anna Kowalska",
            email="anna.kowalska@baltikakids.pl",
            phone="+48 22 509 1120",
            company_tier="vip",
            payment_terms_days=21,
            annual_volume_usd=Decimal("184000.00"),
            latitude=52.2297,
            longitude=21.0122,
            avatar_color="#4F46E5",
            notes_html="<p><strong>EU GSP+ Flagship Buyer.</strong> Strict needle-detector &amp; OEKO-TEX Class I babywear compliance. Prefers split 40/60 LC terms.</p>",
        )
        c_kazakh = Client.objects.create(
            factory=primary,
            name="Almaty Moda Group",
            country="Kazakhstan",
            city="Almaty",
            contact="Timur Suleimenov",
            email="timur.s@almatymoda.kz",
            phone="+7 727 311 4088",
            company_tier="vip",
            payment_terms_days=15,
            annual_volume_usd=Decimal("162000.00"),
            latitude=43.2220,
            longitude=76.8512,
            avatar_color="#0EA5E9",
            notes_html="<p>Regional retail chain (18 stores). Fast 48-hour truck transit from Namangan via Tashkent corridor.</p>",
        )
        c_germany = Client.objects.create(
            factory=primary,
            name="Berlin EcoBasics GmbH",
            country="Germany",
            city="Berlin",
            contact="Markus Weber",
            email="m.weber@ecobasics.de",
            phone="+49 30 884 2091",
            company_tier="enterprise",
            payment_terms_days=30,
            annual_volume_usd=Decimal("240000.00"),
            latitude=52.5200,
            longitude=13.4050,
            avatar_color="#059669",
            notes_html="<p>Sustainable D2C &amp; wholesale essentials brand. Requires <strong>compact combed cotton</strong> with &lt;3% dimensional shrinkage.</p>",
        )
        c_tashkent = Client.objects.create(
            factory=primary,
            name="Tashkent Uniform Trade",
            country="Uzbekistan",
            city="Tashkent",
            contact="Sherali Rakhmatov",
            email="sherali@uzuniform.uz",
            phone="+998 90 945 2210",
            company_tier="growth",
            payment_terms_days=14,
            annual_volume_usd=Decimal("94000.00"),
            latitude=41.2995,
            longitude=69.2401,
            avatar_color="#D97706",
            notes_html="<p>Corporate piqué polo &amp; logistics workwear distributor. Currently has $8,400 balance invoice overdue by 9 days.</p>",
        )
        c_russia = Client.objects.create(
            factory=primary,
            name="Nordic Star Apparel",
            country="Russia",
            city="Moscow",
            contact="Elena Morozova",
            email="zakupki@nordicstar.ru",
            phone="+7 495 771 3902",
            company_tier="growth",
            payment_terms_days=20,
            annual_volume_usd=Decimal("118000.00"),
            latitude=55.7558,
            longitude=37.6173,
            avatar_color="#7C3AED",
            notes_html="<p>Seasonal children's &amp; fleece collection buyer; recurring quarterly replenishment orders.</p>",
        )
        c_italy = Client.objects.create(
            factory=primary,
            name="Milan Bambino Studio",
            country="Italy",
            city="Milan",
            contact="Giulia Conti",
            email="g.conti@bambinostudio.it",
            phone="+39 02 8942 7710",
            company_tier="prospect",
            payment_terms_days=30,
            annual_volume_usd=Decimal("78000.00"),
            latitude=45.4642,
            longitude=9.1900,
            avatar_color="#E11D48",
            notes_html="<p>Boutique organic infantwear label evaluating Uzbek GSP+ knitwear suppliers for AW27.</p>",
        )

        # 5. Products
        p_kids_set = Product.objects.create(
            sku="NT-KIDS-101",
            name="Kids' OEKO-TEX Interlock Set",
            name_uz="Bolalar OEKO-TEX interlok to'plami",
            category="knitwear",
            unit="pcs",
            default_material_type="Combed Cotton Interlock 30/1",
            material_per_unit=Decimal("0.240"),
            estimated_material_unit_cost=Decimal("4.20"),
            target_export_price=Decimal("4.95"),
            gsm=195,
            moq=1500,
            lead_time_days=16,
            rich_description=(
                "<h3>EU GSP+ Baby &amp; Kids 2-Piece Interlock Set</h3>"
                "<p>Engineered on <strong>28G circular interlock machines</strong> using ring-spun Uzbek compact combed cotton (Ne 30/1). "
                "Soft enzyme-washed handfeel compliant with <strong>OEKO-TEX Standard 100 Class I</strong>.</p>"
                "<ul><li><strong>Seam Construction:</strong> 4-thread Juki overlock + 3-needle flatlock comfort waistband</li>"
                "<li><strong>Colorfastness:</strong> Reactive dye grade 4.5+ wash &amp; rub</li>"
                "<li><strong>Safety:</strong> Nickel-free YKK shoulder snaps + 1.0mm ferrous needle detector pass</li></ul>"
            ),
            specs={
                "composition": "100% Combed Cotton Interlock Ne 30/1",
                "shrinkage": "< 3.5% lengthwise / widthwise",
                "gauge": "28G Circular Double-Knit",
                "packaging": "Individual recycled PE polybag + EAN-13 barcode carton",
            },
            gallery=[
                make_studio_visual("Kids' Interlock Set", "2-Piece Crew + Jogger · 195 GSM OEKO-TEX", "SKU NT-KIDS-101", "#1e1b4b", "#312e81", "#818cf8", "garment"),
                make_studio_visual("Navy Interlock 30/1", "Macro Double-Knit Swatch · Reactive Dye", "FABRIC SWATCH", "#0f172a", "#1e293b", "#38bdf8", "swatch"),
                make_studio_visual("Tech Pack & QC Spec", "Needle Detector + YKK Nickel-Free Snaps", "COMPLIANCE SPEC", "#111827", "#1f2937", "#34d399", "spec"),
            ],
        )
        p_hoodie = Product.objects.create(
            sku="NT-FLC-330",
            name="Brushed 3-Thread Fleece Hoodie",
            name_uz="3-ipli futer xudi",
            category="knitwear",
            unit="pcs",
            default_material_type="3-Thread Brushed Fleece 330gsm",
            material_per_unit=Decimal("0.520"),
            estimated_material_unit_cost=Decimal("4.60"),
            target_export_price=Decimal("7.50"),
            gsm=330,
            moq=1000,
            lead_time_days=20,
            rich_description=(
                "<h3>Heavyweight 330 GSM Diagonal Brushed Fleece Hoodie</h3>"
                "<p>High-loft interior fleece brushed on twin-drum raising lines for zero-pilling warmth across CIS &amp; Northern EU winter retail programs.</p>"
                "<ul><li><strong>Hood:</strong> Double-lined self-fabric hood with bartacked drawcord eyelets</li>"
                "<li><strong>Trim:</strong> 2x2 cotton-elastane recovery rib cuffs &amp; hem (420 GSM)</li>"
                "<li><strong>Stitching:</strong> Straddle coverstitch on armholes, kangaroo pocket &amp; shoulders</li></ul>"
            ),
            specs={
                "composition": "80% Combed Cotton / 20% Polyester Low-Shrinkage Fleece",
                "shrinkage": "< 3.0% tumble dry",
                "gauge": "20G 3-Thread Diagonal Terry",
                "packaging": "20 pcs solid/assorted export master carton",
            },
            gallery=[
                make_studio_visual("3-Thread Fleece Hoodie", "Heavyweight 330 GSM · Anti-Pill Brushed", "SKU NT-FLC-330", "#0f172a", "#334155", "#f59e0b", "garment"),
                make_studio_visual("Heather Grey 330 GSM", "Lofted Fleece Back + Compact Face", "FLEECE SWATCH", "#18181b", "#27272a", "#a78bfa", "swatch"),
                make_studio_visual("Coverstitch & Rib Spec", "3-Needle Straddle Seam · 2x2 Recovery Rib", "CONSTRUCTION", "#090d16", "#1e293b", "#38bdf8", "spec"),
            ],
        )
        p_tee = Product.objects.create(
            sku="NT-JRS-185",
            name="Men's Cotton-Elastane Crewneck Tee",
            name_uz="Erkaklar paxta-elastan futbolkasi",
            category="knitwear",
            unit="pcs",
            default_material_type="Cotton-Elastane Jersey 95/5",
            material_per_unit=Decimal("0.210"),
            estimated_material_unit_cost=Decimal("4.35"),
            target_export_price=Decimal("4.10"),
            gsm=185,
            moq=2000,
            lead_time_days=14,
            rich_description=(
                "<h3>Compact Stretch Crewneck Essential Tee</h3>"
                "<p>Tailored retail silhouette with 5% Lycra recovery and silicone bio-polish finish for D2C eco-basics brands.</p>"
                "<ul><li><strong>Collar:</strong> 1x1 rib bind with shoulder-to-shoulder chainstitch tape</li>"
                "<li><strong>Surface:</strong> Singed &amp; bio-polished zero-torque jersey</li></ul>"
            ),
            specs={
                "composition": "95% Compact Cotton / 5% Elastane",
                "shrinkage": "< 2.5% pre-shrunk stenter",
                "gauge": "28G Single Jersey",
                "packaging": "Folded with tissue insert, 50 pcs/carton",
            },
            gallery=[
                make_studio_visual("Cotton-Elastane Tee", "95/5 Compact Bio-Polished · 185 GSM", "SKU NT-JRS-185", "#022c22", "#064e3b", "#34d399", "garment"),
                make_studio_visual("Jet Black Compact 95/5", "4-Way Recovery Single Jersey", "JERSEY SWATCH", "#09090b", "#18181b", "#10b981", "swatch"),
                make_studio_visual("D2C Export Folding Spec", "Chainstitch Neck Tape + Heat-Transfer Tag", "PACKING SPEC", "#0f172a", "#1e293b", "#6ee7b7", "spec"),
            ],
        )
        p_polo = Product.objects.create(
            sku="NT-PIQ-210",
            name="Corporate Piqué Polo Shirt",
            name_uz="Korporativ pike polo ko'ylak",
            category="workwear",
            unit="pcs",
            default_material_type="Cotton-Poly Piqué 210gsm",
            material_per_unit=Decimal("0.260"),
            estimated_material_unit_cost=Decimal("3.85"),
            target_export_price=Decimal("5.35"),
            gsm=210,
            moq=1000,
            lead_time_days=15,
            rich_description=(
                "<h3>Industrial-Wash Durable Honeycomb Piqué Polo</h3>"
                "<p>Designed for corporate uniform fleets and hospitality teams requiring 60°C wash durability and crisp flat-knit collars.</p>"
                "<ul><li><strong>Placket:</strong> Reinforced 3-button fused box placket with bartack base</li>"
                "<li><strong>Branding Ready:</strong> High-density chest embroidery &amp; side vents</li></ul>"
            ),
            specs={
                "composition": "65% Combed Cotton / 35% Polyester Piqué",
                "shrinkage": "< 2.0% industrial wash",
                "gauge": "24G Honeycomb Piqué",
                "packaging": "Stand-up collar clip + polybag",
            },
            gallery=[
                make_studio_visual("Corporate Piqué Polo", "210 GSM Honeycomb · Bartack Reinforced", "SKU NT-PIQ-210", "#172554", "#1e3a8a", "#60a5fa", "garment"),
                make_studio_visual("Royal Blue Piqué 210", "Breathable Honeycomb Knit Structure", "PIQUÉ SWATCH", "#0f172a", "#1e3a8a", "#38bdf8", "swatch"),
                make_studio_visual("Placket & Bartack Spec", "Fused Interlining + Flat-Knit Collar", "WORKWEAR SPEC", "#0f172a", "#1e293b", "#93c5fd", "spec"),
            ],
        )
        p_romper = Product.objects.create(
            sku="NT-RIB-170",
            name="Infant Organic Rib Romper",
            name_uz="Chaqaloqlar ribana kombinezoni",
            category="knitwear",
            unit="pcs",
            default_material_type="2x2 Cotton Rib",
            material_per_unit=Decimal("0.170"),
            estimated_material_unit_cost=Decimal("4.50"),
            target_export_price=Decimal("4.45"),
            gsm=200,
            moq=1500,
            lead_time_days=16,
            rich_description=(
                "<h3>2x2 Organic Stretch Rib Infant Sleepsuit &amp; Romper</h3>"
                "<p>Ultra-gentle mechanical stretch rib knit without synthetic spandex, crafted for European boutique newborn collections.</p>"
                "<ul><li><strong>Trim:</strong> Exterior-printed size label (zero neck irritation)</li>"
                "<li><strong>Closure:</strong> Full gusset nickel-free ring snaps</li></ul>"
            ),
            specs={
                "composition": "100% Organic Combed Cotton 2x2 Rib",
                "shrinkage": "< 3.5%",
                "gauge": "18G Fine 2x2 Rib",
                "packaging": "FSC kraft hanger-pack or eco polybag",
            },
            gallery=[
                make_studio_visual("Infant Organic Romper", "2x2 Combed Rib · Class I Newborn Safe", "SKU NT-RIB-170", "#134e4a", "#115e59", "#5eead4", "garment"),
                make_studio_visual("Sage Green 2x2 Rib", "Natural Mechanical Stretch · Soft Hand", "RIB SWATCH", "#0f172a", "#134e4a", "#2dd4bf", "swatch"),
                make_studio_visual("Class I Baby Safety", "Pull-Tested Snaps · Saliva Fastness 5.0", "BABY SAFETY", "#090d16", "#1e293b", "#99f6e4", "spec"),
            ],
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
            latitude=41.0011,
            longitude=71.2378,
            photos=[
                make_studio_visual("Navy Interlock 30/1", "420 kg Lot · Chust SpinTex (18 km)", "MATCH FOR ORD-101", "#1e1b4b", "#1e3a8a", "#60a5fa", "swatch"),
                make_studio_visual("OEKO-TEX Lab Certificate", "Reactive Dye Lot #CH-882 · Ready Today", "CERTIFIED LOT", "#0f172a", "#1e293b", "#34d399", "spec"),
            ],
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
            latitude=40.4716,
            longitude=71.7247,
            photos=[
                make_studio_visual("Surplus Navy Interlock", "600 kg Export Lot · Margilan (74 km)", "MATERIAL LOT", "#0f172a", "#312e81", "#818cf8", "swatch"),
            ],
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
            latitude=40.7821,
            longitude=72.3442,
            photos=[
                make_studio_visual("12-Operator Sewing Line", "160 hrs Available · Andijan Hub (65 km)", "SPARE CAPACITY", "#022c22", "#064e3b", "#34d399", "spec"),
            ],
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
            latitude=41.0085,
            longitude=71.2490,
            photos=[
                make_studio_visual("2x2 Rib Cuff Remnants", "185 kg Roll Ends · Heather & Black", "REMNANT LOT", "#18181b", "#27272a", "#f59e0b", "swatch"),
            ],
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
            latitude=40.4620,
            longitude=71.7110,
            photos=[
                make_studio_visual("Compact Yarn Ne 30/1", "1,500 kg Waxed Cones · Uster 5%", "YARN CONES", "#1c1917", "#292524", "#fbbf24", "swatch"),
            ],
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
            latitude=40.7710,
            longitude=72.3580,
            photos=[
                make_studio_visual("330 GSM Fleece Remnants", "240 kg Olive & Charcoal Roll Ends", "REMNANT LOT", "#14532d", "#1e293b", "#4ade80", "swatch"),
            ],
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
            latitude=40.4810,
            longitude=71.7390,
            photos=[
                make_studio_visual("HT Jet Dyeing + Stenter", "3,500 kg Mid-Week Slot · Margilan", "RESERVED SLOT", "#312e81", "#1e1b4b", "#a78bfa", "spec"),
            ],
            description="Open dye-house slot mid-week for cotton jersey, rib, or French terry.",
            status="reserved",
        )

        # 10. CRM Deals Pipeline (6 active B2B export deals across stages)
        d1 = CrmDeal.objects.create(
            factory=primary,
            client=c_poland,
            product=p_kids_set,
            title="Spring/Summer '27 Kids Interlock Capsule (6,500 pcs)",
            buyer_company="Baltika Kids Retail",
            buyer_country="Poland",
            contact_person="Anna Kowalska",
            contact_email="anna.kowalska@baltikakids.pl",
            stage="contract",
            priority="high",
            estimated_qty=6500,
            estimated_value_usd=Decimal("32175.00"),
            probability_pct=85,
            expected_close_date=today + timedelta(days=5),
            next_action="Sign pro-forma invoice & confirm 40% swift advance",
            notes_html="<p>Buyer approved pre-production gold seal sample. Requesting <strong>GSP+ Rex origin declaration</strong> for duty-free entry into Gdansk/Warsaw.</p>",
            tags=["EU GSP+", "OEKO-TEX", "Repeat Buyer"],
        )
        d2 = CrmDeal.objects.create(
            factory=primary,
            client=c_germany,
            product=p_tee,
            title="Q1 Core Organic Crewneck Replenishment",
            buyer_company="Berlin EcoBasics GmbH",
            buyer_country="Germany",
            contact_person="Markus Weber",
            contact_email="m.weber@ecobasics.de",
            stage="negotiation",
            priority="high",
            estimated_qty=8000,
            estimated_value_usd=Decimal("32800.00"),
            probability_pct=65,
            expected_close_date=today + timedelta(days=9),
            next_action="Confirm 2.5% wash shrinkage lab report on Jet Black & Sage",
            notes_html="<p>Negotiating FOB Tashkent vs DAP Berlin truck freight. Target landed price €4.15/pc.</p>",
            tags=["D2C Essentials", "Germany", "8k MOQ"],
        )
        d3 = CrmDeal.objects.create(
            factory=primary,
            client=c_italy,
            product=p_romper,
            title="Milan Newborn 2x2 Rib Boutique Collection",
            buyer_company="Milan Bambino Studio",
            buyer_country="Italy",
            contact_person="Giulia Conti",
            contact_email="g.conti@bambinostudio.it",
            stage="sample_sent",
            priority="medium",
            estimated_qty=3000,
            estimated_value_usd=Decimal("14100.00"),
            probability_pct=45,
            expected_close_date=today + timedelta(days=14),
            next_action="DHL Express tracking #49281104 delivered — host live fit review",
            notes_html="<p>Sent 6 colorway lab-dips (Oatmeal, Sage, Terracotta) + size 6M/12M counter samples.</p>",
            tags=["Boutique Baby", "DHL Sample", "New Market"],
        )
        CrmDeal.objects.create(
            factory=primary,
            client=c_kazakh,
            product=p_hoodie,
            title="Astana & Almaty Back-to-Campus Fleece Program",
            buyer_company="Almaty Moda Group",
            buyer_country="Kazakhstan",
            contact_person="Timur Suleimenov",
            contact_email="timur.s@almatymoda.kz",
            stage="negotiation",
            priority="medium",
            estimated_qty=4500,
            estimated_value_usd=Decimal("33750.00"),
            probability_pct=70,
            expected_close_date=today + timedelta(days=11),
            next_action="Lock 3-thread fleece yarn allocation for Heather & Navy",
            notes_html="<p>Expanding from 12 to 18 stores; wants custom woven neck labels + puff-print chest graphic.</p>",
            tags=["CIS Retail", "Heavy Fleece"],
        )
        CrmDeal.objects.create(
            factory=primary,
            client=None,
            product=p_polo,
            title="Samarkand Expo Hospitality Staff Uniform Tender",
            buyer_company="SilkRoad Hotels & Resorts",
            buyer_country="Uzbekistan",
            contact_person="Kamoliddin Tursunov",
            contact_email="procurement@silkroadhotels.uz",
            stage="lead",
            priority="medium",
            estimated_qty=3500,
            estimated_value_usd=Decimal("18725.00"),
            probability_pct=30,
            expected_close_date=today + timedelta(days=18),
            next_action="Send piqué GSM swatch card & embroidery cost sheet",
            notes_html="<p>Inbound referral from Uztextileprom trade fair. Needs 4color crest embroidery.</p>",
            tags=["Hospitality", "Domestic B2B"],
        )
        CrmDeal.objects.create(
            factory=primary,
            client=c_russia,
            product=p_kids_set,
            converted_order=o6,
            title="Nordic Star Spring Kids Knitwear Assortment",
            buyer_company="Nordic Star Apparel",
            buyer_country="Russia",
            contact_person="Elena Morozova",
            contact_email="zakupki@nordicstar.ru",
            stage="won",
            priority="high",
            estimated_qty=3000,
            estimated_value_usd=Decimal("14250.00"),
            probability_pct=100,
            expected_close_date=today - timedelta(days=1),
            next_action="Converted to ORD-2026-106 — Knitting scheduled Week 2",
            notes_html="<p>Signed contract &amp; converted directly into production order <strong>ORD-2026-106</strong>.</p>",
            tags=["Closed Won", "ORD-2026-106"],
        )

        # 11. Appointments & Floor Schedule (7 calendar events around today)
        base_dt = timezone.make_aware(datetime.combine(today, time(10, 0)))
        Appointment.objects.create(
            factory=primary,
            client=c_poland,
            deal=d1,
            order=o1,
            title="Baltika Kids — ORD-2026-101 Shortage Recovery & SS27 Contract Call",
            kind="buyer_call",
            start_time=base_dt + timedelta(hours=1),
            end_time=base_dt + timedelta(hours=2),
            location="Google Meet / Export Desk",
            attendees="Anna Kowalska, Dilshod (Cutting Lead), Export Director",
            notes_html="<p>Confirm Chust SpinTex 352 kg Navy Interlock lot reservation &amp; updated air/truck split schedule.</p>",
            status="scheduled",
        )
        Appointment.objects.create(
            factory=primary,
            client=None,
            order=o2,
            title="Sewing Line #2 Bottleneck & Evening Shift Reallocation",
            kind="production_milestone",
            start_time=base_dt + timedelta(days=1, hours=-1),
            end_time=base_dt + timedelta(days=1, hours=0, minutes=30),
            location="Namangan Floor — Sewing Bay B",
            attendees="Gulnora Usmanova, Production Planner",
            notes_html="<p>Review 122% sewing load on ORD-2026-102 and Andijan Garment Hub 160h subcontract option.</p>",
            status="scheduled",
        )
        Appointment.objects.create(
            factory=primary,
            client=c_italy,
            deal=d3,
            title="Milan Bambino — Live 2x2 Organic Rib Sample Fit Session",
            kind="sample_review",
            start_time=base_dt + timedelta(days=2, hours=4),
            end_time=base_dt + timedelta(days=2, hours=5, minutes=30),
            location="Zoom Showroom Camera #1",
            attendees="Giulia Conti, Master Patternmaker Otabek",
            notes_html="<p>Inspectgusset snap spacing and Sage Green lab-dip under D65 lightbox.</p>",
            status="scheduled",
        )
        Appointment.objects.create(
            factory=primary,
            client=c_germany,
            deal=d2,
            title="OEKO-TEX Standard 100 & Berlin EcoBasics Compliance Audit",
            kind="factory_audit",
            start_time=base_dt + timedelta(days=3, hours=0),
            end_time=base_dt + timedelta(days=3, hours=3),
            location="Nurafshon Trikotaj — QC Lab & Dye Archive",
            attendees="Markus Weber (Remote), Hohenstein Inspector",
            notes_html="<p>Verify needle-detection logs, chemical MSD sheets, and compact jersey shrinkage records.</p>",
            status="scheduled",
        )
        Appointment.objects.create(
            factory=primary,
            client=c_poland,
            order=o1,
            title="ORD-2026-101 Export Truck Loading & Customs Seal",
            kind="shipment",
            start_time=base_dt + timedelta(days=4, hours=5),
            end_time=base_dt + timedelta(days=4, hours=7),
            location="Loading Dock #1 — Namangan",
            attendees="Mohira Saidova (QC Lead), TIR Carrier",
            notes_html="<p>Final carton metal-detector scan + EUR.1 / GSP+ invoice pack handover.</p>",
            status="scheduled",
        )
        Appointment.objects.create(
            factory=primary,
            client=c_tashkent,
            order=o7,
            title="Tashkent Uniform — $8,400 Overdue Balance Reconciliation",
            kind="buyer_call",
            start_time=base_dt - timedelta(days=1, hours=-2),
            end_time=base_dt - timedelta(days=1, hours=-1),
            location="Phone / Telegram Business",
            attendees="Sherali Rakhmatov, Finance Manager",
            notes_html="<p>Client promised swift transfer confirmation receipt for ORD-2026-107 balance.</p>",
            status="completed",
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
