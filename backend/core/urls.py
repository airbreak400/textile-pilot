from django.urls import include, path
from rest_framework.routers import DefaultRouter

from .views import (
    AppointmentViewSet,
    ClientViewSet,
    CrmDealViewSet,
    FactoryViewSet,
    ListingViewSet,
    MaterialViewSet,
    OrderViewSet,
    PaymentViewSet,
    ProductViewSet,
    WorkerViewSet,
    advisor_recommend,
    insights_cash,
    insights_delay_risk,
    insights_digest,
    insights_skill_gaps,
    reset_demo_data,
    update_order_stage,
)

router = DefaultRouter()
router.register(r"factories", FactoryViewSet, basename="factory")
router.register(r"orders", OrderViewSet, basename="order")
router.register(r"clients", ClientViewSet, basename="client")
router.register(r"crm-deals", CrmDealViewSet, basename="crm-deal")
router.register(r"appointments", AppointmentViewSet, basename="appointment")
router.register(r"products", ProductViewSet, basename="product")
router.register(r"workers", WorkerViewSet, basename="worker")
router.register(r"materials", MaterialViewSet, basename="material")
router.register(r"payments", PaymentViewSet, basename="payment")
router.register(r"listings", ListingViewSet, basename="listing")

urlpatterns = [
    path("order-stages/<int:pk>/", update_order_stage, name="order-stage-update"),
    path("insights/delay-risk/", insights_delay_risk, name="insights-delay-risk"),
    path("insights/skill-gaps/", insights_skill_gaps, name="insights-skill-gaps"),
    path("insights/cash/", insights_cash, name="insights-cash"),
    path("insights/digest/", insights_digest, name="insights-digest"),
    path("advisor/recommend/", advisor_recommend, name="advisor-recommend"),
    path("demo/reset/", reset_demo_data, name="demo-reset"),
    path("", include(router.urls)),
]
