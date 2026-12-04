"""
Curated Uzbekistan textile export reference dataset (EN / UZ / RU).
Source structure: National Statistics Committee of the Republic of Uzbekistan (Stat.uz) releases.
Margin ranges are explicitly labeled as industry planning assumptions.
"""

DATA_AS_OF = "2026-10-01"

DATA_SOURCE_NOTE_EN = (
    "Export shares based on Uzbekistan National Statistics Committee (Stat.uz) textile export structure "
    "(finished apparel ~49%, yarn ~32%, knitted fabric ~9%, woven fabric ~5%, hosiery ~3%, home textile/carpets ~2%). "
    "Gross margin ranges are industry planning assumptions, not audited guarantees."
)
DATA_SOURCE_NOTE_UZ = (
    "Eksport ulushlari O'zbekiston Milliy statistika qo'mitasi (Stat.uz) to'qimachilik eksport tarkibiga asoslangan "
    "(tayyor trikotaj va kiyim ~49%, kalava ip ~32%, trikotaj mato ~9%, gazlama ~5%, paypoq ~3%, uy tekstili/gilam ~2%). "
    "Marja ko'rsatkichlari sohaviy taxminlar hisoblanadi."
)
DATA_SOURCE_NOTE_RU = (
    "Доли экспорта основаны на структуре текстильного экспорта Национального комитета по статистике Узбекистана (Stat.uz): "
    "готовый трикотаж и одежда ~49%, пряжа ~32%, трикотажное полотно ~9%, ткани ~5%, чулочно-носочные ~3%, домашний текстиль ~2%. "
    "Диапазоны маржинальности являются отраслевыми оценочными допущениями."
)

UZBEKISTAN_EXPORT_MACRO = [
    {
        "category": "Finished Knitwear & Apparel",
        "category_uz": "Tayyor trikotaj va kiyim-kechak",
        "category_ru": "Готовый трикотаж и швейные изделия",
        "export_share_pct": 49.0,
        "yoy_growth_pct": 14.2,
        "assumed_margin_range": "18% – 26%",
    },
    {
        "category": "Cotton & Blended Yarn",
        "category_uz": "Paxta va aralash kalava ip",
        "category_ru": "Хлопчатобумажная и смесовая пряжа",
        "export_share_pct": 32.0,
        "yoy_growth_pct": -3.8,
        "assumed_margin_range": "6% – 11%",
    },
    {
        "category": "Knitted Fabric (Dyed Jersey / Terry)",
        "category_uz": "Bo'yalgan trikotaj mato (kulir / futer)",
        "category_ru": "Крашеное трикотажное полотно (кулирка / футер)",
        "export_share_pct": 9.0,
        "yoy_growth_pct": 11.5,
        "assumed_margin_range": "12% – 17%",
    },
    {
        "category": "Woven Fabrics",
        "category_uz": "To'qima gazlamalar",
        "category_ru": "Тканые хлопковые и смесовые полотна",
        "export_share_pct": 5.0,
        "yoy_growth_pct": 6.8,
        "assumed_margin_range": "11% – 16%",
    },
    {
        "category": "Hosiery & Athletic Socks",
        "category_uz": "Paypoq mahsulotlari",
        "category_ru": "Чулочно-носочные изделия",
        "export_share_pct": 3.0,
        "yoy_growth_pct": 18.4,
        "assumed_margin_range": "20% – 28%",
    },
    {
        "category": "Home Textiles & Terry Towels",
        "category_uz": "Uy tekstili va paxmoq sochiqlar",
        "category_ru": "Домашний текстиль и махровые изделия",
        "export_share_pct": 2.0,
        "yoy_growth_pct": 9.1,
        "assumed_margin_range": "16% – 23%",
    },
]

ADVISOR_CATALOG = [
    {
        "code": "kids_oekotex_knitwear",
        "title_en": "Children's OEKO-TEX Interlock & Rib Sets",
        "title_uz": "Bolalar uchun OEKO-TEX interlok va ribana to'plamlari",
        "title_ru": "Детские комплекты из интерлока и рибаны (OEKO-TEX)",
        "category": "knitwear",
        "assumed_margin_pct": "21% – 27%",
        "demand_trend_en": "+16% YoY export growth; strong repeat orders from EU private-label & CIS retail chains",
        "demand_trend_uz": "Yillik eksport o'sishi +16%; Yevropa Ittifoqi (GSP+) va MDH tarmoqlaridan barqaror qayta buyurtmalar",
        "demand_trend_ru": "+16% рост экспорта г/г; регулярные повторные заказы от СТМ-сетей ЕС (GSP+) и ритейла СНГ",
        "target_markets": ["Germany (GSP+)", "Poland", "Kazakhstan", "Russia"],
        "required_inputs_en": "Combed cotton yarn 30/1–40/1, interlock/rib circular knitting or local dyed fabric, overlock + flatlock sewing, OEKO-TEX dye compliance",
        "required_inputs_uz": "Taralgan paxta ipi 30/1–40/1, interlok/ribana mato, overlok va raspashivalka tikuv liniyasi, OEKO-TEX bo'yoq standarti",
        "required_inputs_ru": "Гребенная пряжа 30/1–40/1, полотно интерлок/рибана, линия оверлок + распошив, красители стандарта OEKO-TEX",
        "value_chain_note_en": "Moves 1 kg of Uzbek combed yarn ($3.40/kg) into ~4.5 baby sets wholesaling at $14–$18 total (~4.5× value multiplier).",
        "value_chain_note_uz": "1 kg taralgan kalava ipni ($3.40) 4–5 dona bolalar to'plamiga ($14–$18 ulgurji qiymat) aylantiradi (~4.5 barobar qo'shilgan qiymat).",
        "value_chain_note_ru": "Превращает 1 кг гребенной пряжи ($3.40/кг) в 4–5 детских комплектов оптовой стоимостью $14–$18 (~4.5× рост добавленной стоимости).",
        "keywords": ["overlock", "flatlock", "knit", "circular", "cotton", "interlock", "rib", "oeko-tex", "knitwear"],
    },
    {
        "code": "athleisure_fleece_hoodies",
        "title_en": "Brushed 3-Thread Fleece Hoodies & Sweatpants",
        "title_uz": "3-ipli futer xudi va sport kostyumlari",
        "title_ru": "Худи и джоггеры из 3-ниточного футера с начесом",
        "category": "knitwear",
        "assumed_margin_pct": "19% – 25%",
        "demand_trend_en": "+15% YoY autumn/winter demand across CIS marketplaces (Wildberries/Uzum/Kaspi) and Eastern Europe",
        "demand_trend_uz": "MDH marketpleyslari va Sharqiy Yevropada kuz-qish mavsumida +15% yillik talab o'sishi",
        "demand_trend_ru": "+15% рост осенне-зимнего спроса на маркетплейсах СНГ (Wildberries/Uzum/Kaspi) и в Восточной Европе",
        "target_markets": ["Kazakhstan", "Poland", "Czechia", "CIS Marketplaces"],
        "required_inputs_en": "3-thread French terry/fleece (320–360 gsm), cotton-elastane 2x2 rib cuffs, heavy 4-thread overlock + bartack machines",
        "required_inputs_uz": "3-ipli futer (320–360 g/m²), kashkorse manjet matosi, 4-ipli overlok va закрепка mashinalari",
        "required_inputs_ru": "3-ниточный футер (320–360 г/м²), кашкорсе 2x2 на манжеты, 4-ниточные оверлоки и закрепочные машины",
        "value_chain_note_en": "Replaces low-margin basic T-shirt subcontracting (9–11% margin) with higher-ticket seasonal outerwear ($7.50–$11.00 FOB/pc).",
        "value_chain_note_uz": "Past marjali oddiy futbolka tikishdan (9–11%) yuqori daromadli mavsumiy ustki trikotajga ($7.50–$11.00 FOB/dona) o'tish imkoni.",
        "value_chain_note_ru": "Заменяет низкомаржинальный давальческий пошив футболок (9–11%) на сезонный верхний трикотаж с высоким чеком ($7.50–$11.00 FOB/шт).",
        "keywords": ["overlock", "fleece", "terry", "knitwear", "cotton", "cutting", "bartack"],
    },
    {
        "code": "corporate_polo_workwear",
        "title_en": "Piqué Corporate Polos & Light Industrial Workwear",
        "title_uz": "Pike korporativ polo va yengil maxsus ish kiyimlari",
        "title_ru": "Корпоративные поло пике и легкая спецодежда",
        "category": "workwear",
        "assumed_margin_pct": "18% – 23%",
        "demand_trend_en": "+12% steady B2B contract demand with low seasonal volatility and 30–50% upfront deposits",
        "demand_trend_uz": "Mavsumga kam bog'liq bo'lgan +12% barqaror B2B shartnomalar va 30–50% oldindan to'lov ulushi",
        "demand_trend_ru": "+12% стабильный B2B-спрос без сезонных провалов с предоплатой 30–50% при запуске заказа",
        "target_markets": ["Uzbekistan B2B", "Kazakhstan", "UAE", "Baltics"],
        "required_inputs_en": "Cotton-poly piqué (200–220 gsm) or twill, lockstitch + buttonhole/button machines, embroidery/screen-print partner",
        "required_inputs_uz": "Paxta-poliester pike matosi (200–220 g/m²), to'g'ri chok va petlya/tugma mashinalari, kashta/pechat liniyasi",
        "required_inputs_ru": "Полотно пике хлопок-полиэстер (200–220 г/м²), прямострочные, петельные и пуговичные автоматы, вышивка/шелкография",
        "value_chain_note_en": "Stabilizes factory cash flow between fashion seasons while lifting blended-fabric realizations by +35%.",
        "value_chain_note_uz": "Mavsumlar oralig'ida pul oqimini barqarorlashtiradi va matodan tushumni +35% oshiradi.",
        "value_chain_note_ru": "Выравнивает денежный поток фабрики в межсезонье и повышает выручку с метра смесового полотна на +35%.",
        "keywords": ["lockstitch", "button", "workwear", "polo", "pique", "iso", "embroidery", "knitwear"],
    },
    {
        "code": "dyed_elastane_jersey_rolls",
        "title_en": "Reactive-Dyed Cotton-Elastane (95/5) Compact Jersey",
        "title_uz": "Reaktiv bo'yalgan paxta-elastan (95/5) kompakt kulir matosi",
        "title_ru": "Крашеная компакт-кулирка с эластаном (95/5) в рулонах",
        "category": "fabric",
        "assumed_margin_pct": "14% – 18%",
        "demand_trend_en": "+11.5% YoY export growth; local Namangan/Tashkent garment factories face frequent dark-shade shortages",
        "demand_trend_uz": "Yillik +11.5% o'sish; Namangan va Toshkent tikuv fabrikalarida to'q rangli elastan matoga doimiy tanqislik mavjud",
        "demand_trend_ru": "+11.5% рост экспорта; у швейных фабрик Намангана и Ташкента регулярный дефицит темных оттенков кулирки с лайкрой",
        "target_markets": ["Domestic Garment Exporters", "Kyrgyzstan", "Russia", "Turkey"],
        "required_inputs_en": "28G–32G circular knitting machines with Lycra feeders, compact 30/1 yarn, reactive jet dyeing & stenter finishing",
        "required_inputs_uz": "28G–32G aylana to'quv mashinalari (laykra uzatgich bilan), 30/1 kompakt ip, bo'yash va ram-stenter pardozlash",
        "required_inputs_ru": "Кругловязальные машины 28G–32G с подачей эластана, компакт-пряжа 30/1, реактивное крашение и сушильно-ширильная рама",
        "value_chain_note_en": "Steps up from raw greige yarn/fabric (~7% margin) into finished stretch fabric ready for export garment cutters.",
        "value_chain_note_uz": "Xom bo'yalmagan matodan (~7% marja) eksportbop tayyor cho'ziluvchan matoga o'tish.",
        "value_chain_note_ru": "Переход от сурового полотна (~7% маржи) к готовому эластичному трикотажу для экспортных швейных цехов.",
        "keywords": ["circular", "knitting", "28g", "30g", "yarn", "fabric", "elastane", "jersey", "dyeing"],
    },
    {
        "code": "performance_athletic_hosiery",
        "title_en": "Cushioned Athletic & Compression Hosiery",
        "title_uz": "Sport va kompression paypoq mahsulotlari",
        "title_ru": "Спортивные и компрессионные носочные изделия",
        "category": "hosiery",
        "assumed_margin_pct": "20% – 28%",
        "demand_trend_en": "+18.4% YoY, the fastest-growing segment in Uzbekistan textile exports, with low shipping volume",
        "demand_trend_uz": "+18.4% yillik o'sish: O'zbekiston tekstil eksportidagi eng tez o'sayotgan va logistikasi arzon yo'nalish",
        "demand_trend_ru": "+18.4% г/г, самый быстрорастущий сегмент текстильного экспорта Узбекистана с низкими затратами на логистику",
        "target_markets": ["EU Retail Chains", "Germany", "Kazakhstan", "USA Private Label"],
        "required_inputs_en": "Combed cotton 20/1–30/1, polyamide/elastane core yarn, double-cylinder sock knitting + auto toe-linking",
        "required_inputs_uz": "20/1–30/1 taralgan ip, poliamid/elastan, paypoq to'quv avtomatlari va kettel liniyasi",
        "required_inputs_ru": "Гребенная пряжа 20/1–30/1, полиамид/эластан, носочные автоматы и автоматическая кеттельная линия",
        "value_chain_note_en": "Highest margin per square meter of factory floor; converts small yarn lots into retail-packed multipacks.",
        "value_chain_note_uz": "Har kvadrat metr sex maydoniga eng yuqori marja; kichik partiyali iplarni chakana qadoqlangan mahsulotga aylantiradi.",
        "value_chain_note_ru": "Максимальная маржа на квадратный метр цеха; перерабатывает небольшие партии пряжи в розничные мультипаки.",
        "keywords": ["hosiery", "sock", "cylinder", "yarn", "packaging"],
    },
    {
        "code": "hotel_spa_waffle_home_textile",
        "title_en": "Hotel-Grade Waffle Robes & Combed Terry Towels",
        "title_uz": "Mehmonxona vafli xalatlari va paxmoq sochiqlar",
        "title_ru": "Гостиничные вафельные халаты и махровые полотенца",
        "category": "home_textile",
        "assumed_margin_pct": "17% – 23%",
        "demand_trend_en": "+9.1% export growth plus rising Uzbekistan hotel and tourism orders",
        "demand_trend_uz": "+9.1% eksport o'sishi hamda ichki turizm va mehmonxona sektoridan o'sayotgan talab",
        "demand_trend_ru": "+9.1% рост экспорта плюс растущие закупки со стороны гостиничного и туристического сектора Узбекистана",
        "target_markets": ["Uzbekistan HoReCa", "Azerbaijan", "UAE", "Germany"],
        "required_inputs_en": "Carded/combed 16/1–20/1 ring yarn, waffle/terry looms or cut-and-sew robe lines, BSCI/OEKO-TEX certification",
        "required_inputs_uz": "16/1–20/1 halqali kalava ip, vafli/paxmoq mato va xalat tikuv liniyasi, OEKO-TEX sertifikati",
        "required_inputs_ru": "Пряжа 16/1–20/1, вафельное/махровое полотно и швейная линия халатов, сертификация OEKO-TEX",
        "value_chain_note_en": "Captures downstream cut-and-sew bathrobe margins instead of selling bulk unbleached terry by weight.",
        "value_chain_note_uz": "Xom matoni kilogrammlab sotish o'rniga tayyor tikilgan xalat va to'plamlar orqali yuqori marja beradi.",
        "value_chain_note_ru": "Позволяет зарабатывать на пошиве готовых халатов и комплектов вместо продажи суровой махры на вес.",
        "keywords": ["home", "terry", "towel", "waffle", "robe", "hotel", "oeko-tex"],
    },
]
