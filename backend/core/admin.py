from django.contrib import admin
from .models import (
    Factory,
    Client,
    Product,
    Order,
    StageTemplate,
    OrderStage,
    Worker,
    Material,
    Payment,
    Listing,
    ListingRequest,
    AIInsight,
)

admin.site.register(Factory)
admin.site.register(Client)
admin.site.register(Product)
admin.site.register(Order)
admin.site.register(StageTemplate)
admin.site.register(OrderStage)
admin.site.register(Worker)
admin.site.register(Material)
admin.site.register(Payment)
admin.site.register(Listing)
admin.site.register(ListingRequest)
admin.site.register(AIInsight)
