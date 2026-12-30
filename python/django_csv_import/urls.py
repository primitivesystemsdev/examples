"""Include these URLs under imports/ in the development project."""

from django.urls import path

from .views import confirm, import_page, upload

urlpatterns = [
    path("", import_page, name="invoice-import-page"),
    path("preview/", import_page, {"template": "django_csv_import/preview.html"},
         name="invoice-preview-page"),
    path("<slug:request_id>/preview", upload, {"preview": True}, name="invoice-preview"),
    path("<slug:request_id>/confirm", confirm, name="invoice-confirm"),
    path("<slug:request_id>", upload, name="invoice-csv"),
]
