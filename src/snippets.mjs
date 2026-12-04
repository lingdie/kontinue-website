export const snippets = {
  pageSandboxes: ['python', `from kontinue import Client

client = Client()
cursor = ""
while True:
    page = client.list_sandboxes(limit=50, cursor=cursor)
    for instance in page["sandboxes"]:
        print(instance["sandboxId"], instance["state"])
    cursor = page["nextCursor"]
    if not cursor:
        break`],
  csvWorker: ['python', `import csv
import json
from pathlib import Path

with Path("orders.csv").open(encoding="utf-8", newline="") as orders:
    units = sum(int(row["units"]) for row in csv.DictReader(orders))

Path("summary.json").write_text(json.dumps({"units": units}), encoding="utf-8")`],
  csvClient: ['python', `from pathlib import Path

from kontinue import Sandbox

script = Path(__file__).with_name("summarize.py").read_bytes()
orders = "item,units\\npen,4\\nbook,2\\n"

with Sandbox.create(
    base_image="ghcr.io/lingdie/kontinue/python-agent:dev", timeout=300
) as sandbox:
    workdir = sandbox.commands.run("mktemp -d /tmp/orders.XXXXXXXX").stdout.strip()
    sandbox.files.write(f"{workdir}/orders.csv", orders)
    sandbox.files.write(f"{workdir}/summarize.py", script)
    sandbox.commands.run("python3 summarize.py", cwd=workdir, timeout=15)
    summary = sandbox.files.read(f"{workdir}/summary.json")

print(summary)`],
  optionsExample: ['python', `from kontinue import Sandbox

with Sandbox.create(
    base_image="ghcr.io/lingdie/kontinue/python-agent:dev",
    envs={"REPORT_PERIOD": "daily"},
    metadata={"department": "sales"},
) as sandbox:
    result = sandbox.commands.run('echo "$REPORT_PERIOD"')
    print(result.stdout.strip())
    print(sandbox.metadata["department"])`],
  traceHeaders: ['bash', `headers=$(mktemp)
curl -sS -D "$headers" -o /dev/null \\
  -H "Authorization: Bearer $KONTINUE_TENANT_TOKEN" \\
  "$KONTINUE_API_URL/v1/sandboxes/$SANDBOX_ID"
awk '/^HTTP\\// || tolower($1) == "x-trace-id:"' "$headers"
rm -f "$headers"`],
  operatorTrace: ['bash', `go run ./cmd/ktctl trace --endpoints "$TRACE_ENDPOINTS" --trace-id "$TRACE_ID"`],
  sdkPath: ['bash', `export PYTHONPATH="$PWD/sdk/python\${PYTHONPATH:+:$PYTHONPATH}"
python3 -c 'from kontinue import Sandbox; print(Sandbox.__name__)'`],
  exitStatus: ['python', `from kontinue import CommandExitError

try:
    sandbox.commands.run("cat /tmp/missing-report.csv")
except CommandExitError as error:
    print(error.result.exit_code)
    print(error.result.stderr.strip())`],
  python: ['python', `from kontinue import Sandbox

with Sandbox.create(base_image="ghcr.io/lingdie/kontinue/python-agent:dev") as sandbox:
    result = sandbox.commands.run("echo 'Hello, Kontinue!'")
    print(result.stdout.strip())`],
  typescript: ['typescript', `import { Sandbox } from "./sdk/typescript/index.ts"

const sandbox = await Sandbox.create({ baseImage: "ghcr.io/lingdie/kontinue/python-agent:dev" })
try {
  const result = await sandbox.commands.run("echo 'Hello, Kontinue!'")
  console.log(result.stdout.trim())
} finally {
  await sandbox.kill()
}`],
  connection: ['bash', `export KONTINUE_API_URL=http://127.0.0.1:18081
export KONTINUE_GATEWAY_URL=http://127.0.0.1:18080
export PYTHONPATH="$PWD/sdk/python\${PYTHONPATH:+:$PYTHONPATH}"`],
  tenant: ['bash', `export KONTINUE_TENANT_TOKEN="$(
  kubectl --context kind-kontinue-dev -n kontinue-system \\
    get secret kontinue-api-credentials -o json |
  python3 -c '
import base64, json, sys
data = json.load(sys.stdin)["data"]["tenants.json"]
token = json.loads(base64.b64decode(data))["local"]
print(token[0] if isinstance(token, list) else token)'
)"`],
  templateDemo: ['bash', 'python3 examples/demo_memory_template.py'],
  create: ['bash', `curl -sS --fail-with-body "$KONTINUE_API_URL/v1/sandboxes" \\
  -H "Authorization: Bearer $KONTINUE_TENANT_TOKEN" \\
  -H "Content-Type: application/json" \\
  -H "Idempotency-Key: $CREATE_KEY" \\
  -d '{"baseImage":"ghcr.io/lingdie/kontinue/python-agent:dev","idleTimeoutSeconds":300}'`],
  sandboxState: ['bash', `curl -fsS "$KONTINUE_API_URL/v1/sandboxes/$SANDBOX_ID" \\
  -H "Authorization: Bearer $KONTINUE_TENANT_TOKEN" | jq -r '.state'`],
  resumeSession: ['bash', `curl -fsS -X POST "$KONTINUE_API_URL/v1/sandboxes/$SANDBOX_ID/resume" \\
  -H "Authorization: Bearer $KONTINUE_TENANT_TOKEN" | jq -r '.state'`],
  listTemplates: ['bash', `curl -fsS "$KONTINUE_API_URL/v1/templates" \\
  -H "Authorization: Bearer $KONTINUE_TENANT_TOKEN" |
  jq -r '.[] | select(.phase == "Ready") | [.templateId, .name] | @tsv'`],
  prepareCreate: ['bash', `read -rp 'Template ID (optional): ' template
if [[ -n "$template" ]]; then
  body=$(jq -nc --arg id "$template" '{templateId:$id,idleTimeoutSeconds:300}')
else
  body='{"baseImage":"ghcr.io/lingdie/kontinue/python-agent:dev","idleTimeoutSeconds":300}'
fi
CREATE_KEY=$(uuidgen)`],
  userCreate: ['bash', `reply=$(curl -sS --fail-with-body "$KONTINUE_API_URL/v1/sandboxes" \\
  -H "Authorization: Bearer $KONTINUE_TENANT_TOKEN" \\
  -H "Content-Type: application/json" -H "Idempotency-Key: $CREATE_KEY" -d "$body") &&
SANDBOX_ID=$(jq -er '.sandboxId' <<< "$reply") &&
ACCESS_TOKEN=$(jq -er '.accessToken' <<< "$reply") &&
printf '%s\\n' "$SANDBOX_ID"`],
  gateway: ['bash', `curl -sS --fail-with-body "$KONTINUE_GATEWAY_URL/v1/process/exec" \\
  -H "X-Kontinue-Sandbox-ID: $SANDBOX_ID" \\
  -H "X-Kontinue-Token: $ACCESS_TOKEN" \\
  -H "Content-Type: application/json" \\
  -d '{"command":["/bin/sh","-c","echo hello"]}'`],
  release: ['bash', `curl -sS --fail-with-body -X DELETE "$KONTINUE_API_URL/v1/sandboxes/$SANDBOX_ID" \\
  -H "Authorization: Bearer $KONTINUE_TENANT_TOKEN"`],
  chartValues: ['yaml', `images:
  apiserver: ghcr.io/lingdie/kontinue/kontinue-apiserver@sha256:<digest>
  gateway: ghcr.io/lingdie/kontinue/kontinue-gateway@sha256:<digest>
  worker: ghcr.io/lingdie/kontinue/kontinued@sha256:<digest>
  carrier: ghcr.io/lingdie/kontinue/carrier@sha256:<digest>
worker:
  volumeStoreID: <shared-store-id>
postgres:
  host: <postgres-writer>
  database: kontinue
redis:
  url: rediss://<redis-primary>:6379/0
s3:
  url: https://<bucket-endpoint>/kontinue-snapshots
  region: <region>`],
  manifest: ['bash', `helm lint --strict deploy/production -f site.yaml
helm template kontinue deploy/production -n kontinue-system -f site.yaml |
  kubectl -n kontinue-system apply --dry-run=server -f -`],
  install: ['bash', `helm upgrade --install kontinue deploy/production \\
  -n kontinue-system -f site.yaml --wait --timeout 10m
kubectl -n kontinue-system get deploy,daemonset,pods`],
};
