The lifecycle API creates a sandbox and returns its ID and access token. The client then sends command and file requests to the gateway. For a command, the gateway forwards the request to `ktd`, the process service running inside that sandbox.

## Components and responsibilities {#components}

A Carrier Pod supplies a network namespace and Pod IP. On the Kubernetes worker, `kontinued` manages the Carrier slot and invokes the gVisor runtime, `runsc`. Inside the sandbox, `ktd` runs as PID 1 and handles initialization, commands and file operations. Open a resource in the Runtime Topology view to inspect its dependencies. The tabs in the diagram switch between the topology, restore tiers and lifecycle operations.

```diagram
topology
```

PostgreSQL stores sandbox ownership and lifecycle state. Redis tracks idle Carrier slots and active routes. The snapshot store holds manifests and checkpoint data. Files on a shared volume require a [separate backup](../files/#cleanup).

## From a template to the first command {#request}

This example follows a create request for a ready memory template. It assumes a compatible worker and an idle Carrier slot, and shows activation via a direct worker RPC. In the diagram above, use **Create Sandbox** for activation and **Serve Request** for the gateway path. The steps below identify the implementation of each operation.

```diagram
sequence
```

The API server commits `RUNNING` to PostgreSQL before publishing the route in Redis. The gateway needs that route to reach the sandbox. The route identifies the node, slot and execution. The execution ID prevents a delayed result from an earlier activation from replacing the current route.

## Memory restore paths {#restore}

| Path | When it applies | Worker action |
| --- | --- | --- |
| L1 · tmpfs | The template is pinned in the worker’s tmpfs | Create hard links to the checkpoint files for this execution. |
| L2 · local CAS | All required nonzero chunks are in local content-addressed storage | Reconstruct the snapshot files on disk. |
| L3 · ArenaFS | Some chunks are missing locally | Load the saved kernel state and page index. Fetch missing pages from a peer or object storage as needed. |

Memory restore requires a compatible CPU architecture, CPU features and `runsc` version. If the Carrier pool is empty, the control plane must provision a Carrier Pod and wait for it to register before activating the slot.

## Diagnose a failed request {#diagnose}

Create and command execution are separate HTTP requests. If creation has succeeded and the first command fails, collect the trace ID from the gateway response. For a create failure, follow the trace from worker selection through slot activation, the state commit and route publication. See [how to collect the trace across components](../troubleshooting/#operator).

The worker issues the restore command in `internal/node/hydrator/driver_gvisor.go`. Slot initialization is in `hydrateSlot` in `internal/node/hydrator/service.go`. For the API and gateway paths, see `advanceActivation` in `internal/apiserver/activation.go` and `handleProxy` in `internal/gateway/proxy.go`.
