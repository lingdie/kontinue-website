Direct HTTP calls use two credentials. The tenant token manages resources. A sandbox access token authorizes commands and file operations on a specific instance.

## Create a sandbox {#create}

Configure the [endpoints and tenant token](../first-sandbox/#connect). Run `export CREATE_KEY="$(uuidgen)"` for each new instance you intend to create. Keep its value for retries of the same creation.

{{create}}

Read `sandboxId` and `accessToken` from the JSON response. Assign their values to `SANDBOX_ID` and `ACCESS_TOKEN` in the current shell for the next two calls.

## Execute through the gateway {#gateway}

{{gateway}}

Check `stdout` and `exitCode` in the JSON response. Expect hello and exit code 0. Release the instance through the lifecycle API when you finish.

{{release}}

## Common endpoints {#routes}

| Method and path | Purpose |
| --- | --- |
| GET /v1/sandboxes | Page through sandboxes belonging to this tenant. |
| GET /v1/sandboxes/{id} | Read instance state without resuming it. |
| POST /v1/sandboxes/{id}/connect | Get the instance access token and resume the sandbox if suspended. |
| POST /v1/sandboxes/{id}/suspend | Suspend an instance and save its state. |
| POST /v1/sandboxes/{id}/resume | Restore a suspended instance. |
| POST /v1/sandboxes/{id}/fork | Create children from a running parent. |
| POST /v1/templates | Run a warmup and capture a template in a builder sandbox. |
| POST /v1/volumes | Create a mountable shared volume. |

## List all sandboxes for a tenant {#list}

`GET /v1/sandboxes` returns a `sandboxes` array and a `nextCursor`. Keep the same filters on every page and pass the returned cursor to the next request. Stop when the cursor is empty. The Python SDK exposes the full page through `Client.list_sandboxes()`.

{{pageSandboxes}}

## Diagnose a failed request {#errors}

Lifecycle errors include an HTTP status and a JSON body with `code` and `error`. For example, `transition_in_progress` identifies a lifecycle operation already under way. Preserve `X-Trace-ID` from the same response. See [Troubleshoot requests](../troubleshooting/) for gateway failures and the operator trace command.
