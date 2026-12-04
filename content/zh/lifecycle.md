挂起和恢复操作保留沙箱 ID。通过派生操作，可以从同一运行状态创建多个独立的沙箱实例。

## 创建与重试 {#create}

使用基础镜像创建沙箱时，工作负载从初始状态启动。使用内存模板时，工作负载从预热完成时的状态启动。两种方式均返回 `sandboxId` 和用于访问网关的 `accessToken`。

直接调用 HTTP API 时，为每次创建操作生成独立的 `Idempotency-Key`。连接中断后，使用原幂等键和请求体重试，可获取同一个沙箱。[创建请求示例](../api/#create)

## 挂起和恢复 {#pause}

挂起沙箱前，控制面等待进行中的请求结束，再保存进程状态。恢复时，兼容的工作节点从快照恢复进程，网关将后续请求转发到新的执行实例。沙箱 ID 保持不变。

```python
from kontinue import Sandbox

with Sandbox.create(base_image="ghcr.io/lingdie/kontinue/python-agent:dev") as sandbox:
    sandbox.files.write("/tmp/step.txt", "after download")
    sandbox.pause()
    sandbox.resume()
    print(sandbox.files.read("/tmp/step.txt"))
```

显式调用 `resume()` 可以控制应用等待恢复的时机。对已挂起沙箱发起通过认证的网关请求也会触发恢复，该请求的耗时包含恢复时间。

将保存的实例 ID 赋给 `SANDBOX_ID`。以下请求使用所属租户的凭据查询当前状态。已挂起的实例会保持挂起。

{{sandboxState}}

若状态为 `SUSPENDED`，且需要立即继续使用该实例，执行恢复请求。

{{resumeSession}}

从新的 Python 客户端调用 `Sandbox.connect(sandbox_id)` 可以取得带有实例访问令牌的句柄。若实例已挂起，此调用也会恢复它。

## 从运行中的沙箱派生实例 {#fork}

向 `POST /v1/sandboxes/{id}/fork` 提交 `{"count":2}`，系统会为运行中的父实例生成一次快照，并从该快照创建两个子实例。每个子实例使用各自的 ID 和访问令牌。

子实例的进程内存相互独立。若多个实例挂载同一个可写共享卷，对卷内文件的修改对其他挂载该卷的实例可见。使用结束后，分别删除父实例和各个子实例。
