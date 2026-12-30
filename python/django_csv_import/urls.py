"""Include these URLs under imports/ in the development project."""

from django.urls import path

from .views import upload

urlpatterns = [path("<slug:request_id>", upload, name="invoice-csv")]
