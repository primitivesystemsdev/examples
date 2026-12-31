from dify_plugin import Tool

from planner import evaluate


class CompareWorkerCountsTool(Tool):
    def _invoke(self, tool_parameters):
        decision, result, text = evaluate(tool_parameters.get("trace"))
        yield self.create_variable_message("decision", decision)
        yield self.create_json_message(result)
        yield self.create_text_message(text)
