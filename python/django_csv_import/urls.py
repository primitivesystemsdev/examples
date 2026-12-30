"""Include these URLs under imports/ in the development project."""

from django.urls import path

from .views import import_page, upload

urlpatterns = [
    path("", import_page, name="invoice-import-page"),
    path("<slug:request_id>", upload, name="invoice-csv"),
]
