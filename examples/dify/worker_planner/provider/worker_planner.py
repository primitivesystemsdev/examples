from dify_plugin import ToolProvider


class WorkerPlannerProvider(ToolProvider):
    def _validate_credentials(self, credentials):
        # The calculation uses only the supplied timings.
        return None
