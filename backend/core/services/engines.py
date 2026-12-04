from datetime import datetime, time, timedelta
from decimal import Decimal
from django.utils import timezone

from core.models import (
    AIInsight,
    Factory,
    Listing,
    Material,
    Order,
    OrderStage,
    Payment,
    StageTemplate,
    Worker,
)
from .ai_client import call_gemini_json, compute_input_hash
from .market_data import (
    ADVISOR_CATALOG,
    DATA_AS_OF,
    DATA_SOURCE_NOTE_EN,
    DATA_SOURCE_NOTE_RU,
    DATA_SOURCE_NOTE_UZ,
    UZBEKISTAN_EXPORT_MACRO,
)

SKILL_LABELS = {
    "knitting": {
        "en": "Knitting & Fabric Prep",
        "uz": "To'quv va mato tayyorlash",
        "ru": "Вязание и подготовка полотна",
    },
    "cutting": {
        "en": "Pattern & Cutting",
        "uz": "Andoza va bichish",
        "ru": "Лекала и раскрой",
    },
    "sewing": {
        "en": "Sewing & Assembly",
        "uz": "Tikuv va yig'ish",
        "ru": "Пошив и сборка",
    },
    "dyeing_finishing": {
        "en": "Dyeing & Finishing",
        "uz": "Bo'yash va pardozlash",
        "ru": "Крашение и отделка",
    },
    "quality_packing": {
        "en": "QC, Ironing & Packing",
        "uz": "Sifat nazorati va qadoqlash",
        "ru": "ОТК, глажка и упаковка",
    },
}


def _end_of_deadline(deadline_date) -> datetime:
    tz = timezone.get_current_timezone()
    return timezone.make_aware(datetime.combine(deadline_date, time(18, 0)), tz)


def invalidate_factory_insights(factory: Factory, types: list[str] | None = None):
    qs = AIInsight.objects.filter(factory=factory)
    if types:
        qs = qs.filter(type__in=types)
    qs.delete()


def schedule_order_stages(order: Order) -> list[OrderStage]:
    templates = list(
        StageTemplate.objects.filter(product_category=order.product.category).order_by("sequence")
    )
    if not templates:
        templates = [
            StageTemplate(
                product_category=order.product.category,
                name="Material Prep",
                name_uz="Xomashyo tayyorlash",
                sequence=1,
                standard_hours_per_100_units=Decimal("1.5"),
                required_skill="knitting",
            ),
            StageTemplate(
                product_category=order.product.category,
                name="Cutting",
                name_uz="Bichish",
                sequence=2,
                standard_hours_per_100_units=Decimal("2.0"),
                required_skill="cutting",
            ),
            StageTemplate(
                product_category=order.product.category,
                name="Sewing",
                name_uz="Tikuv",
                sequence=3,
                standard_hours_per_100_units=Decimal("6.0"),
                required_skill="sewing",
            ),
            StageTemplate(
                product_category=order.product.category,
                name="QC & Packing",
                name_uz="Sifat nazorati va qadoqlash",
                sequence=4,
                standard_hours_per_100_units=Decimal("2.0"),
                required_skill="quality_packing",
            ),
        ]

    daily_crew_hours = float(order.factory.daily_crew_hours or 24.0)
    cursor_end = _end_of_deadline(order.deadline)
    stage_specs = []

    for tpl in reversed(templates):
        person_hours = (float(order.qty) / 100.0) * float(tpl.standard_hours_per_100_units)
        calendar_hours = max(6.0, (person_hours / daily_crew_hours) * 24.0)
        p_end = cursor_end
        p_start = cursor_end - timedelta(hours=calendar_hours)
        cursor_end = p_start
        stage_specs.append(
            OrderStage(
                order=order,
                name=tpl.name,
                name_uz=tpl.name_uz or tpl.name,
                sequence=tpl.sequence,
                required_skill=tpl.required_skill,
                standard_hours_per_100_units=tpl.standard_hours_per_100_units,
                planned_start=p_start,
                planned_end=p_end,
                status="pending",
                progress_pct=0,
            )
        )

    stage_specs.reverse()
    order.stages.all().delete()
    return OrderStage.objects.bulk_create(stage_specs)


def compute_factory_slip_factor(factory: Factory) -> float:
    done_stages = OrderStage.objects.filter(
        order__factory=factory,
        status="done",
        actual_start__isnull=False,
        actual_end__isnull=False,
    )
    ratios = []
    for st in done_stages:
        planned_sec = (st.planned_end - st.planned_start).total_seconds()
        actual_sec = (st.actual_end - st.actual_start).total_seconds()
        if planned_sec > 3600 and actual_sec > 0:
            ratios.append(actual_sec / planned_sec)
    if not ratios:
        return 1.0
    avg_ratio = sum(ratios) / len(ratios)
    return round(max(0.7, min(2.5, avg_ratio)), 2)


def check_order_material_shortage(order: Order) -> dict:
    if not order.required_material_type or float(order.required_material_qty or 0) <= 0:
        return {
            "has_shortage": False,
            "required_qty": 0.0,
            "in_stock_qty": 0.0,
            "shortage_qty": 0.0,
            "unit": "kg",
            "material_type": "",
            "color": "",
        }

    qs = Material.objects.filter(
        factory=order.factory,
        type__icontains=order.required_material_type.split()[0],
    )
    exact_qs = Material.objects.filter(
        factory=order.factory,
        type__iexact=order.required_material_type,
    )
    if exact_qs.exists():
        qs = exact_qs
    if order.required_material_color:
        color_qs = qs.filter(color__iexact=order.required_material_color)
        if color_qs.exists():
            qs = color_qs
        else:
            qs = qs.none()

    in_stock = sum(float(m.qty) for m in qs)
    unit = qs.first().unit if qs.exists() else "kg"
    req_qty = float(order.required_material_qty)
    early_stages_done = order.stages.filter(sequence__lte=2, status="done").count() >= 2
    if early_stages_done or order.status in ("shipped", "delivered", "cancelled"):
        shortage = 0.0
    else:
        shortage = max(0.0, round(req_qty - in_stock, 2))

    return {
        "has_shortage": shortage > 0,
        "required_qty": round(req_qty, 2),
        "in_stock_qty": round(in_stock, 2),
        "shortage_qty": shortage,
        "unit": unit,
        "material_type": order.required_material_type,
        "color": order.required_material_color,
    }


def compute_order_risk_metrics(order: Order, slip_factor: float | None = None, now=None) -> dict:
    if now is None:
        now = timezone.now()
    if slip_factor is None:
        slip_factor = compute_factory_slip_factor(order.factory)

    if order.status in ("shipped", "delivered", "cancelled"):
        return {
            "order_id": order.id,
            "order_number": order.order_number,
            "client_name": order.client.name,
            "product_name": order.product.name,
            "product_name_uz": order.product.name_uz or order.product.name,
            "qty": order.qty,
            "unit": order.product.unit,
            "status": order.status,
            "risk_level": "low",
            "remaining_hours": 0.0,
            "adjusted_hours": 0.0,
            "slip_factor": slip_factor,
            "working_days_needed": 0.0,
            "projected_finish": now.isoformat(),
            "deadline": _end_of_deadline(order.deadline).isoformat(),
            "deadline_date": str(order.deadline),
            "buffer_hours": 0.0,
            "buffer_days": 0.0,
            "blocked_stages": [],
            "active_stage": "Completed",
            "material_shortage": check_order_material_shortage(order),
        }

    stages = list(order.stages.all().order_by("sequence"))
    remaining_hours = 0.0
    blocked_stages = []
    active_stage_name = "Pending Start"

    for st in stages:
        if st.status == "done":
            continue
        if st.status == "active" and active_stage_name == "Pending Start":
            active_stage_name = st.name
        if st.status == "blocked":
            active_stage_name = f"{st.name} (Blocked)"
            blocked_stages.append(
                {
                    "stage_id": st.id,
                    "stage_name": st.name,
                    "stage_name_uz": st.name_uz or st.name,
                    "required_skill": st.required_skill,
                    "reason": st.blocked_reason or "Unspecified floor bottleneck",
                }
            )
        stage_total_hrs = (float(order.qty) / 100.0) * float(st.standard_hours_per_100_units)
        pct_left = max(0.0, 1.0 - (float(st.progress_pct or 0) / 100.0))
        remaining_hours += stage_total_hrs * pct_left

    daily_crew_hours = float(order.factory.daily_crew_hours or 24.0)
    adjusted_person_hours = remaining_hours * slip_factor
    calendar_hours_needed = (adjusted_person_hours / daily_crew_hours) * 24.0
    projected_finish = now + timedelta(hours=calendar_hours_needed)
    deadline_dt = _end_of_deadline(order.deadline)

    buffer_hours = (deadline_dt - projected_finish).total_seconds() / 3600.0
    remaining_window_hours = max(1.0, (deadline_dt - now).total_seconds() / 3600.0)

    if buffer_hours < 0:
        risk_level = "high"
    elif buffer_hours < 0.20 * remaining_window_hours or blocked_stages:
        risk_level = "medium"
    else:
        risk_level = "low"

    shortage = check_order_material_shortage(order)

    return {
        "order_id": order.id,
        "order_number": order.order_number,
        "client_name": order.client.name,
        "product_name": order.product.name,
        "product_name_uz": order.product.name_uz or order.product.name,
        "qty": order.qty,
        "unit": order.product.unit,
        "status": order.status,
        "risk_level": risk_level,
        "remaining_hours": round(remaining_hours, 1),
        "adjusted_hours": round(adjusted_person_hours, 1),
        "slip_factor": slip_factor,
        "working_days_needed": round(adjusted_person_hours / daily_crew_hours, 1),
        "projected_finish": projected_finish.isoformat(),
        "deadline": deadline_dt.isoformat(),
        "deadline_date": str(order.deadline),
        "buffer_hours": round(buffer_hours, 1),
        "buffer_days": round(buffer_hours / 24.0, 1),
        "blocked_stages": blocked_stages,
        "active_stage": active_stage_name,
        "material_shortage": shortage,
    }


def _fallback_order_risk_explanation(metrics: dict) -> dict:
    order_no = metrics["order_number"]
    buf_days = abs(metrics["buffer_days"])
    slip = metrics["slip_factor"]
    blocked = metrics["blocked_stages"]
    shortage = metrics["material_shortage"]
    risk = metrics["risk_level"]

    if risk == "low":
        return {
            "cause_en": (
                f"{order_no} is on track with a +{metrics['buffer_days']} day safety buffer "
                f"({metrics['remaining_hours']} std hrs left at {slip}x factory pace)."
            ),
            "cause_uz": (
                f"{order_no} jadval bo'yicha ketmoqda: +{metrics['buffer_days']} kun zaxira vaqti mavjud "
                f"({metrics['remaining_hours']} me'yoriy soat qoldi, {slip}x sex sur'ati)."
            ),
            "cause_ru": (
                f"{order_no} идет по графику с запасом +{metrics['buffer_days']} дн. "
                f"(осталось {metrics['remaining_hours']} нормо-часов при темпе цеха {slip}x)."
            ),
            "actions_en": [
                "Keep standard shift allocation; no overtime needed.",
                "Pre-stage packing cartons 48 hours before final QC.",
            ],
            "actions_uz": [
                "Standart smena taqsimotini saqlang, qo'shimcha smena talab etilmaydi.",
                "Yakuniy sifat nazoratidan 48 soat oldin qadoqlash qutilarini tayyorlang.",
            ],
            "actions_ru": [
                "Сохраняйте текущий график смен без сверхурочных.",
                "Подготовьте экспортную тару за 48 часов до финального ОТК.",
            ],
        }

    if shortage.get("has_shortage"):
        s_qty = shortage["shortage_qty"]
        s_mat = shortage["material_type"]
        s_col = shortage["color"]
        reason_str = blocked[0]["reason"] if blocked else f"Short {s_qty} {shortage['unit']} of {s_mat}"
        return {
            "cause_en": (
                f"Projected to miss deadline by {buf_days} days ({metrics['remaining_hours']} hrs left × {slip}x slip). "
                f"Blocked by {s_qty} {shortage['unit']} shortage of {s_col} {s_mat} ({reason_str})."
            ),
            "cause_uz": (
                f"Muddatdan {buf_days} kunga kechikish xavfi ({metrics['remaining_hours']} soat × {slip}x koeffitsient). "
                f"Sabab: {s_qty} {shortage['unit']} {s_col} {s_mat} yetishmovchiligi ({reason_str})."
            ),
            "cause_ru": (
                f"Прогноз опоздания на {buf_days} дн. ({metrics['remaining_hours']} ч × коэф. {slip}x). "
                f"Этап остановлен из-за нехватки {s_qty} {shortage['unit']} полотна {s_col} {s_mat}."
            ),
            "actions_en": [
                f"Reserve {s_qty} {shortage['unit']} of {s_col} {s_mat} from a nearby Exchange listing today to unblock production.",
                "Split batch: start cutting & sewing with current in-stock lot immediately while balance arrives.",
                f"Add 1 evening shift on Sewing to recover {round(min(buf_days, 2.5), 1)} days before client deadline.",
            ],
            "actions_uz": [
                f"Ishlab chiqarishni ochish uchun Birjadan bugunoq {s_qty} {shortage['unit']} {s_col} {s_mat} band qiling.",
                "Partiyani bo'ling: ombordagi mavjud xomashyo bilan bichish va tikishni darhol boshlang.",
                f"Tikuv bo'limiga 1 kechki smena qo'shib, {round(min(buf_days, 2.5), 1)} kunlik kechikishni qoplang.",
            ],
            "actions_ru": [
                f"Забронируйте {s_qty} {shortage['unit']} {s_col} {s_mat} на B2B-Бирже сегодня, чтобы разблокировать раскрой.",
                "Разделите партию: начните раскрой и пошив из текущего остатка на складе до подвоза сырья.",
                f"Добавьте 1 вечернюю смену на пошиве, чтобы отыграть {round(min(buf_days, 2.5), 1)} дн. до дедлайна.",
            ],
        }

    if blocked:
        b_stage = blocked[0]["stage_name"]
        b_reason = blocked[0]["reason"]
        return {
            "cause_en": (
                f"Projected {buf_days} days late ({metrics['remaining_hours']} std hrs left × {slip}x slip factor). "
                f"Stage '{b_stage}' is bottlenecked: {b_reason}."
            ),
            "cause_uz": (
                f"Muddatdan {buf_days} kunga kechikish kutilmoqda ({metrics['remaining_hours']} soat × {slip}x sur'at). "
                f"'{blocked[0]['stage_name_uz']}' bosqichi to'xtagan: {b_reason}."
            ),
            "cause_ru": (
                f"Прогноз задержки на {buf_days} дн. ({metrics['remaining_hours']} нормо-ч × {slip}x). "
                f"Узкое место на этапе «{b_stage}»: {b_reason}."
            ),
            "actions_en": [
                f"Authorize a 6-hour evening overtime shift or temporary cross-trained operators on {b_stage}.",
                "Subcontract 30% of the batch via Exchange spare sewing/knitting capacity in Namangan.",
                f"Notify {metrics['client_name']} proactively if partial split-shipment is preferred on {metrics['deadline_date']}.",
            ],
            "actions_uz": [
                f"{blocked[0]['stage_name_uz']} bosqichiga 6 soatlik kechki smena yoki yordamchi operatorlarni jalb qiling.",
                "Partiyaning 30% qismini Birjadagi Namangan bo'sh quvvatlariga kasanachilik/subpudratga bering.",
                f"{metrics['client_name']} mijozini {metrics['deadline_date']} sanasida qisman yetkazib berish bo'yicha oldindan xabardor qiling.",
            ],
            "actions_ru": [
                f"Выведите 6-часовую вечернюю смену или перебросьте универсальных швей на этап «{b_stage}».",
                "Передайте 30% партии на субподряд через свободные швейные линии на Бирже.",
                f"Заранее согласуйте с {metrics['client_name']} возможность отгрузки двумя партиями к {metrics['deadline_date']}.",
            ],
        }

    return {
        "cause_en": (
            f"Tight schedule buffer ({metrics['buffer_days']} days) with {metrics['remaining_hours']} std hrs remaining "
            f"and factory historical slip factor at {slip}x."
        ),
        "cause_uz": (
            f"Muddat zaxirasi juda qisqa ({metrics['buffer_days']} kun): {metrics['remaining_hours']} me'yoriy soat qolgan, "
            f"sexning amaldagi kechikish koeffitsienti {slip}x."
        ),
        "cause_ru": (
            f"Минимальный запас по сроку ({metrics['buffer_days']} дн.): осталось {metrics['remaining_hours']} нормо-ч "
            f"при фактическом коэффициенте сдвига цеха {slip}x."
        ),
        "actions_en": [
            "Prioritize this order at the front of the cutting/sewing queue tomorrow morning.",
            "Monitor daily output against planned hours; add half-shift Saturday if slip exceeds 1.15x.",
            f"Confirm transport booking early for {metrics['deadline_date']} dispatch.",
        ],
        "actions_uz": [
            "Ertaga ertalabdan ushbu buyurtmani bichish va tikuv navbatining boshiga qo'ying.",
            "Kunlik unumdorlikni nazorat qiling; sur'at 1.15x dan oshsa shanba kuni yarim smena qo'shing.",
            f"{metrics['deadline_date']} jo'natmasi uchun transportni oldindan band qiling.",
        ],
        "actions_ru": [
            "Поставьте заказ первым в очередь раскроя и пошива на завтрашнее утро.",
            "Контролируйте дневную выработку; при сдвиге выше 1.15x добавьте полсмены в субботу.",
            f"Забронируйте логистику заранее под отгрузку {metrics['deadline_date']}.",
        ],
    }


def get_delay_risk_insights(factory: Factory, force_refresh: bool = False) -> dict:
    active_orders = list(
        Order.objects.filter(factory=factory)
        .exclude(status="cancelled")
        .select_related("client", "product")
        .prefetch_related("stages")
        .order_by("deadline")
    )
    slip_factor = compute_factory_slip_factor(factory)
    metrics_list = [compute_order_risk_metrics(o, slip_factor=slip_factor) for o in active_orders]

    hash_input = {
        "v": "trilingual_v2_noslop",
        "slip_factor": slip_factor,
        "orders": [
            {
                "id": m["order_id"],
                "status": m["status"],
                "risk": m["risk_level"],
                "rem_h": m["remaining_hours"],
                "buf_h": m["buffer_hours"],
                "blocked": m["blocked_stages"],
                "shortage": m["material_shortage"]["shortage_qty"],
            }
            for m in metrics_list
        ],
    }
    input_hash = compute_input_hash("delay_risk", hash_input)

    if not force_refresh:
        cached = AIInsight.objects.filter(
            factory=factory, type="delay_risk", input_hash=input_hash
        ).first()
        if cached:
            return cached.payload

    explanations_by_id = {m["order_id"]: _fallback_order_risk_explanation(m) for m in metrics_list}
    source = "deterministic_fallback"

    at_risk = [m for m in metrics_list if m["risk_level"] in ("high", "medium")]
    if at_risk:
        slim_orders = [
            {
                "id": m["order_id"],
                "no": m["order_number"],
                "client": m["client_name"],
                "buf_d": m["buffer_days"],
                "rem_h": m["remaining_hours"],
                "slip": m["slip_factor"],
                "blocked": [b["reason"] for b in m["blocked_stages"]],
                "shortage": (
                    f"{m['material_shortage']['shortage_qty']}{m['material_shortage']['unit']} "
                    f"{m['material_shortage']['color']} {m['material_shortage']['material_type']}"
                    if m["material_shortage"]["has_shortage"]
                    else None
                ),
            }
            for m in at_risk
        ]
        sys_prompt = (
            "Uzbekistan textile factory ops advisor. Plain direct speech, active voice, exact numbers. "
            "No buzzwords (leverage, streamline, robust, pivotal), no em dashes, no filler. "
            "JSON: {\"orders\":{\"<id>\":{\"cause_en\":\"1 short sentence\",\"cause_uz\":\"1 qisqa gap\",\"cause_ru\":\"1 короткое предложение\","
            "\"actions_en\":[\"act1\",\"act2\"],\"actions_uz\":[\"amal1\",\"amal2\"],\"actions_ru\":[\"шаг1\",\"шаг2\"]}}}"
        )
        llm_res = call_gemini_json(sys_prompt, {"orders": slim_orders}, max_output_tokens=1400)
        if llm_res and isinstance(llm_res.get("orders"), dict):
            source = "gemini"
            for oid_str, exp in llm_res["orders"].items():
                try:
                    oid = int(oid_str)
                    if oid in explanations_by_id and exp.get("cause_en") and exp.get("actions_en"):
                        fb = explanations_by_id[oid]
                        explanations_by_id[oid] = {
                            "cause_en": exp.get("cause_en", fb["cause_en"]),
                            "cause_uz": exp.get("cause_uz", fb["cause_uz"]),
                            "cause_ru": exp.get("cause_ru", fb["cause_ru"]),
                            "actions_en": exp.get("actions_en", fb["actions_en"])[:3],
                            "actions_uz": exp.get("actions_uz", fb["actions_uz"])[:3],
                            "actions_ru": exp.get("actions_ru", fb["actions_ru"])[:3],
                        }
                except (ValueError, TypeError):
                    continue

    enriched_orders = []
    counts = {"high": 0, "medium": 0, "low": 0}
    for m in metrics_list:
        if m["status"] in ("new", "in_production"):
            counts[m["risk_level"]] += 1
        enriched_orders.append({**m, "ai": explanations_by_id[m["order_id"]]})

    risk_rank = {"high": 0, "medium": 1, "low": 2}
    enriched_orders.sort(
        key=lambda x: (
            0 if x["status"] in ("new", "in_production") else 1,
            risk_rank.get(x["risk_level"], 3),
            x["deadline"],
        )
    )

    payload = {
        "factory_id": factory.id,
        "slip_factor": slip_factor,
        "summary_counts": counts,
        "source": source,
        "generated_at": timezone.now().isoformat(),
        "orders": enriched_orders,
    }
    AIInsight.objects.update_or_create(
        factory=factory,
        order=None,
        type="delay_risk",
        defaults={"input_hash": input_hash, "payload": payload, "source": source},
    )
    return payload


def get_skill_gap_insights(factory: Factory, weeks: int = 4) -> dict:
    now = timezone.now()
    workers = list(Worker.objects.filter(factory=factory))
    supply_by_skill: dict[str, float] = {}
    headcount_by_skill: dict[str, int] = {}
    for w in workers:
        supply_by_skill[w.skill] = supply_by_skill.get(w.skill, 0.0) + float(w.available_hours_per_week)
        headcount_by_skill[w.skill] = headcount_by_skill.get(w.skill, 0) + 1

    all_skills = list(SKILL_LABELS.keys())
    for sk in supply_by_skill:
        if sk not in all_skills:
            all_skills.append(sk)

    stages = list(
        OrderStage.objects.filter(
            order__factory=factory,
            order__status__in=["new", "in_production"],
        )
        .exclude(status="done")
        .select_related("order", "order__product")
    )

    weekly_buckets = []
    flagged_gaps = []

    for w_idx in range(weeks):
        w_start = now + timedelta(days=w_idx * 7)
        w_end = w_start + timedelta(days=7)
        week_label = f"W{w_idx + 1} ({w_start.strftime('%d %b')} – {w_end.strftime('%d %b')})"

        demand_by_skill = {sk: 0.0 for sk in all_skills}
        affected_by_skill = {sk: [] for sk in all_skills}

        for st in stages:
            rem_hrs = (
                (float(st.order.qty) / 100.0)
                * float(st.standard_hours_per_100_units)
                * max(0.0, 1.0 - float(st.progress_pct or 0) / 100.0)
            )
            if rem_hrs <= 0:
                continue

            p_start = st.planned_start
            p_end = st.planned_end
            if p_end <= now:
                share = 1.0 if w_idx == 0 else 0.0
            else:
                eff_start = max(p_start, now)
                total_dur = max(3600.0, (max(p_end, eff_start + timedelta(hours=6)) - eff_start).total_seconds())
                ov_start = max(eff_start, w_start)
                ov_end = min(max(p_end, eff_start + timedelta(hours=6)), w_end)
                overlap = max(0.0, (ov_end - ov_start).total_seconds())
                share = min(1.0, overlap / total_dur)

            if share > 0.01:
                sk = st.required_skill
                if sk not in demand_by_skill:
                    demand_by_skill[sk] = 0.0
                    affected_by_skill[sk] = []
                hrs_in_week = round(rem_hrs * share, 1)
                demand_by_skill[sk] += hrs_in_week
                affected_by_skill[sk].append(
                    {
                        "order_id": st.order.id,
                        "order_number": st.order.order_number,
                        "product_name": st.order.product.name,
                        "stage_name": st.name,
                        "stage_name_uz": st.name_uz or st.name,
                        "hours": hrs_in_week,
                    }
                )

        skills_rows = []
        for sk in all_skills:
            supply = round(supply_by_skill.get(sk, 0.0), 1)
            demand = round(demand_by_skill.get(sk, 0.0), 1)
            ratio = (demand / supply) if supply > 0 else (2.0 if demand > 0 else 0.0)
            utilization_pct = round(ratio * 100.0, 1)
            is_gap = demand > (supply * 1.10)
            shortfall_hrs = round(max(0.0, demand - supply), 1)
            labels = SKILL_LABELS.get(
                sk,
                {"en": sk.replace("_", " ").title(), "uz": sk, "ru": sk},
            )

            row = {
                "skill": sk,
                "skill_label_en": labels["en"],
                "skill_label_uz": labels["uz"],
                "skill_label_ru": labels["ru"],
                "workers_count": headcount_by_skill.get(sk, 0),
                "supply_hours": supply,
                "demand_hours": demand,
                "shortfall_hours": shortfall_hrs,
                "utilization_pct": utilization_pct,
                "is_gap": is_gap,
                "is_idle_opportunity": supply > 0 and utilization_pct < 60.0 and w_idx < 2,
                "idle_hours": round(max(0.0, supply - demand), 1),
                "affected_orders": affected_by_skill.get(sk, []),
            }
            skills_rows.append(row)
            if is_gap:
                flagged_gaps.append(
                    {
                        "week_index": w_idx + 1,
                        "week_label": week_label,
                        **row,
                    }
                )

        weekly_buckets.append(
            {
                "week_index": w_idx + 1,
                "week_label": week_label,
                "start_date": str(w_start.date()),
                "end_date": str(w_end.date()),
                "skills": skills_rows,
            }
        )

    return {
        "factory_id": factory.id,
        "weeks": weeks,
        "total_workers": len(workers),
        "weekly_forecast": weekly_buckets,
        "flagged_gaps": flagged_gaps,
    }


def get_cash_insights(factory: Factory, force_refresh: bool = False) -> dict:
    today = timezone.localdate()
    labor_rate = float(factory.hourly_labor_rate or 3.20)
    orders = list(
        Order.objects.filter(factory=factory)
        .exclude(status="cancelled")
        .select_related("client", "product")
        .prefetch_related("stages", "payments")
        .order_by("deadline")
    )

    materials_by_type = {}
    for m in Material.objects.filter(factory=factory):
        materials_by_type[m.type.lower()] = float(m.cost_per_unit)

    order_rows = []
    overdue_receivables = 0.0
    overdue_items = []
    inflow_30d = 0.0
    outflow_30d = 0.0
    cash_tied_up = 0.0

    buckets = [
        {"label": "Days 1–10", "label_uz": "1–10 kun", "label_ru": "Дни 1–10", "inflow": 0.0, "outflow": 0.0},
        {"label": "Days 11–20", "label_uz": "11–20 kun", "label_ru": "Дни 11–20", "inflow": 0.0, "outflow": 0.0},
        {"label": "Days 21–30", "label_uz": "21–30 kun", "label_ru": "Дни 21–30", "inflow": 0.0, "outflow": 0.0},
    ]

    for o in orders:
        revenue = round(float(o.qty) * float(o.unit_price), 2)
        mat_unit_cost = materials_by_type.get(
            (o.required_material_type or "").lower(),
            float(o.product.estimated_material_unit_cost or 3.80),
        )
        req_mat_qty = float(o.required_material_qty or (float(o.qty) * float(o.product.material_per_unit)))
        material_cost = round(req_mat_qty * mat_unit_cost, 2)

        std_hours = sum(
            (float(o.qty) / 100.0) * float(st.standard_hours_per_100_units) for st in o.stages.all()
        )
        labor_cost = round(std_hours * labor_rate, 2)
        estimated_cost = round(material_cost + labor_cost, 2)
        margin = round(revenue - estimated_cost, 2)
        margin_pct = round((margin / revenue) * 100.0, 1) if revenue > 0 else 0.0

        payments = list(o.payments.all())
        paid_amt = sum(float(p.amount) for p in payments if p.paid_date is not None)
        unpaid_payments = [p for p in payments if p.paid_date is None]
        overdue_amt = sum(float(p.amount) for p in unpaid_payments if p.due_date < today)

        for p in unpaid_payments:
            amt = float(p.amount)
            if p.due_date < today:
                overdue_receivables += amt
                overdue_items.append(
                    {
                        "payment_id": p.id,
                        "order_id": o.id,
                        "order_number": o.order_number,
                        "client_name": o.client.name,
                        "amount": round(amt, 2),
                        "due_date": str(p.due_date),
                        "days_overdue": (today - p.due_date).days,
                    }
                )
            elif today <= p.due_date <= today + timedelta(days=30):
                inflow_30d += amt
                delta_d = (p.due_date - today).days
                b_idx = min(2, delta_d // 10)
                buckets[b_idx]["inflow"] = round(buckets[b_idx]["inflow"] + amt, 2)

        scheduled_total = sum(float(p.amount) for p in payments)
        unscheduled_rev = max(0.0, revenue - scheduled_total)
        if unscheduled_rev > 0 and o.status in ("new", "in_production"):
            proj_pay_date = o.deadline + timedelta(days=min(15, o.client.payment_terms_days))
            if today <= proj_pay_date <= today + timedelta(days=30):
                inflow_30d += unscheduled_rev
                b_idx = min(2, max(0, (proj_pay_date - today).days // 10))
                buckets[b_idx]["inflow"] = round(buckets[b_idx]["inflow"] + unscheduled_rev, 2)

        if o.status in ("new", "in_production"):
            unrecovered_cost = max(0.0, estimated_cost - paid_amt)
            cash_tied_up += unrecovered_cost
            outflow_30d += estimated_cost
            days_to_dl = max(1, (o.deadline - today).days)
            b_idx = min(2, max(0, (days_to_dl // 2) // 10))
            buckets[b_idx]["outflow"] = round(buckets[b_idx]["outflow"] + estimated_cost, 2)

        if overdue_amt > 0:
            pay_status = "overdue"
        elif paid_amt >= revenue * 0.99 and revenue > 0:
            pay_status = "paid"
        elif paid_amt > 0:
            pay_status = "partial"
        else:
            pay_status = "unpaid"

        order_rows.append(
            {
                "order_id": o.id,
                "order_number": o.order_number,
                "client_name": o.client.name,
                "product_name": o.product.name,
                "status": o.status,
                "deadline": str(o.deadline),
                "revenue": revenue,
                "material_cost": material_cost,
                "labor_cost": labor_cost,
                "estimated_cost": estimated_cost,
                "margin": margin,
                "margin_pct": margin_pct,
                "paid_amount": round(paid_amt, 2),
                "overdue_amount": round(overdue_amt, 2),
                "payment_status": pay_status,
            }
        )

    summary_metrics = {
        "inflow_30d": round(inflow_30d, 2),
        "outflow_30d": round(outflow_30d, 2),
        "net_30d": round(inflow_30d - outflow_30d, 2),
        "overdue_receivables": round(overdue_receivables, 2),
        "cash_tied_up": round(cash_tied_up, 2),
    }

    input_hash = compute_input_hash(
        "cash", {"v": "trilingual_v2_noslop", "summary": summary_metrics, "overdue": overdue_items}
    )
    if not force_refresh:
        cached = AIInsight.objects.filter(factory=factory, type="cash", input_hash=input_hash).first()
        if cached:
            return cached.payload

    if overdue_items:
        top_ov = max(overdue_items, key=lambda x: x["amount"])
        fallback_en = (
            f"Top cash exposure: ${top_ov['amount']:,.0f} overdue from {top_ov['client_name']} "
            f"({top_ov['order_number']}, {top_ov['days_overdue']} days past due) while "
            f"${summary_metrics['cash_tied_up']:,.0f} in working capital is locked in active floor orders."
        )
        fallback_uz = (
            f"Asosiy pul oqimi xavfi: {top_ov['client_name']} bo'yicha ${top_ov['amount']:,.0f} muddati o'tgan qarzdorlik "
            f"({top_ov['order_number']}, {top_ov['days_overdue']} kun kechikkan) va faol buyurtmalarda "
            f"${summary_metrics['cash_tied_up']:,.0f} aylanma mablag' band qilingan."
        )
        fallback_ru = (
            f"Главный кассовый риск: просрочка ${top_ov['amount']:,.0f} от {top_ov['client_name']} "
            f"({top_ov['order_number']}, {top_ov['days_overdue']} дн. просрочки) при замороженных в незавершенном производстве "
            f"${summary_metrics['cash_tied_up']:,.0f} оборотных средств."
        )
    else:
        fallback_en = (
            f"${summary_metrics['cash_tied_up']:,.0f} is currently tied up in active work-in-progress "
            f"against a 30-day projected net cash flow of ${summary_metrics['net_30d']:,.0f}."
        )
        fallback_uz = (
            f"Faol ishlab chiqarishda ${summary_metrics['cash_tied_up']:,.0f} aylanma mablag' band bo'lib, "
            f"30 kunlik sof pul oqimi prognozi ${summary_metrics['net_30d']:,.0f} ni tashkil etmoqda."
        )
        fallback_ru = (
            f"В активном производстве заморожено ${summary_metrics['cash_tied_up']:,.0f} оборотного капитала "
            f"при прогнозе чистого денежного потока за 30 дней ${summary_metrics['net_30d']:,.0f}."
        )

    source = "deterministic_fallback"
    llm_res = call_gemini_json(
        "Textile factory finance advisor. State the top cash risk in 1 plain sentence with exact numbers. No buzzwords or em dashes. "
        "JSON: {\"risk_sentence_en\":\"...\",\"risk_sentence_uz\":\"...\",\"risk_sentence_ru\":\"...\"}",
        {"m": summary_metrics, "ov": overdue_items[:2]},
        max_output_tokens=420,
    )
    if llm_res and llm_res.get("risk_sentence_en"):
        source = "gemini"
        fallback_en = llm_res["risk_sentence_en"]
        fallback_uz = llm_res.get("risk_sentence_uz", fallback_uz)
        fallback_ru = llm_res.get("risk_sentence_ru", fallback_ru)

    payload = {
        "factory_id": factory.id,
        "summary": summary_metrics,
        "overdue_invoices": overdue_items,
        "cashflow_30d_chart": buckets,
        "orders": order_rows,
        "ai_summary": {
            "en": fallback_en,
            "uz": fallback_uz,
            "ru": fallback_ru,
        },
        "source": source,
    }
    AIInsight.objects.update_or_create(
        factory=factory,
        order=None,
        type="cash",
        defaults={"input_hash": input_hash, "payload": payload, "source": source},
    )
    return payload


def get_exchange_matches(
    factory: Factory, order_id: int | None = None, force_refresh: bool = False
) -> dict:
    orders_qs = Order.objects.filter(factory=factory, status__in=["new", "in_production"])
    if order_id:
        orders_qs = orders_qs.filter(id=order_id)

    open_listings = list(
        Listing.objects.filter(status="open")
        .exclude(factory=factory)
        .select_related("factory")
    )

    material_matches = []
    for o in orders_qs.select_related("product", "client"):
        shortage = check_order_material_shortage(o)
        if not shortage["has_shortage"]:
            continue

        mat_words = [
            w.lower()
            for w in (shortage["material_type"] + " " + shortage["color"]).replace("-", " ").split()
            if len(w) > 2
        ]
        scored = []
        for lst in open_listings:
            if lst.kind not in ("material", "remnant"):
                continue
            haystack = f"{lst.item_name} {lst.color} {lst.description}".lower()
            word_hits = sum(1 for w in mat_words if w in haystack)
            color_match = bool(shortage["color"]) and (shortage["color"].lower() in haystack)
            if word_hits == 0 and not color_match:
                continue

            covers_full = float(lst.qty) >= shortage["shortage_qty"]
            score = (
                word_hits * 25
                + (30 if color_match else 0)
                + (20 if covers_full else 8)
                - min(15, lst.distance_km // 5)
            )
            fill_qty = min(float(lst.qty), shortage["shortage_qty"])
            est_total = round(fill_qty * float(lst.price), 2)
            scored.append(
                {
                    "listing_id": lst.id,
                    "seller_factory": lst.factory.name,
                    "seller_region": lst.factory.region,
                    "kind": lst.kind,
                    "item_name": lst.item_name,
                    "color": lst.color,
                    "grade": lst.grade,
                    "available_qty": float(lst.qty),
                    "recommended_qty": round(fill_qty, 2),
                    "unit": lst.unit,
                    "unit_price": float(lst.price),
                    "estimated_cost": est_total,
                    "distance_km": lst.distance_km,
                    "location": lst.location,
                    "covers_full_shortage": covers_full,
                    "match_score": min(99, max(55, score)),
                    "reason_en": (
                        f"Covers {'100%' if covers_full else 'part'} of {o.order_number}'s "
                        f"{shortage['shortage_qty']} {shortage['unit']} shortage from {lst.factory.name} "
                        f"({lst.distance_km} km away, ~${est_total:,.0f} total). Same-day pickup unblocks cutting."
                    ),
                    "reason_uz": (
                        f"{o.order_number} buyurtmasidagi {shortage['shortage_qty']} {shortage['unit']} tanqislikni "
                        f"{lst.factory.name} omboridan ({lst.distance_km} km masofa, jami ~${est_total:,.0f}) "
                        f"shu kunning o'zida qoplab, bichishni ochib beradi."
                    ),
                    "reason_ru": (
                        f"Покрывает {'100%' if covers_full else 'часть'} дефицита ({shortage['shortage_qty']} {shortage['unit']}) по заказу {o.order_number} "
                        f"со склада {lst.factory.name} ({lst.distance_km} км, ~${est_total:,.0f}). Самовывоз сегодня разблокирует раскрой."
                    ),
                }
            )
        scored.sort(key=lambda x: (-x["match_score"], x["distance_km"], x["unit_price"]))
        if scored:
            material_matches.append(
                {
                    "order_id": o.id,
                    "order_number": o.order_number,
                    "product_name": o.product.name,
                    "deadline": str(o.deadline),
                    "shortage": shortage,
                    "candidates": scored[:3],
                }
            )

    skill_forecast = get_skill_gap_insights(factory, weeks=2)
    idle_suggestions = []
    if skill_forecast["weekly_forecast"]:
        w1 = skill_forecast["weekly_forecast"][0]
        for sk_row in w1["skills"]:
            if sk_row["is_idle_opportunity"] and sk_row["idle_hours"] >= 35:
                postable_hrs = int(round(sk_row["idle_hours"] * 0.65, -1))
                suggested_rate = 7.50 if sk_row["skill"] == "knitting" else 5.50
                est_rev = round(postable_hrs * suggested_rate, 0)
                idle_suggestions.append(
                    {
                        "skill": sk_row["skill"],
                        "skill_label_en": sk_row["skill_label_en"],
                        "skill_label_uz": sk_row["skill_label_uz"],
                        "skill_label_ru": sk_row["skill_label_ru"],
                        "utilization_pct": sk_row["utilization_pct"],
                        "idle_hours": sk_row["idle_hours"],
                        "recommended_post_hours": postable_hrs,
                        "suggested_hourly_rate": suggested_rate,
                        "potential_revenue_usd": est_rev,
                        "pitch_en": (
                            f"{sk_row['skill_label_en']} is at {sk_row['utilization_pct']}% load this week "
                            f"({sk_row['idle_hours']} idle hrs). Post {postable_hrs} hrs on the Exchange at "
                            f"${suggested_rate:.2f}/hr to bring in ~${est_rev:,.0f}."
                        ),
                        "pitch_uz": (
                            f"Shu hafta {sk_row['skill_label_uz']} bo'limi atigi {sk_row['utilization_pct']}% band "
                            f"({sk_row['idle_hours']} bo'sh soat). Birjaga {postable_hrs} soatni ${suggested_rate:.2f}/soat "
                            f"narxda joylab, qo'shimcha ~${est_rev:,.0f} daromad oling."
                        ),
                        "pitch_ru": (
                            f"Участок «{sk_row['skill_label_ru']}» загружен лишь на {sk_row['utilization_pct']}% на этой неделе "
                            f"({sk_row['idle_hours']} свободных ч). Разместите {postable_hrs} ч на Бирже по ${suggested_rate:.2f}/ч "
                            f"для получения ~${est_rev:,.0f} дополнительной выручки."
                        ),
                    }
                )

    return {
        "factory_id": factory.id,
        "order_filter": order_id,
        "material_matches": material_matches,
        "idle_capacity_suggestions": idle_suggestions,
    }


def get_daily_digest(factory: Factory, force_refresh: bool = False) -> dict:
    risks = get_delay_risk_insights(factory, force_refresh=force_refresh)
    skills = get_skill_gap_insights(factory, weeks=4)
    cash = get_cash_insights(factory, force_refresh=force_refresh)
    matches = get_exchange_matches(factory, force_refresh=force_refresh)

    candidates = []

    high_risk_orders = [
        o for o in risks["orders"] if o["status"] in ("new", "in_production") and o["risk_level"] == "high"
    ]
    match_by_order = {m["order_id"]: m for m in matches["material_matches"]}

    for ro in high_risk_orders:
        m = match_by_order.get(ro["order_id"])
        if m and m["candidates"]:
            best = m["candidates"][0]
            candidates.append(
                {
                    "priority": 1,
                    "category": "delay_and_exchange",
                    "severity": "critical",
                    "order_id": ro["order_id"],
                    "listing_id": best["listing_id"],
                    "target_tab": "orders",
                    "title_en": f"Unblock {ro['order_number']} ({ro['client_name']}) via Exchange Match",
                    "title_uz": f"{ro['order_number']} ({ro['client_name']}) buyurtmasini Birja orqali oching",
                    "title_ru": f"Разблокируйте заказ {ro['order_number']} ({ro['client_name']}) через B2B-Биржу",
                    "detail_en": (
                        f"{ro['order_number']} is projected {abs(ro['buffer_days'])}d late due to a "
                        f"{ro['material_shortage']['shortage_qty']} {ro['material_shortage']['unit']} "
                        f"{ro['material_shortage']['color']} {ro['material_shortage']['material_type']} shortage. "
                        f"{best['seller_factory']} ({best['distance_km']} km away) has {best['available_qty']} {best['unit']} "
                        f"open at ${best['unit_price']}/{best['unit']}."
                    ),
                    "detail_uz": (
                        f"{ro['order_number']} buyurtmasi {ro['material_shortage']['shortage_qty']} {ro['material_shortage']['unit']} "
                        f"{ro['material_shortage']['color']} {ro['material_shortage']['material_type']} tanqisligi sabab "
                        f"{abs(ro['buffer_days'])} kunga kechikmoqda. {best['seller_factory']} ({best['distance_km']} km) "
                        f"omborida ${best['unit_price']}/{best['unit']} narxda tayyor zaxira bor."
                    ),
                    "detail_ru": (
                        f"Заказ {ro['order_number']} отстает на {abs(ro['buffer_days'])} дн. из-за нехватки "
                        f"{ro['material_shortage']['shortage_qty']} {ro['material_shortage']['unit']} полотна "
                        f"{ro['material_shortage']['color']} {ro['material_shortage']['material_type']}. "
                        f"У фабрики {best['seller_factory']} ({best['distance_km']} км) доступно {best['available_qty']} {best['unit']} "
                        f"по ${best['unit_price']}/{best['unit']}."
                    ),
                    "cta_en": f"Inspect {ro['order_number']} & Reserve Material",
                    "cta_uz": f"{ro['order_number']} ni ko'rish va xomashyoni band qilish",
                    "cta_ru": f"Открыть {ro['order_number']} и забронировать сырье",
                }
            )
            break

    if skills["flagged_gaps"]:
        top_gap = max(skills["flagged_gaps"], key=lambda g: g["shortfall_hours"])
        order_codes = ", ".join(a["order_number"] for a in top_gap["affected_orders"][:3])
        candidates.append(
            {
                "priority": 2,
                "category": "skill_gap",
                "severity": "high",
                "target_tab": "workforce",
                "title_en": (
                    f"Close {top_gap['shortfall_hours']}h {top_gap['skill_label_en']} Deficit ({top_gap['week_label']})"
                ),
                "title_uz": (
                    f"{top_gap['skill_label_uz']} bo'limidagi {top_gap['shortfall_hours']} soatlik tanqislikni yoping ({top_gap['week_label']})"
                ),
                "title_ru": (
                    f"Закройте дефицит {top_gap['shortfall_hours']} ч на участке «{top_gap['skill_label_ru']}» ({top_gap['week_label']})"
                ),
                "detail_en": (
                    f"Demand hits {top_gap['demand_hours']}h vs {top_gap['supply_hours']}h capacity "
                    f"({top_gap['utilization_pct']}% load) across {order_codes}. Add 1 evening shift or subcontract 30%."
                ),
                "detail_uz": (
                    f"{order_codes} buyurtmalari hisobiga yuklama {top_gap['demand_hours']} soatga chiqdi "
                    f"(mavjud quvvat {top_gap['supply_hours']} soat, yuklama {top_gap['utilization_pct']}%). Kechki smena qo'shing."
                ),
                "detail_ru": (
                    f"Потребность достигла {top_gap['demand_hours']} ч при ресурсе {top_gap['supply_hours']} ч "
                    f"(загрузка {top_gap['utilization_pct']}%) по заказам {order_codes}. Добавьте вечернюю смену или субподряд."
                ),
                "cta_en": "Open Workforce Forecast",
                "cta_uz": "Ishchi kuchi jadvalini ochish",
                "cta_ru": "Открыть график загрузки цеха",
            }
        )

    if cash["overdue_invoices"]:
        ov = max(cash["overdue_invoices"], key=lambda x: x["amount"])
        candidates.append(
            {
                "priority": 3,
                "category": "cash",
                "severity": "high",
                "target_tab": "cash",
                "title_en": f"Collect ${ov['amount']:,.0f} Overdue Invoice from {ov['client_name']}",
                "title_uz": f"{ov['client_name']} mijozidan muddati o'tgan ${ov['amount']:,.0f} to'lovni undiring",
                "title_ru": f"Взыщите просроченный платеж ${ov['amount']:,.0f} от {ov['client_name']}",
                "detail_en": (
                    f"Invoice on {ov['order_number']} is {ov['days_overdue']} days past due (due {ov['due_date']}). "
                    f"Collecting today frees working capital for incoming yarn purchases."
                ),
                "detail_uz": (
                    f"{ov['order_number']} bo'yicha to'lov muddati {ov['days_overdue']} kun o'tgan ({ov['due_date']}). "
                    f"Bugun undirish yangi ip xaridlari uchun aylanma mablag'ni bo'shatadi."
                ),
                "detail_ru": (
                    f"Оплата по заказу {ov['order_number']} просрочена на {ov['days_overdue']} дн. (срок {ov['due_date']}). "
                    f"Поступление средств сегодня высвободит оборотный капитал под закупку пряжи."
                ),
                "cta_en": "Review Cash & Receivables",
                "cta_uz": "Moliya va qarzdorlikni ko'rish",
                "cta_ru": "Проверить финансы и дебиторку",
            }
        )

    if len(candidates) < 3 and matches["idle_capacity_suggestions"]:
        ic = matches["idle_capacity_suggestions"][0]
        candidates.append(
            {
                "priority": 4,
                "category": "exchange_capacity",
                "severity": "medium",
                "target_tab": "exchange",
                "title_en": f"Monetize {ic['recommended_post_hours']}h Idle {ic['skill_label_en']} (~${ic['potential_revenue_usd']:,.0f})",
                "title_uz": f"Bo'sh turgan {ic['recommended_post_hours']} soat quvvatni Birjaga chiqaring (~${ic['potential_revenue_usd']:,.0f})",
                "title_ru": f"Монетизируйте {ic['recommended_post_hours']} ч простоя «{ic['skill_label_ru']}» (~${ic['potential_revenue_usd']:,.0f})",
                "detail_en": ic["pitch_en"],
                "detail_uz": ic["pitch_uz"],
                "detail_ru": ic["pitch_ru"],
                "cta_en": "Publish Capacity on Exchange",
                "cta_uz": "Birjaga e'lon joylash",
                "cta_ru": "Разместить мощность на Бирже",
            }
        )

    top_three = candidates[:3]
    today_str = timezone.localdate().strftime("%d %b %Y")

    tg_lines_en = [
        f"🏭 *TextilePilot Morning Brief: {factory.name}*",
        f"📅 {today_str} | High-Risk Orders: {risks['summary_counts']['high']} | Overdue: ${cash['summary']['overdue_receivables']:,.0f}",
        "",
    ]
    tg_lines_uz = [
        f"🏭 *TextilePilot Ertalabki Xulosa: {factory.name}*",
        f"📅 {today_str} | Xavfli buyurtmalar: {risks['summary_counts']['high']} ta | Kechikkan to'lov: ${cash['summary']['overdue_receivables']:,.0f}",
        "",
    ]
    tg_lines_ru = [
        f"🏭 *Утренняя сводка TextilePilot: {factory.name}*",
        f"📅 {today_str} | Заказов под угрозой срыва: {risks['summary_counts']['high']} | Просрочка: ${cash['summary']['overdue_receivables']:,.0f}",
        "",
    ]
    icons = ["🔴 1.", "🟠 2.", "🟡 3."]
    for idx, item in enumerate(top_three):
        tg_lines_en.append(f"{icons[idx]} *{item['title_en']}*\n   {item['detail_en']}")
        tg_lines_uz.append(f"{icons[idx]} *{item['title_uz']}*\n   {item['detail_uz']}")
        tg_lines_ru.append(f"{icons[idx]} *{item['title_ru']}*\n   {item['detail_ru']}")

    tg_lines_en.append("\n📲 _Reply 1, 2, or 3 in Control Tower to execute._")
    tg_lines_uz.append("\n📲 _Bajarish uchun Boshqaruv panelida 1, 2 yoki 3-bandni tanlang._")
    tg_lines_ru.append("\n📲 _Выберите пункт 1, 2 или 3 в Панели управления для выполнения._")

    return {
        "factory_id": factory.id,
        "factory_name": factory.name,
        "date": str(timezone.localdate()),
        "top_actions": top_three,
        "telegram_text_en": "\n".join(tg_lines_en),
        "telegram_text_uz": "\n".join(tg_lines_uz),
        "telegram_text_ru": "\n".join(tg_lines_ru),
        "kpis": {
            "active_orders": sum(
                1 for o in risks["orders"] if o["status"] in ("new", "in_production")
            ),
            "high_risk_orders": risks["summary_counts"]["high"],
            "medium_risk_orders": risks["summary_counts"]["medium"],
            "skill_gaps_count": len(skills["flagged_gaps"]),
            "overdue_receivables": cash["summary"]["overdue_receivables"],
            "inflow_30d": cash["summary"]["inflow_30d"],
            "outflow_30d": cash["summary"]["outflow_30d"],
            "exchange_matches_count": len(matches["material_matches"]) + len(matches["idle_capacity_suggestions"]),
        },
    }


def get_market_advisor_recommendations(
    factory: Factory, profile_data: dict, force_refresh: bool = False
) -> dict:
    profile_text = " ".join(
        [
            str(profile_data.get("machines", "")),
            str(profile_data.get("fabrics", "")),
            str(profile_data.get("certifications", "")),
            str(profile_data.get("current_product_mix", "")),
        ]
    ).lower()
    capacity = int(profile_data.get("monthly_capacity") or factory.monthly_capacity or 25000)

    input_hash = compute_input_hash(
        "advisor", {"v": "trilingual_v2_noslop", "profile": profile_data, "capacity": capacity}
    )
    if not force_refresh:
        cached = AIInsight.objects.filter(
            factory=factory, type="advisor", input_hash=input_hash
        ).first()
        if cached:
            return cached.payload

    scored_items = []
    for item in ADVISOR_CATALOG:
        hits = sum(1 for kw in item["keywords"] if kw in profile_text)
        fit_score = min(98, 68 + hits * 6)
        has_oekotex = "oeko" in profile_text or "iso" in profile_text

        rationale_en = (
            f"Fits a {capacity:,} pcs/mo plant ({fit_score}% match). "
            f"Your current machines and fabric stock can run a pilot batch in 2–3 weeks"
            f"{', and your OEKO-TEX/ISO certificates qualify for EU GSP+ buyers.' if has_oekotex else '.'}"
        )
        rationale_uz = (
            f"Oyiga {capacity:,} dona quvvatga ega sexingiz uchun yuqori moslik ({fit_score}%). "
            f"Mavjud dastgoh va mato tajribangiz bilan 2–3 haftada sinov partiyasini boshlash mumkin"
            f"{' hamda OEKO-TEX/ISO sertifikatingiz Yevropa GSP+ eksportiga yo‘l ochadi.' if has_oekotex else '.'}"
        )
        rationale_ru = (
            f"Высокая совместимость ({fit_score}%) для мощности {capacity:,} ед./мес. "
            f"Текущий парк оборудования позволяет запустить пилотную партию за 2–3 недели"
            f"{' и выйти на европейских GSP+ закупщиков благодаря сертификации OEKO-TEX/ISO.' if has_oekotex else '.'}"
        )
        scored_items.append(
            {
                "code": item["code"],
                "title_en": item["title_en"],
                "title_uz": item["title_uz"],
                "title_ru": item["title_ru"],
                "category": item["category"],
                "fit_score": fit_score,
                "assumed_margin_pct": item["assumed_margin_pct"],
                "demand_trend_en": item["demand_trend_en"],
                "demand_trend_uz": item["demand_trend_uz"],
                "demand_trend_ru": item["demand_trend_ru"],
                "target_markets": item["target_markets"],
                "required_inputs_en": item["required_inputs_en"],
                "required_inputs_uz": item["required_inputs_uz"],
                "required_inputs_ru": item["required_inputs_ru"],
                "value_chain_note_en": item["value_chain_note_en"],
                "value_chain_note_uz": item["value_chain_note_uz"],
                "value_chain_note_ru": item["value_chain_note_ru"],
                "rationale_en": rationale_en,
                "rationale_uz": rationale_uz,
                "rationale_ru": rationale_ru,
            }
        )

    scored_items.sort(key=lambda x: -x["fit_score"])
    top_recs = scored_items[:4]
    source = "deterministic_fallback"

    llm_res = call_gemini_json(
        "Uzbekistan textile export advisor. Write 1 concrete sentence per code referencing the factory's machines, certs, and capacity. No buzzwords or em dashes. "
        "JSON: {\"rationales\":{\"<code>\":{\"rationale_en\":\"...\",\"rationale_uz\":\"...\",\"rationale_ru\":\"...\"}}}",
        {
            "cap": capacity,
            "certs": profile_data.get("certifications"),
            "items": [{"code": r["code"], "title": r["title_en"], "fit": r["fit_score"]} for r in top_recs],
        },
        max_output_tokens=950,
    )
    if llm_res and isinstance(llm_res.get("rationales"), dict):
        source = "gemini"
        for rec in top_recs:
            custom = llm_res["rationales"].get(rec["code"])
            if isinstance(custom, dict) and custom.get("rationale_en"):
                rec["rationale_en"] = custom["rationale_en"]
                rec["rationale_uz"] = custom.get("rationale_uz", rec["rationale_uz"])
                rec["rationale_ru"] = custom.get("rationale_ru", rec["rationale_ru"])

    payload = {
        "data_as_of": DATA_AS_OF,
        "disclaimer_en": DATA_SOURCE_NOTE_EN,
        "disclaimer_uz": DATA_SOURCE_NOTE_UZ,
        "disclaimer_ru": DATA_SOURCE_NOTE_RU,
        "uzbekistan_export_macro": UZBEKISTAN_EXPORT_MACRO,
        "profile_used": profile_data,
        "recommendations": top_recs,
        "source": source,
    }
    AIInsight.objects.update_or_create(
        factory=factory,
        order=None,
        type="advisor",
        defaults={"input_hash": input_hash, "payload": payload, "source": source},
    )
    return payload
