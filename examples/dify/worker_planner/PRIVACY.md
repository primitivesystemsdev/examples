# Worker Planner privacy

The tool processes a deadline, a worker limit and either the built-in example or a list of arrival times and durations. Use synthetic or non-sensitive relative timings. Leave out job IDs, payloads, personal information and secrets.

The calculation runs in the Dify plugin process. It needs no account or key. The plugin collects no personal data, keeps no logs or stored traces, makes no network requests and sends no data to third parties. It returns a decision, timing summaries and an explanation to Dify.

Dify may retain workflow inputs and outputs. Other nodes, including model nodes, may send them elsewhere. Review your deployment’s retention settings and workflow connections before using real timings. For Dify Cloud, see the [Dify privacy policy](https://dify.ai/legal/privacy-policy).
