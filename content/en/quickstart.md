Develop Kontinue locally with Kind, then create a sandbox to check your changes. Run the commands from the repository root. Already have service endpoints from your team? [Connect to the existing service](../first-sandbox/).

## Prepare a cluster {#cluster}

Install Docker, kind, kubectl, Go, Rust, Python 3.10+, and either Helm or the Cilium CLI. Linux workers need access to `/dev/fuse`. If `kind get clusters` already lists `kontinue-dev` and its components are ready, skip to [the connection settings](#connect).

```bash
make kind-up
kubectl --context kind-kontinue-dev -n kontinue-system get pods
```

The first run builds the binaries and images, then loads them into Kind. Wait for the API server, gateway and worker daemons to become ready.

## Connect to the API and gateway {#connect}

Kind exposes the lifecycle API on port 18081 and the gateway on port 18080. The Python client ships in the checkout. Add it to the module search path in your current shell.

{{connection}}

Read the local tenant credential from the development cluster. For an existing installation, use the two URLs and tenant token supplied by its operator.

{{tenant}}

## Run your first command {#run}

Save the example as `hello.py` at the repository root. Run `python3 hello.py` in the same shell. Kind already has the Python image this example uses.

{{python}}

If you see `Hello, Kontinue!`, both the create request and the gateway call succeeded. Leaving the `with` block deletes the sandbox. To keep a running program for later, use [pause and resume](../lifecycle/#pause).

## Verify a change {#verify}

After changing the API server or gateway, run the package tests from the repository root. If you change the Rust sandbox agent (ktd) or its protocol types, run the Rust workspace tests.

```bash
go test ./internal/apiserver ./internal/gateway
make test-rust
```

Run `hack/build-images.sh runtime` to build the Python sandbox base image and the Carrier Pod image. For an end-to-end check, rebuild and load the components with `make kind-deploy`, then run `make kind-e2e`. Use a new instance from that deployment. The [create sequence](../architecture/#request) maps each handoff to the implementation.

## Template experiment and cleanup {#next}

Try the [two-clone experiment](../templates/#experiment) to see what happens to data held in memory. When you have finished with the whole local cluster, `make kind-down` deletes kontinue-dev.
