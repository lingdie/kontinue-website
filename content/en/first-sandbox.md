Use your team’s Kontinue service to run a shell command in a sandbox. You will create one instance, check its output and release it. All three steps run from your terminal.

## Connect to your team’s service {#connect}

Ask the operator for the lifecycle API URL, gateway URL and tenant token. They may also give you a ready template ID. Start Bash with `bash`, check that `curl`, `jq` and `uuidgen` are available, and substitute your actual endpoints. Set `CURL_CA_BUNDLE` if the deployment uses an internal CA.

```bash
export KONTINUE_API_URL=https://api.example.com
export KONTINUE_GATEWAY_URL=https://gateway.example.com
read -rsp 'Tenant token: ' KONTINUE_TENANT_TOKEN; echo
export KONTINUE_TENANT_TOKEN
```

List the ready templates available to your tenant. Each line gives an ID and a name. Empty output means there are no ready templates for this tenant.

{{listTemplates}}

## Create a sandbox {#create}

Enter one of the returned template IDs. Press Enter to use the Kontinue Python image instead. In a private installation, confirm that the operator has made the image available on the workers, or use the template they supplied.

{{prepareCreate}}

Submit the request. If the connection drops before the response arrives, rerun only the block below to recover the instance using the same idempotency key.

{{userCreate}}

`SANDBOX_ID` identifies the instance. `ACCESS_TOKEN` authorizes calls to its gateway.

## Run a command and release the instance {#run}

{{gateway}}

Expect `"stdout":"hello\n"` and `"exitCode":0` in the response. To preserve the process state, see [pause and resume](../lifecycle/#pause). To release the instance, delete it from the same shell.

{{release}}

A successful deletion returns HTTP 204 with an empty body. The sandbox no longer accepts commands.

## If a call fails {#help}

- A 401 when listing templates indicates that the lifecycle API did not accept the tenant credential. Check the API URL and the configured token.
- If a command returns HTTP 401, verify that the gateway received the accessToken and sandboxId from the same create response.
- For a 503, send the operator the X-Trace-ID, request time and sandbox ID. Keep the tokens in your shell.

For the error code and trace to send to the operator, see [Troubleshoot requests](../troubleshooting/#capture). Once this example works, try [processing a CSV with the Python SDK](../file-job/).
