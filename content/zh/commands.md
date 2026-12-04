应用需要当场取得结果时，可在前台执行命令。若调用方还需处理其他工作，可以先在后台启动进程，稍后再读取结果。

## 读取命令输出 {#output}

以下示例在 [Python SDK 的沙箱上下文](../sdk/#python)中执行。前台命令成功时，返回值包含标准输出、标准错误和退出码。这里的超时参数将这条命令的执行时间限制为五秒。

```python
result = sandbox.commands.run("pwd", timeout=5)
print(result.stdout.strip())
print(result.exit_code)
```

命令以非零状态退出时，SDK 默认抛出 `CommandExitError`。如果文件不存在，下面的代码会打印 `cat` 的退出码和错误信息。如果是连接中断或认证失败，请按[请求故障排查](../troubleshooting/#identify)检查相应服务。

{{exitStatus}}

## 跟踪后台进程 {#background}

```python
task = sandbox.commands.run("sleep 1 && echo ready", background=True)
result = task.wait()
print(result.stdout.strip())
```

需要稍后连接时，记录沙箱 ID 和 `task.pid`。在同一沙箱中调用 `sandbox.commands.connect(pid)` 可取得已有进程的句柄。重新执行启动命令会创建第二个进程。即使后台任务仍在运行，退出 `with Sandbox.create(...)` 代码块也会删除沙箱。

## 打开交互终端 {#terminal}

需要终端输入的程序可通过 `sandbox.pty.create()` 启动。调用 `send_input()` 写入字节，调用 `resize()` 设置行列数，调用 `wait()` 等待进程退出并取得退出码。若 WebSocket 断开时进程仍在运行，可以通过 `sandbox.pty.connect(pid)` 重新连接。
