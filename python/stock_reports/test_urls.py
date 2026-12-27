from django.contrib import admin
from django.urls import path

from .local_panel import forecast

urlpatterns = [
    path("admin/", admin.site.urls),
    path("counts/<int:report_id>/", forecast, name="local-forecast"),
]
