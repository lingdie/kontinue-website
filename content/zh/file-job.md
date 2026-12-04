一份订单 CSV 有两行明细，需要计算商品总件数。客户端将 CSV 和统计脚本上传到新建的沙箱，在沙箱内运行脚本，取回 JSON 结果后释放实例。

## 准备统计脚本 {#prepare}

使用 Python 3.10 或更高版本，按 [Python SDK 配置步骤](../sdk/#python)设置当前终端。工作节点需要能够获取示例中的 Python 基础镜像。如果管理员提供了包含 Python 3 的就绪模板，也可以将模板 ID 传给 `Sandbox.create`。

将下面的代码保存为 `summarize.py`。脚本在**沙箱内**运行，从当前目录读取订单，逐行累加 `units` 列，再将总数写入文件。也可以先在本地用一份 CSV 单独测试这个脚本。

{{csvWorker}}

## 提交任务 {#submit}

在同一目录创建 `run_job.py`。这个客户端在本机运行。它在沙箱内新建目录，上传脚本和 CSV，再以该目录为工作目录执行 `python3 summarize.py`。

{{csvClient}}

## 核对结果 {#result}

在本机执行 `python3 run_job.py`。两行订单的件数分别为 4 和 2，终端应显示 `{"units": 6}`。统计脚本把结果写入 `summary.json`，成功退出时标准输出为空。客户端会在沙箱释放前读回文件，退出 `with` 代码块后再打印结果。

要验证失败时的行为，可以把输入中的一个件数改为 `two`。沙箱内的脚本无法将它转换为整数，SDK 会在读取结果文件前抛出 `CommandExitError`。具体错误可从[命令的标准错误输出](../commands/#output)查看。
