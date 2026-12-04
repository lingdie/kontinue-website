On an existing Kubernetes cluster, prepare the workers and external stores before installing the Helm chart from the checkout. This procedure covers a new installation. If the cluster already hosts the Kind development manifests, plan a migration. Kubernetes rejects an in-place change between the two Deployment selectors.

## Prepare the workers {#workers}

Workers run Linux, containerd, gVisor and the Kontinue CRI shim. The default systrap platform works without /dev/kvm. Enable FUSE and follow `deploy/production/README.md` in your release for the RuntimeClass, node labels and kubelet checkpoint settings.

Workers that resume the same process need compatible CPU profiles and runsc versions. For shared volumes, verify the mount path, store identifier and directory permissions on every worker.

Check your kubectl context first. The manifests below create namespaces, RBAC and the RuntimeClass. Worker preparation still requires access to each host.

```bash
kubectl config current-context
kubectl apply -f deploy/00-namespace-rbac.yaml -f deploy/01-runtimeclass.yaml
```

Point the worker kubelet at the CRI shim socket `/run/kontinue/cri.sock`. Configure the container runtime handler, checkpoint permissions and a distinct RPC identity for each node. Apply `kontinue.sh/memory-ckpt-ready=true` after preparing the runtime, storage and network prerequisites. The matching `deploy/production/README.md` lists the certificate SANs, mount propagation and paths.

## Supply stores and credentials {#services}

- PostgreSQL stores durable metadata. Connect to the writable primary and allow schema migrations.
- Redis holds routes and the Carrier pool. Point every replica at the same primary.
- An S3-compatible store holds snapshots. Workers read and write objects. The API reads snapshots and deletes unreferenced snapshot objects.
- Provision the chart's Secrets and trust bundles in kontinue-system. Use the key names and certificate identities in the README shipped with your chart.

| Default object | Check before installing |
| --- | --- |
| kontinue-trust | ConfigMap with postgres.crt, redis.crt, s3.crt, api.crt, node-rpc.crt and kubelet.crt. |
| kontinue-postgres-client, kontinue-redis-client | Each Secret provides username and password. |
| kontinue-api-tls, kontinue-gateway-tls | Serving chain and private key with SANs for the actual client hostnames. |
| kontinue-api-rpc | Client certificate and private key for calls from the API to workers. |
| kontinue-tenants, kontinue-signing, kontinue-traces | tenants.json, keys.json and tokens.json respectively. |
| kontinue-object-store | credentials.json, or configure the chart to use a workload identity. |

## Validate and install the chart {#install}

Put the four component image digests, store endpoints and volume store ID in `site.yaml`. Check that the target cluster accepts the rendered resources.

Use the `ghcr.io/lingdie/kontinue/` image namespace. Replace each placeholder below with your site's value. The production chart validates digests. Get the actual digest from the corresponding build or registry index. The runtime branch publishes the python-agent and carrier images. Use API server, gateway and worker images built from the revision corresponding to your chart. The bundled Redis and PostgreSQL images are for local development.

{{chartValues}}

{{manifest}}

Install into the prepared namespace. Check that DaemonSet readiness matches the worker count, then check the HTTPS `/readyz` endpoints on both the API and gateway.

{{install}}

## Verify and hand off {#handoff}

Make both HTTPS endpoints reachable from the user's network. Give the user the API URL, gateway URL and a tenant token. If the deployment uses an internal CA, include its trust bundle. Identify one ready template for that tenant or a base image the workers can pull. Run the [create, execute and delete walkthrough](../first-sandbox/) from outside the cluster to check TLS, placement and routing together.

Private images have distinct pull paths. Chart `imagePullSecrets` apply to component Pods. The worker uses containerd to pull the sandbox base image, so configure registry access on each host or preload the image in the `k8s.io` namespace. Carrier Pods use the ServiceAccount pull credentials in kontinue-sandboxes.
