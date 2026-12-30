"""Disposable local project for the signed-in invoice example."""


def demo_context(request):
    return {"invoice_local_demo": True}
