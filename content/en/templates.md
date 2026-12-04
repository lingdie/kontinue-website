If every launch loads a model or builds an index, capture the process after that work finishes. New sandboxes can then begin with the initialized data already in memory.

## Pick a capture point {#warmup}

Send a `baseImage`, `name` and `warmupScript` to `POST /v1/templates`. The builder runs the script and takes a snapshot after it exits successfully. If the script starts a background service, have it wait until the service answers a request.

The Python example builds a 2,048-entry index before listening on port 8000. Its warmup script calls `/state` to check the index. Keep tenant credentials out of the warmup script and the captured process. If new commands need instance-specific variables, supply `envVars` at sandbox creation.

## Run the two-clone experiment {#experiment}

Run from the repository root with the API and gateway configured for [your deployment](../first-sandbox/#connect) or [local Kind](../quickstart/#connect). The example builds one template and creates two sandboxes, A and B. The example uses the local port-proxy domain `sandbox.local` in its Host header. For another deployment, replace that suffix in the example with the gateway’s configured sandbox domain. The script releases both sandboxes and the template on exit.

{{templateDemo}}

| Observation | Expected result |
| --- | --- |
| Read the marker in A and B | Both match. The service generated that random value before capture. |
| Send POST /inc to A only | A reports 1. B still reports 0. |
| Look up term-42 in each sandbox | Both return 42 from the in-memory index. |

## Reuse a template in an application {#clone}

Keep the `templateId` when the build returns `phase: Ready`. Pass that ID to `Sandbox.create(template_id)` for later instances. Workers restoring the template need to be compatible with the builder. [Read about restore paths](../architecture/#restore)
