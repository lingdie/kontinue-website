Keep temporary inputs and intermediate results in the sandbox filesystem. Read the files you need before deleting the instance. If two sandboxes need access to the same directory, mount a shared volume in both.

## Write and read a file {#files}

With an existing sandbox, write a string and read it back. For a model or an archive, write bytes and read with `format="bytes"`.

```python
sandbox.files.write("/tmp/note.txt", "checkpoint complete")
text = sandbox.files.read("/tmp/note.txt")
print(text)
```

## Mount a volume in two sandboxes {#mount}

Send `{"volumeId":"workbench"}` to `POST /v1/volumes`. Include the following mount when creating a sandbox. Mount the same volume ID in a second sandbox to read the files written by the first sandbox.

```json
{
  "baseImage": "ghcr.io/lingdie/kontinue/python-agent:dev",
  "volumes": [{"volumeId": "workbench", "mountPath": "/data", "readOnly": false}]
}
```

Set `readOnly` to `true` for a reader that only inspects results. Workers hosting this volume must see the same shared filesystem at the same path.

## Back up and release a volume {#cleanup}

Back up volume data separately. A process checkpoint leaves shared directories under the control of the backing filesystem.

Delete sandboxes referencing the volume, then call `DELETE /v1/volumes/workbench`. A live reference from a sandbox or a pending fork returns 409. After the volume record is deleted, an operator can reclaim the old backing directory.
