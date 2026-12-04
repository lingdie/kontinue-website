The Python and TypeScript SDKs use the same two endpoints. The client uses your tenant token to create a sandbox, then sends the instance’s access token to the gateway when you run a command or read a file.

## Python {#python}

Start with the API URL, gateway URL and tenant token for [your team’s service](../first-sandbox/#connect) or the [local Kind cluster](../quickstart/#connect). Use a checkout that matches the deployment. From the repository root, add the bundled SDK to the current shell’s Python path and check the import. Expect `Sandbox`.

{{sdkPath}}

Save this as `hello.py` and run `python3 hello.py`. The `with` block deletes the instance when it exits, including when a command raises an exception.

{{python}}

For an asynchronous application, import `AsyncSandbox` and use `async with await AsyncSandbox.create(...)`. For a complete example with input and output files, see [Process a CSV in a sandbox](../file-job/).

## TypeScript {#typescript}

Set the same three connection variables. Save the example as `hello.mts` at the repository root so the relative import resolves. Run `node hello.mts` with Node.js 22.18 or later. The `finally` block releases the instance even if the command fails.

{{typescript}}

## Connection settings {#configuration}

| Environment variable | Value |
| --- | --- |
| `KONTINUE_API_URL` | Base URL of the lifecycle API. The SDK appends paths such as `/v1/sandboxes`. |
| `KONTINUE_GATEWAY_URL` | Base URL of the gateway for commands, files and interactive terminals. |
| `KONTINUE_TENANT_TOKEN` | Tenant credential issued by the operator. |

The local development cluster exposes the API on port 18081 and the gateway on 18080. For timeout units and instance configuration, see [Sandbox settings & timeouts](../sandbox-options/#timeouts). The Go client is in `pkg/sdk`.
