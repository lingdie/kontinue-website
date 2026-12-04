A sandbox can serve several commands over its lifetime. Choose its starting state, decide how long an idle instance may run, and pass each setting at the level where it takes effect.

## Choose the starting state {#source}

Use `baseImage` to start from an image with the interpreter and tools your program needs. The worker must be able to pull or load that image. Use `templateId` when an application should start with data already loaded into memory. Choose a template in the `Ready` phase from the same tenant. See [how to build and verify a memory template](../templates/#experiment).

## Set the idle and command timeouts {#timeouts}

Pass the idle interval to `Sandbox.create` and the command deadline to `sandbox.commands.run`. The same SDK option name has a different effect in each call.

| Interface | Suspend after five idle minutes | Limit one command to fifteen seconds |
| --- | --- | --- |
| Python | `timeout=300` | `timeout=15` |
| TypeScript | `timeoutMs: 300000` | `timeoutMs: 15000` |
| HTTP | `idleTimeoutSeconds: 300` | `timeoutMs: 15000` |

The control plane checks the idle interval periodically. It skips sandboxes with a gateway request in flight. A detached background process may still be running when its sandbox becomes eligible for suspension. For a batch job, keep the idle interval long enough to cover the time between status checks.

In Python, `sandbox.set_timeout(600)` changes the idle interval of an existing instance to ten minutes. `Client(timeout=...)` configures how long the Python HTTP client waits on network operations. If the client times out while waiting for a result, inspect the sandbox or process before submitting the work again.

## Pass environment variables and metadata {#environment}

Use `envs` at creation for variables that new commands in this instance need. For a single command, pass `envs` to `commands.run`. Use `metadata` for labels that the calling application needs on the sandbox record.

{{optionsExample}}

The command prints `daily`. The last line reads `sales` from the sandbox record. Store tenant credentials with the calling application. Labels on the record should be suitable for anyone allowed to inspect it.
