from rest_framework import serializers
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


class FactorySerializer(serializers.ModelSerializer):
    class Meta:
        model = Factory
        fields = "__all__"


class ClientSerializer(serializers.ModelSerializer):
    class Meta:
        model = Client
        fields = "__all__"
        extra_kwargs = {"factory": {"required": False}}


class ProductSerializer(serializers.ModelSerializer):
    class Meta:
        model = Product
        fields = "__all__"


class WorkerSerializer(serializers.ModelSerializer):
    class Meta:
        model = Worker
        fields = "__all__"
        extra_kwargs = {"factory": {"required": False}}


class MaterialSerializer(serializers.ModelSerializer):
    class Meta:
        model = Material
        fields = "__all__"
        extra_kwargs = {"factory": {"required": False}}


class PaymentSerializer(serializers.ModelSerializer):
    order_number = serializers.CharField(source="order.order_number", read_only=True)
    client_name = serializers.CharField(source="order.client.name", read_only=True)

    class Meta:
        model = Payment
        fields = [
            "id",
            "order",
            "order_number",
            "client_name",
            "amount",
            "label",
            "due_date",
            "paid_date",
        ]


class OrderStageSerializer(serializers.ModelSerializer):
    class Meta:
        model = OrderStage
        fields = [
            "id",
            "order",
            "name",
            "name_uz",
            "sequence",
            "required_skill",
            "standard_hours_per_100_units",
            "planned_start",
            "planned_end",
            "actual_start",
            "actual_end",
            "progress_pct",
            "status",
            "blocked_reason",
        ]
        read_only_fields = ["order"]


class OrderSerializer(serializers.ModelSerializer):
    client_name = serializers.CharField(source="client.name", read_only=True)
    client_country = serializers.CharField(source="client.country", read_only=True)
    product_name = serializers.CharField(source="product.name", read_only=True)
    product_name_uz = serializers.CharField(source="product.name_uz", read_only=True)
    product_category = serializers.CharField(source="product.category", read_only=True)
    unit = serializers.CharField(source="product.unit", read_only=True)
    stages = OrderStageSerializer(many=True, read_only=True)
    payments = PaymentSerializer(many=True, read_only=True)

    class Meta:
        model = Order
        fields = [
            "id",
            "factory",
            "order_number",
            "client",
            "client_name",
            "client_country",
            "product",
            "product_name",
            "product_name_uz",
            "product_category",
            "unit",
            "qty",
            "unit_price",
            "currency",
            "order_date",
            "deadline",
            "status",
            "required_material_type",
            "required_material_color",
            "required_material_qty",
            "notes",
            "stages",
            "payments",
        ]
        extra_kwargs = {"factory": {"required": False}}

    def validate_qty(self, value):
        if value <= 0:
            raise serializers.ValidationError("Quantity must be greater than zero.")
        return value

    def validate(self, attrs):
        order_date = attrs.get("order_date") or (self.instance.order_date if self.instance else None)
        deadline = attrs.get("deadline") or (self.instance.deadline if self.instance else None)
        if order_date and deadline and deadline < order_date:
            raise serializers.ValidationError({"deadline": "Deadline cannot be earlier than order date."})
        return attrs


class ListingRequestSerializer(serializers.ModelSerializer):
    requester_factory_name = serializers.CharField(source="requester_factory.name", read_only=True)
    listing_item = serializers.CharField(source="listing.item_name", read_only=True)
    seller_factory_name = serializers.CharField(source="listing.factory.name", read_only=True)

    class Meta:
        model = ListingRequest
        fields = [
            "id",
            "listing",
            "listing_item",
            "seller_factory_name",
            "requester_factory",
            "requester_factory_name",
            "qty",
            "message",
            "status",
            "created_at",
        ]
        read_only_fields = ["listing", "requester_factory", "created_at"]


class ListingSerializer(serializers.ModelSerializer):
    factory_name = serializers.CharField(source="factory.name", read_only=True)
    factory_region = serializers.CharField(source="factory.region", read_only=True)
    requests = ListingRequestSerializer(many=True, read_only=True)

    class Meta:
        model = Listing
        fields = [
            "id",
            "factory",
            "factory_name",
            "factory_region",
            "kind",
            "item_name",
            "color",
            "grade",
            "qty",
            "unit",
            "price",
            "currency",
            "location",
            "distance_km",
            "latitude",
            "longitude",
            "photos",
            "description",
            "status",
            "created_at",
            "requests",
        ]
        extra_kwargs = {"factory": {"required": False}}


class CrmDealSerializer(serializers.ModelSerializer):
    client_name = serializers.CharField(source="client.name", read_only=True)
    product_name = serializers.CharField(source="product.name", read_only=True)
    product_name_uz = serializers.CharField(source="product.name_uz", read_only=True)
    converted_order_number = serializers.CharField(
        source="converted_order.order_number", read_only=True
    )

    class Meta:
        model = CrmDeal
        fields = [
            "id",
            "factory",
            "client",
            "client_name",
            "product",
            "product_name",
            "product_name_uz",
            "converted_order",
            "converted_order_number",
            "title",
            "buyer_company",
            "buyer_country",
            "contact_person",
            "contact_email",
            "stage",
            "priority",
            "estimated_qty",
            "estimated_value_usd",
            "probability_pct",
            "expected_close_date",
            "next_action",
            "notes_html",
            "tags",
            "created_at",
            "updated_at",
        ]
        extra_kwargs = {"factory": {"required": False}}


class AppointmentSerializer(serializers.ModelSerializer):
    client_name = serializers.CharField(source="client.name", read_only=True)
    deal_title = serializers.CharField(source="deal.title", read_only=True)
    order_number = serializers.CharField(source="order.order_number", read_only=True)

    class Meta:
        model = Appointment
        fields = [
            "id",
            "factory",
            "client",
            "client_name",
            "deal",
            "deal_title",
            "order",
            "order_number",
            "title",
            "kind",
            "start_time",
            "end_time",
            "location",
            "attendees",
            "notes_html",
            "status",
            "created_at",
        ]
        extra_kwargs = {"factory": {"required": False}}
