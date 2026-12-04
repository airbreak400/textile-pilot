from django.db.models import Q
from django.shortcuts import get_object_or_404
from django.utils import timezone
from rest_framework import status, viewsets
from rest_framework.decorators import action, api_view
from rest_framework.exceptions import PermissionDenied, ValidationError
from rest_framework.response import Response

from .models import (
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
    Worker,
)
from .serializers import (
    AppointmentSerializer,
    ClientSerializer,
    CrmDealSerializer,
    FactorySerializer,
    ListingRequestSerializer,
    ListingSerializer,
    MaterialSerializer,
    OrderSerializer,
    OrderStageSerializer,
    PaymentSerializer,
    ProductSerializer,
    WorkerSerializer,
)
from .services.engines import (
    compute_order_risk_metrics,
    get_cash_insights,
    get_daily_digest,
    get_delay_risk_insights,
    get_exchange_matches,
    get_market_advisor_recommendations,
    get_skill_gap_insights,
    invalidate_factory_insights,
    schedule_order_stages,
)


def get_active_factory(request) -> Factory:
    fid = request.headers.get("X-Factory-ID") or request.query_params.get("factory")
    if fid:
        factory = Factory.objects.filter(id=fid).first()
        if factory:
            return factory
    primary = Factory.objects.filter(is_primary=True).first()
    if primary:
        return primary
    first = Factory.objects.first()
    if first:
        return first
    return Factory.objects.create(name="Namangan Trikotaj Lux", region="Namangan", is_primary=True)


def assert_same_factory(obj_factory_id: int, active_factory: Factory):
    if obj_factory_id != active_factory.id:
        raise PermissionDenied("Resource belongs to a different factory.")


class FactoryViewSet(viewsets.ModelViewSet):
    queryset = Factory.objects.all().order_by("-is_primary", "id")
    serializer_class = FactorySerializer

    @action(detail=False, methods=["get", "patch"])
    def current(self, request):
        factory = get_active_factory(request)
        if request.method == "PATCH":
            serializer = self.get_serializer(factory, data=request.data, partial=True)
            serializer.is_valid(raise_exception=True)
            serializer.save()
            invalidate_factory_insights(factory)
            return Response(serializer.data)
        return Response(self.get_serializer(factory).data)


class ClientViewSet(viewsets.ModelViewSet):
    serializer_class = ClientSerializer

    def get_queryset(self):
        factory = get_active_factory(self.request)
        return Client.objects.filter(factory=factory).order_by("-annual_volume_usd", "name")

    def perform_create(self, serializer):
        factory = get_active_factory(self.request)
        serializer.save(factory=factory)


class CrmDealViewSet(viewsets.ModelViewSet):
    serializer_class = CrmDealSerializer

    def get_queryset(self):
        factory = get_active_factory(self.request)
        qs = CrmDeal.objects.filter(factory=factory).select_related(
            "client", "product", "converted_order"
        )
        stage = self.request.query_params.get("stage")
        if stage:
            qs = qs.filter(stage=stage)
        return qs

    def perform_create(self, serializer):
        factory = get_active_factory(self.request)
        serializer.save(factory=factory)

    def perform_update(self, serializer):
        factory = get_active_factory(self.request)
        assert_same_factory(serializer.instance.factory_id, factory)
        serializer.save()

    def perform_destroy(self, instance):
        factory = get_active_factory(self.request)
        assert_same_factory(instance.factory_id, factory)
        instance.delete()

    @action(detail=True, methods=["post"])
    def convert_to_order(self, request, pk=None):
        from datetime import timedelta

        deal = self.get_object()
        factory = get_active_factory(request)
        assert_same_factory(deal.factory_id, factory)

        if deal.converted_order_id:
            return Response(
                {
                    "deal": CrmDealSerializer(deal).data,
                    "order": OrderSerializer(deal.converted_order).data,
                }
            )

        client = deal.client
        if not client:
            client = Client.objects.create(
                factory=factory,
                name=deal.buyer_company,
                country=deal.buyer_country or "Poland",
                contact=deal.contact_person or deal.contact_email or "Buyer Procurement",
                email=deal.contact_email,
                payment_terms_days=21,
            )
            deal.client = client

        product = deal.product or Product.objects.first()
        if not product:
            raise ValidationError({"product": "At least one product is required to create an order."})

        qty = max(1, deal.estimated_qty or 2000)
        unit_price = round(float(deal.estimated_value_usd) / float(qty), 2) if deal.estimated_value_usd else float(product.target_export_price)
        today = timezone.localdate()
        deadline = max(deal.expected_close_date + timedelta(days=14), today + timedelta(days=16))

        order = Order.objects.create(
            factory=factory,
            client=client,
            product=product,
            qty=qty,
            unit_price=unit_price,
            order_date=today,
            deadline=deadline,
            status="new",
            required_material_type=product.default_material_type,
            required_material_color="Navy",
            notes=f"Converted from CRM Deal: {deal.title}",
        )
        schedule_order_stages(order)
        deal.stage = "won"
        deal.probability_pct = 100
        deal.converted_order = order
        deal.save()
        invalidate_factory_insights(factory)

        return Response(
            {
                "deal": CrmDealSerializer(deal).data,
                "order": OrderSerializer(order).data,
            },
            status=status.HTTP_201_CREATED,
        )


class AppointmentViewSet(viewsets.ModelViewSet):
    serializer_class = AppointmentSerializer

    def get_queryset(self):
        factory = get_active_factory(self.request)
        return Appointment.objects.filter(factory=factory).select_related("client", "deal", "order")

    def perform_create(self, serializer):
        factory = get_active_factory(self.request)
        serializer.save(factory=factory)

    def perform_update(self, serializer):
        factory = get_active_factory(self.request)
        assert_same_factory(serializer.instance.factory_id, factory)
        serializer.save()

    def perform_destroy(self, instance):
        factory = get_active_factory(self.request)
        assert_same_factory(instance.factory_id, factory)
        instance.delete()


class ProductViewSet(viewsets.ModelViewSet):
    queryset = Product.objects.all().order_by("category", "name")
    serializer_class = ProductSerializer


class WorkerViewSet(viewsets.ModelViewSet):
    serializer_class = WorkerSerializer

    def get_queryset(self):
        factory = get_active_factory(self.request)
        qs = Worker.objects.filter(factory=factory).order_by("skill", "name")
        skill = self.request.query_params.get("skill")
        if skill:
            qs = qs.filter(skill=skill)
        return qs

    def perform_create(self, serializer):
        factory = get_active_factory(self.request)
        serializer.save(factory=factory)
        invalidate_factory_insights(factory)

    def perform_update(self, serializer):
        factory = get_active_factory(self.request)
        assert_same_factory(serializer.instance.factory_id, factory)
        serializer.save()
        invalidate_factory_insights(factory)

    def perform_destroy(self, instance):
        factory = get_active_factory(self.request)
        assert_same_factory(instance.factory_id, factory)
        instance.delete()
        invalidate_factory_insights(factory)


class MaterialViewSet(viewsets.ModelViewSet):
    serializer_class = MaterialSerializer

    def get_queryset(self):
        factory = get_active_factory(self.request)
        return Material.objects.filter(factory=factory).order_by("type", "color")

    def perform_create(self, serializer):
        factory = get_active_factory(self.request)
        serializer.save(factory=factory)
        invalidate_factory_insights(factory)

    def perform_update(self, serializer):
        factory = get_active_factory(self.request)
        assert_same_factory(serializer.instance.factory_id, factory)
        serializer.save()
        invalidate_factory_insights(factory)

    def perform_destroy(self, instance):
        factory = get_active_factory(self.request)
        assert_same_factory(instance.factory_id, factory)
        instance.delete()
        invalidate_factory_insights(factory)


class PaymentViewSet(viewsets.ModelViewSet):
    serializer_class = PaymentSerializer

    def get_queryset(self):
        factory = get_active_factory(self.request)
        return Payment.objects.filter(order__factory=factory).select_related("order", "order__client")

    def perform_create(self, serializer):
        factory = get_active_factory(self.request)
        order = serializer.validated_data["order"]
        assert_same_factory(order.factory_id, factory)
        serializer.save()
        invalidate_factory_insights(factory)

    def perform_update(self, serializer):
        factory = get_active_factory(self.request)
        assert_same_factory(serializer.instance.order.factory_id, factory)
        serializer.save()
        invalidate_factory_insights(factory)

    def perform_destroy(self, instance):
        factory = get_active_factory(self.request)
        assert_same_factory(instance.order.factory_id, factory)
        instance.delete()
        invalidate_factory_insights(factory)


class OrderViewSet(viewsets.ModelViewSet):
    serializer_class = OrderSerializer

    def get_queryset(self):
        factory = get_active_factory(self.request)
        qs = (
            Order.objects.filter(factory=factory)
            .select_related("client", "product")
            .prefetch_related("stages", "payments")
        )
        status_param = self.request.query_params.get("status")
        if status_param:
            qs = qs.filter(status=status_param)
        client_param = self.request.query_params.get("client")
        if client_param:
            qs = qs.filter(client_id=client_param)
        dl_from = self.request.query_params.get("deadline_from")
        if dl_from:
            qs = qs.filter(deadline__gte=dl_from)
        dl_to = self.request.query_params.get("deadline_to")
        if dl_to:
            qs = qs.filter(deadline__lte=dl_to)
        search = self.request.query_params.get("search")
        if search:
            qs = qs.filter(
                Q(order_number__icontains=search)
                | Q(client__name__icontains=search)
                | Q(product__name__icontains=search)
            )
        return qs

    def list(self, request, *args, **kwargs):
        factory = get_active_factory(request)
        qs = self.get_queryset()
        serializer = self.get_serializer(qs, many=True)
        risk_data = get_delay_risk_insights(factory)
        risk_by_id = {item["order_id"]: item for item in risk_data["orders"]}
        risk_filter = request.query_params.get("risk_level")

        enriched = []
        for row in serializer.data:
            r_info = risk_by_id.get(row["id"])
            if risk_filter and (not r_info or r_info["risk_level"] != risk_filter):
                continue
            enriched.append({**row, "risk": r_info})
        return Response(enriched)

    def retrieve(self, request, *args, **kwargs):
        instance = self.get_object()
        factory = get_active_factory(request)
        assert_same_factory(instance.factory_id, factory)
        serializer = self.get_serializer(instance)
        risk_data = get_delay_risk_insights(factory)
        r_info = next(
            (item for item in risk_data["orders"] if item["order_id"] == instance.id),
            compute_order_risk_metrics(instance),
        )
        matches = get_exchange_matches(factory, order_id=instance.id)
        return Response(
            {
                **serializer.data,
                "risk": r_info,
                "exchange_matches": matches["material_matches"],
            }
        )

    def perform_create(self, serializer):
        factory = get_active_factory(self.request)
        order = serializer.save(factory=factory)
        schedule_order_stages(order)
        invalidate_factory_insights(factory)

    def perform_update(self, serializer):
        factory = get_active_factory(self.request)
        assert_same_factory(serializer.instance.factory_id, factory)
        old_deadline = serializer.instance.deadline
        old_qty = serializer.instance.qty
        order = serializer.save()
        if (order.deadline != old_deadline or order.qty != old_qty) and not order.stages.exclude(
            status="pending"
        ).exists():
            schedule_order_stages(order)
        invalidate_factory_insights(factory)

    def perform_destroy(self, instance):
        factory = get_active_factory(self.request)
        assert_same_factory(instance.factory_id, factory)
        instance.delete()
        invalidate_factory_insights(factory)


@api_view(["PATCH"])
def update_order_stage(request, pk: int):
    stage = get_object_or_404(OrderStage.objects.select_related("order", "order__factory"), pk=pk)
    factory = get_active_factory(request)
    assert_same_factory(stage.order.factory_id, factory)

    serializer = OrderStageSerializer(stage, data=request.data, partial=True)
    serializer.is_valid(raise_exception=True)

    now = timezone.now()
    new_status = serializer.validated_data.get("status", stage.status)
    extra_updates = {}

    if new_status == "active" and not stage.actual_start and "actual_start" not in serializer.validated_data:
        extra_updates["actual_start"] = now
        if stage.progress_pct == 0 and "progress_pct" not in serializer.validated_data:
            extra_updates["progress_pct"] = 25
        extra_updates["blocked_reason"] = ""
    elif new_status == "done":
        if not stage.actual_start and "actual_start" not in serializer.validated_data:
            extra_updates["actual_start"] = stage.planned_start
        if "actual_end" not in serializer.validated_data:
            extra_updates["actual_end"] = now
        extra_updates["progress_pct"] = 100
        extra_updates["blocked_reason"] = ""
    elif new_status == "pending":
        extra_updates["progress_pct"] = 0
        extra_updates["blocked_reason"] = ""

    updated_stage = serializer.save(**extra_updates)

    # Sync parent order status automatically
    order = updated_stage.order
    all_statuses = list(order.stages.values_list("status", flat=True))
    if all(s == "done" for s in all_statuses) and order.status in ("new", "in_production"):
        order.status = "shipped"
        order.save(update_fields=["status"])
    elif any(s in ("active", "done", "blocked") for s in all_statuses) and order.status == "new":
        order.status = "in_production"
        order.save(update_fields=["status"])

    invalidate_factory_insights(factory)
    risk_data = get_delay_risk_insights(factory, force_refresh=True)
    order_risk = next(
        (item for item in risk_data["orders"] if item["order_id"] == order.id),
        compute_order_risk_metrics(order),
    )

    return Response(
        {
            "stage": OrderStageSerializer(updated_stage).data,
            "order_status": order.status,
            "order_risk": order_risk,
        }
    )


class ListingViewSet(viewsets.ModelViewSet):
    serializer_class = ListingSerializer

    def get_queryset(self):
        qs = Listing.objects.select_related("factory").prefetch_related("requests")
        kind = self.request.query_params.get("kind")
        if kind:
            qs = qs.filter(kind=kind)
        status_param = self.request.query_params.get("status")
        if status_param:
            qs = qs.filter(status=status_param)
        region = self.request.query_params.get("region")
        if region:
            qs = qs.filter(
                Q(factory__region__icontains=region) | Q(location__icontains=region)
            )
        min_qty = self.request.query_params.get("min_qty")
        if min_qty:
            try:
                qs = qs.filter(qty__gte=float(min_qty))
            except ValueError:
                pass
        search = self.request.query_params.get("search") or self.request.query_params.get("material")
        if search:
            qs = qs.filter(
                Q(item_name__icontains=search)
                | Q(color__icontains=search)
                | Q(description__icontains=search)
            )
        return qs

    def perform_create(self, serializer):
        factory = get_active_factory(self.request)
        serializer.save(factory=factory, location=serializer.validated_data.get("location") or factory.region)
        invalidate_factory_insights(factory, types=["match", "digest"])

    def perform_update(self, serializer):
        factory = get_active_factory(self.request)
        serializer.save()
        invalidate_factory_insights(factory, types=["match", "digest"])

    @action(detail=True, methods=["post"])
    def request(self, request, pk=None):
        listing = self.get_object()
        requester = get_active_factory(request)
        qty = request.data.get("qty") or listing.qty
        try:
            qty_val = float(qty)
        except (TypeError, ValueError):
            raise ValidationError({"qty": "Invalid quantity."})
        if qty_val <= 0:
            raise ValidationError({"qty": "Quantity must be positive."})

        req_obj = ListingRequest.objects.create(
            listing=listing,
            requester_factory=requester,
            qty=qty_val,
            message=request.data.get("message", ""),
            status="pending",
        )
        if listing.status == "open":
            listing.status = "reserved"
            listing.save(update_fields=["status"])

        # Optional convenience: if order_id passed and user checks "apply_to_stock", add reserved stock & unblock stage
        apply_order_id = request.data.get("apply_to_order")
        if apply_order_id:
            target_order = Order.objects.filter(id=apply_order_id, factory=requester).first()
            if target_order and listing.kind in ("material", "remnant"):
                mat, created = Material.objects.get_or_create(
                    factory=requester,
                    type=target_order.required_material_type or listing.item_name,
                    color=target_order.required_material_color or listing.color or "Standard",
                    defaults={
                        "grade": listing.grade or "Grade A",
                        "qty": qty_val,
                        "unit": listing.unit,
                        "cost_per_unit": listing.price,
                        "location": f"Inbound from {listing.factory.name}",
                    },
                )
                if not created:
                    mat.qty = float(mat.qty) + qty_val
                    mat.save(update_fields=["qty"])
                for st in target_order.stages.filter(status="blocked"):
                    if "material" in (st.blocked_reason or "").lower() or "yarn" in (st.blocked_reason or "").lower() or "rib" in (st.blocked_reason or "").lower():
                        st.status = "active"
                        st.actual_start = st.actual_start or timezone.now()
                        st.progress_pct = max(st.progress_pct, 20)
                        st.blocked_reason = ""
                        st.save()

        invalidate_factory_insights(requester)
        return Response(ListingRequestSerializer(req_obj).data, status=status.HTTP_201_CREATED)

    @action(detail=False, methods=["get"])
    def matches(self, request):
        factory = get_active_factory(request)
        order_id = request.query_params.get("order")
        oid = int(order_id) if order_id and str(order_id).isdigit() else None
        return Response(get_exchange_matches(factory, order_id=oid))


@api_view(["GET"])
def insights_delay_risk(request):
    factory = get_active_factory(request)
    force = request.query_params.get("refresh") == "1"
    return Response(get_delay_risk_insights(factory, force_refresh=force))


@api_view(["GET"])
def insights_skill_gaps(request):
    factory = get_active_factory(request)
    try:
        weeks = max(1, min(12, int(request.query_params.get("weeks", 4))))
    except ValueError:
        weeks = 4
    return Response(get_skill_gap_insights(factory, weeks=weeks))


@api_view(["GET"])
def insights_cash(request):
    factory = get_active_factory(request)
    force = request.query_params.get("refresh") == "1"
    return Response(get_cash_insights(factory, force_refresh=force))


@api_view(["GET"])
def insights_digest(request):
    factory = get_active_factory(request)
    force = request.query_params.get("refresh") == "1"
    return Response(get_daily_digest(factory, force_refresh=force))


@api_view(["GET", "POST"])
def advisor_recommend(request):
    factory = get_active_factory(request)
    if request.method == "GET":
        profile = {
            "factory_name": factory.name,
            "region": factory.region,
            "machines": factory.machines,
            "fabrics": factory.fabrics_handled,
            "monthly_capacity": factory.monthly_capacity,
            "certifications": factory.certifications,
            "current_product_mix": "Basic cotton T-shirts, children's knit sets, fleece sweatshirts",
        }
        return Response(get_market_advisor_recommendations(factory, profile))

    profile = request.data or {}
    force = bool(profile.get("force_refresh", False))
    return Response(get_market_advisor_recommendations(factory, profile, force_refresh=force))


@api_view(["POST"])
def reset_demo_data(request):
    from .management.commands.seed_demo import seed_all_demo_data

    factory = seed_all_demo_data()
    return Response({"status": "ok", "factory_id": factory.id, "factory_name": factory.name})

