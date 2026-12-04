A reporting job receives two order lines and returns the total number of units. The application sends the CSV and a Python script to a fresh sandbox, runs the script there, and reads the result before releasing the instance.

## Write the calculation {#prepare}

Use Python 3.10 or later and the [Python SDK from the checkout](../sdk/#python). Use the same terminal for the connection settings and the commands below. The workers need access to the Python base image used here. If your operator supplies a ready template with Python 3, pass its ID to `Sandbox.create` instead.

Save this as `summarize.py`. It runs **inside the sandbox**. Giving the calculation a regular file of its own also lets you test it locally with a sample CSV.

{{csvWorker}}

## Submit the job {#submit}

Save the next file as `run_job.py`, beside `summarize.py`. This is the **client**. It creates a working directory in the sandbox, uploads the script and its input, then runs Python in that directory. Both filenames in the calculation are relative to that working directory.

{{csvClient}}

## Check the result {#result}

Run `python3 run_job.py` on your machine. Expect `{"units": 6}` for the input quantities 4 and 2. The script writes its result to `summary.json`, so a successful command has no output of its own. The client reads the file while the sandbox is still open. By the time it prints the JSON, the context manager has deleted the instance.

To exercise the error path, change one quantity in the input to `two`. The conversion to an integer fails inside the sandbox. The Python SDK raises `CommandExitError` before the client attempts to read the result. See [how to inspect stderr](../commands/#output).
