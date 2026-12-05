from django.db import models


class Factory(models.Model):
    name = models.CharField(max_length=150)
    region = models.CharField(max_length=100, default="Namangan")
    machines = models.JSONField(default=list, blank=True)
    fabrics_handled = models.JSONField(default=list, blank=True)
    monthly_capacity = models.PositiveIntegerField(default=25000)
    certifications = models.JSONField(default=list, blank=True)
    hourly_labor_rate = models.DecimalField(max_digits=8, decimal_places=2, default=3.20)
    daily_crew_hours = models.DecimalField(max_digits=8, decimal_places=2, default=24.0)
    profile_notes = models.TextField(blank=True)
    is_primary = models.BooleanField(default=False)

    class Meta:
        verbose_name_plural = "Factories"

    def __str__(self):
        return f"{self.name} ({self.region})"


class Client(models.Model):
    factory = models.ForeignKey(Factory, on_delete=models.CASCADE, related_name="clients")
    name = models.CharField(max_length=150)
    country = models.CharField(max_length=100)
    contact = models.CharField(max_length=150)
    payment_terms_days = models.PositiveIntegerField(default=30)

    def __str__(self):
        return f"{self.name} ({self.country})"


class Product(models.Model):
    CATEGORY_CHOICES = [
        ("knitwear", "Knitwear"),
        ("hosiery", "Hosiery"),
        ("workwear", "Workwear"),
        ("home_textile", "Home Textile"),
        ("yarn", "Yarn"),
        ("fabric", "Fabric"),
    ]
    name = models.CharField(max_length=150)
    name_uz = models.CharField(max_length=150, blank=True)
    category = models.CharField(max_length=30, choices=CATEGORY_CHOICES, default="knitwear")
    unit = models.CharField(max_length=30, default="pcs")
    default_material_type = models.CharField(max_length=120, blank=True)
    material_per_unit = models.DecimalField(max_digits=8, decimal_places=3, default=0.240)
    estimated_material_unit_cost = models.DecimalField(max_digits=8, decimal_places=2, default=3.90)

    def __str__(self):
        return f"{self.name} [{self.category}]"


class Order(models.Model):
    STATUS_CHOICES = [
        ("new", "New"),
        ("in_production", "In Production"),
        ("shipped", "Shipped"),
        ("delivered", "Delivered"),
        ("cancelled", "Cancelled"),
    ]
    factory = models.ForeignKey(Factory, on_delete=models.CASCADE, related_name="orders")
    order_number = models.CharField(max_length=40, blank=True)
    client = models.ForeignKey(Client, on_delete=models.CASCADE, related_name="orders")
    product = models.ForeignKey(Product, on_delete=models.PROTECT, related_name="orders")
    qty = models.PositiveIntegerField()
    unit_price = models.DecimalField(max_digits=10, decimal_places=2)
    currency = models.CharField(max_length=10, default="USD")
    order_date = models.DateField()
    deadline = models.DateField()
    status = models.CharField(max_length=20, choices=STATUS_CHOICES, default="new")
    required_material_type = models.CharField(max_length=120, blank=True)
    required_material_color = models.CharField(max_length=60, blank=True)
    required_material_qty = models.DecimalField(max_digits=12, decimal_places=2, default=0)
    notes = models.TextField(blank=True)

    class Meta:
        ordering = ["deadline", "-id"]

    def save(self, *args, **kwargs):
        if not self.required_material_type and self.product_id:
            self.required_material_type = self.product.default_material_type
        if not self.required_material_qty and self.product_id and self.qty:
            self.required_material_qty = round(float(self.qty) * float(self.product.material_per_unit), 2)
        super().save(*args, **kwargs)
        if not self.order_number:
            self.order_number = f"ORD-2026-{100 + self.id}"
            super().save(update_fields=["order_number"])

    def __str__(self):
        return f"{self.order_number} - {self.client.name} ({self.qty} {self.product.unit})"


class StageTemplate(models.Model):
    product_category = models.CharField(max_length=30, choices=Product.CATEGORY_CHOICES)
    name = models.CharField(max_length=100)
    name_uz = models.CharField(max_length=100, blank=True)
    sequence = models.PositiveIntegerField()
    standard_hours_per_100_units = models.DecimalField(max_digits=8, decimal_places=2)
    required_skill = models.CharField(max_length=60)

    class Meta:
        ordering = ["product_category", "sequence"]

    def __str__(self):
        return f"{self.product_category} #{self.sequence}: {self.name}"


class OrderStage(models.Model):
    STATUS_CHOICES = [
        ("pending", "Pending"),
        ("active", "Active"),
        ("done", "Done"),
        ("blocked", "Blocked"),
    ]
    order = models.ForeignKey(Order, on_delete=models.CASCADE, related_name="stages")
    name = models.CharField(max_length=100)
    name_uz = models.CharField(max_length=100, blank=True)
    sequence = models.PositiveIntegerField()
    required_skill = models.CharField(max_length=60)
    standard_hours_per_100_units = models.DecimalField(max_digits=8, decimal_places=2, default=2.0)
    planned_start = models.DateTimeField()
    planned_end = models.DateTimeField()
    actual_start = models.DateTimeField(null=True, blank=True)
    actual_end = models.DateTimeField(null=True, blank=True)
    progress_pct = models.PositiveIntegerField(default=0)
    status = models.CharField(max_length=20, choices=STATUS_CHOICES, default="pending")
    blocked_reason = models.TextField(blank=True)

    class Meta:
        ordering = ["sequence"]

    def __str__(self):
        return f"{self.order.order_number} - {self.sequence}. {self.name} ({self.status})"


class Worker(models.Model):
    SHIFT_CHOICES = [
        ("day", "Day Shift (08:00-17:00)"),
        ("evening", "Evening Shift (16:00-00:00)"),
        ("flexible", "Flexible"),
    ]
    factory = models.ForeignKey(Factory, on_delete=models.CASCADE, related_name="workers")
    name = models.CharField(max_length=120)
    skill = models.CharField(max_length=60)
    shift = models.CharField(max_length=20, choices=SHIFT_CHOICES, default="day")
    available_hours_per_week = models.DecimalField(max_digits=6, decimal_places=1, default=48.0)

    def __str__(self):
        return f"{self.name} ({self.skill})"


class Material(models.Model):
    factory = models.ForeignKey(Factory, on_delete=models.CASCADE, related_name="materials")
    type = models.CharField(max_length=120)
    color = models.CharField(max_length=60)
    grade = models.CharField(max_length=60, default="Grade A")
    qty = models.DecimalField(max_digits=12, decimal_places=2)
    unit = models.CharField(max_length=20, default="kg")
    cost_per_unit = models.DecimalField(max_digits=10, decimal_places=2)
    location = models.CharField(max_length=120, default="Main Warehouse")

    def __str__(self):
        return f"{self.type} - {self.color} ({self.qty} {self.unit})"


class Payment(models.Model):
    order = models.ForeignKey(Order, on_delete=models.CASCADE, related_name="payments")
    amount = models.DecimalField(max_digits=12, decimal_places=2)
    label = models.CharField(max_length=80, default="Invoice")
    due_date = models.DateField()
    paid_date = models.DateField(null=True, blank=True)

    class Meta:
        ordering = ["due_date"]

    def __str__(self):
        return f"{self.order.order_number} - {self.amount} USD (due {self.due_date})"


class Listing(models.Model):
    KIND_CHOICES = [
        ("material", "Material"),
        ("remnant", "Remnant / End-of-Roll"),
        ("capacity", "Spare Machine Capacity"),
    ]
    STATUS_CHOICES = [
        ("open", "Open"),
        ("reserved", "Reserved"),
        ("closed", "Closed"),
    ]
    factory = models.ForeignKey(Factory, on_delete=models.CASCADE, related_name="listings")
    kind = models.CharField(max_length=20, choices=KIND_CHOICES)
    item_name = models.CharField(max_length=150)
    color = models.CharField(max_length=60, blank=True)
    grade = models.CharField(max_length=60, blank=True)
    qty = models.DecimalField(max_digits=12, decimal_places=2)
    unit = models.CharField(max_length=30, default="kg")
    price = models.DecimalField(max_digits=10, decimal_places=2)
    currency = models.CharField(max_length=10, default="USD")
    location = models.CharField(max_length=120)
    distance_km = models.PositiveIntegerField(default=15)
    photos = models.JSONField(default=list, blank=True)
    description = models.TextField(blank=True)
    status = models.CharField(max_length=20, choices=STATUS_CHOICES, default="open")
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ["-created_at"]

    def __str__(self):
        return f"[{self.kind}] {self.item_name} ({self.qty} {self.unit}) - {self.factory.name}"


class ListingRequest(models.Model):
    STATUS_CHOICES = [
        ("pending", "Pending"),
        ("accepted", "Accepted"),
        ("declined", "Declined"),
    ]
    listing = models.ForeignKey(Listing, on_delete=models.CASCADE, related_name="requests")
    requester_factory = models.ForeignKey(
        Factory, on_delete=models.CASCADE, related_name="sent_listing_requests"
    )
    qty = models.DecimalField(max_digits=12, decimal_places=2)
    message = models.TextField(blank=True)
    status = models.CharField(max_length=20, choices=STATUS_CHOICES, default="pending")
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ["-created_at"]


class AIInsight(models.Model):
    TYPE_CHOICES = [
        ("delay_risk", "Delay Risk"),
        ("skill_gap", "Skill Gap"),
        ("cash", "Cash Summary"),
        ("digest", "Daily Digest"),
        ("advisor", "Market Advisor"),
        ("match", "Exchange Match"),
    ]
    factory = models.ForeignKey(Factory, on_delete=models.CASCADE, related_name="insights")
    order = models.ForeignKey(
        Order, on_delete=models.CASCADE, null=True, blank=True, related_name="insights"
    )
    type = models.CharField(max_length=20, choices=TYPE_CHOICES)
    language = models.CharField(max_length=5, default="en")
    input_hash = models.CharField(max_length=64, db_index=True)
    payload = models.JSONField()
    source = models.CharField(max_length=30, default="deterministic_fallback")
    created_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ["-created_at"]
