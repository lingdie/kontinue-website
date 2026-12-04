A sandbox keeps its ID across suspend and resume. Fork it when you need independent copies of a running program at the same point in its work.

## Create and retry {#create}

A base image starts a fresh workload. A memory template starts at the point its warmup finished. Both return a `sandboxId` and an `accessToken` for gateway calls.

When calling HTTP directly, generate an `Idempotency-Key` per create operation. If the connection drops, retry with the same key and body to recover the original sandbox. [See the create request](../api/#create)

## Pause and resume {#pause}

Suspend drains traffic before capturing the processes. On resume, a compatible worker restores them and the gateway switches to the new execution. The sandbox ID stays the same.

```python
from kontinue import Sandbox

with Sandbox.create(base_image="ghcr.io/lingdie/kontinue/python-agent:dev") as sandbox:
    sandbox.files.write("/tmp/step.txt", "after download")
    sandbox.pause()
    sandbox.resume()
    print(sandbox.files.read("/tmp/step.txt"))
```

Call `resume()` to choose when your application waits for the restore. An authenticated gateway request to a suspended sandbox also triggers a resume. That request includes the restore time.

Set `SANDBOX_ID` to the ID you saved. This request uses your tenant credential and returns the current state without waking the instance.

{{sandboxState}}

If the state is `SUSPENDED` and you need to use the sandbox now, resume it explicitly.

{{resumeSession}}

In a new Python client, `Sandbox.connect(sandbox_id)` returns a handle with the instance access token. It also resumes the instance if it was suspended.

## Fork a running sandbox {#fork}

Send `{"count":2}` to `POST /v1/sandboxes/{id}/fork` to capture the live parent once and start two children from that point. Keep each child's ID and use its own access token.

Each child has its own process memory. Writes to a shared writable volume remain visible to other sandboxes mounting it. Delete each child and the parent when the experiment ends.
