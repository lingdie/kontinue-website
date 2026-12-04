Start with the operation that failed. Creating or resuming a sandbox goes through the lifecycle API. Reading a file or running a command goes through the gateway. A process can also fail after both services have accepted the request.

## Identify the failure {#identify}

| Observation | What to check |
| --- | --- |
| HTTP 401 from the lifecycle API | Check the API URL and the tenant token in the Bearer header. |
| HTTP 401 from the gateway | Use the sandbox ID and access token from the same create or connect response. The gateway may return a plain-text error. |
| HTTP 404 with lifecycle code `not_found` | Check the resource ID and tenant. A resource owned by another tenant also returns 404. |
| HTTP 409 with `transition_in_progress` | Read the sandbox state. Let the current lifecycle operation finish before deciding whether another operation is needed. |
| HTTP 503 with `capacity_unavailable` or `worker_unavailable` | Ask the operator to check Carrier capacity for the requested tier or the worker handling the activation, respectively. |
| Gateway returns a command result with a nonzero exit code | The program ran. Inspect its stderr, arguments and working directory. See [command output](../commands/#output). |

## Keep the failed request’s trace ID {#capture}

With curl, add `-D "$headers"` to the request you want to diagnose. The example below reads the state of an existing sandbox and prints the HTTP status line and trace ID. Run it in the shell where you [created the sandbox](../first-sandbox/#create), while `SANDBOX_ID` still identifies a live instance.

{{traceHeaders}}

A later state check has its own trace ID. If a create or command request fails, report the ID from **that response**, the time including the time zone, the method and path, the HTTP status and any lifecycle error code. Include the sandbox ID if one was returned. Omit authorization headers and access tokens. A connection or TLS failure may occur before the service can return an ID.

## Read the trace as an operator {#operator}

Use a shell with access to the component debug endpoints. Set `TRACE_ENDPOINTS` to their comma-separated base URLs, `TRACE_ID` to the reported ID, and provide the deployment’s trace credential through `KONTINUE_TRACE_TOKEN`. Run from the repository root.

{{operatorTrace}}

Each component keeps recent spans in memory. Include the replica that handled the request and collect its spans before a restart or heavy traffic displaces them. For a create failure, follow worker selection, activation and route publication in the [architecture walkthrough](../architecture/#request). For a command whose response was lost, check the process list and any output file before running a second copy.
