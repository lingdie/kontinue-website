Run a command in the foreground when your application needs its result immediately. Start it in the background when the caller needs to do other work before collecting the result.

## Read command output {#output}

Use the following examples inside the Python SDK’s [sandbox context](../sdk/#python). A successful foreground call returns stdout, stderr and the exit code. The timeout here limits this command to five seconds.

```python
result = sandbox.commands.run("pwd", timeout=5)
print(result.stdout.strip())
print(result.exit_code)
```

By default a nonzero exit raises `CommandExitError`. If the file is missing, this example prints the exit code from `cat` and its diagnostic. A transport or authentication failure occurs outside the program and needs [separate diagnosis](../troubleshooting/#identify).

{{exitStatus}}

## Follow a background process {#background}

```python
task = sandbox.commands.run("sleep 1 && echo ready", background=True)
result = task.wait()
print(result.stdout.strip())
```

Keep the sandbox ID and `task.pid` if you need to reconnect later. In the same sandbox, `sandbox.commands.connect(pid)` returns a handle to the existing process. Starting the command again launches a second process. Exiting a `with Sandbox.create(...)` block deletes the sandbox even when a background job is still running.

## Open an interactive terminal {#terminal}

Use `sandbox.pty.create()` for a program that expects terminal input. Send bytes with `send_input()`, set rows and columns with `resize()`, and wait for the exit code with `wait()`. If the WebSocket disconnects while the process is running, reconnect with `sandbox.pty.connect(pid)`.
