"""One saved upload per account and request ID. One set of lines per upload."""

from django.conf import settings
from django.db import models


class Upload(models.Model):
    owner = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.PROTECT)
    request_id = models.CharField(max_length=64)
    payload = models.BinaryField()
    digest = models.CharField(max_length=64)
    revision = models.CharField(max_length=80)
    state = models.CharField(max_length=12, default="pending", db_index=True)
    rows = models.PositiveIntegerField(default=0)
    summary = models.JSONField(null=True)

    class Meta:
        constraints = [
            models.UniqueConstraint(fields=["owner", "request_id"], name="one_csv_per_owner_id"),
        ]


class InvoiceLine(models.Model):
    upload = models.ForeignKey(Upload, on_delete=models.CASCADE)
    reference = models.CharField(max_length=32)
    invoice = models.CharField(max_length=32)
    cents = models.PositiveIntegerField()
    target = models.PositiveIntegerField()

    class Meta:
        constraints = [
            models.UniqueConstraint(fields=["upload", "invoice"], name="one_invoice_per_csv"),
        ]
