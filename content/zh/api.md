HTTP API 使用两类凭据。租户令牌用于管理租户资源，沙箱访问令牌用于授权特定实例的命令和文件操作。

## 创建沙箱 {#create}

配置[服务地址和租户令牌](../first-sandbox/#connect)。创建新实例前执行 `export CREATE_KEY="$(uuidgen)"`。重试同一创建请求时保留原值。

{{create}}

从 JSON 响应中读取 `sandboxId` 和 `accessToken`，在当前终端分别赋给 `SANDBOX_ID` 和 `ACCESS_TOKEN`，供后续请求使用。

## 通过网关执行 {#gateway}

{{gateway}}

检查 JSON 响应中的 `stdout` 和 `exitCode`。本例的标准输出为 `hello`，退出码为 0。使用结束后，通过生命周期 API 删除实例。

{{release}}

## 常用端点 {#routes}

| 方法与路径 | 用途 |
| --- | --- |
| GET /v1/sandboxes | 分页列出本租户的沙箱。 |
| GET /v1/sandboxes/{id} | 查询实例状态，已挂起的实例会保持挂起。 |
| POST /v1/sandboxes/{id}/connect | 获取实例访问令牌，若实例已挂起则恢复它。 |
| POST /v1/sandboxes/{id}/suspend | 挂起实例并保存状态。 |
| POST /v1/sandboxes/{id}/resume | 恢复挂起的实例。 |
| POST /v1/sandboxes/{id}/fork | 从正在运行的父实例创建子实例。 |
| POST /v1/templates | 在构建沙箱内执行预热并创建模板快照。 |
| POST /v1/volumes | 创建可挂载的共享卷。 |

## 分页列出租户沙箱 {#list}

`GET /v1/sandboxes` 返回 `sandboxes` 数组和 `nextCursor`。获取下一页时，保留原筛选条件，并传入上一页返回的游标。游标为空表示已读完。Python SDK 的 `Client.list_sandboxes()` 可获取包含游标的完整响应。

{{pageSandboxes}}

## 排查失败请求 {#errors}

生命周期 API 的错误响应包含 HTTP 状态码，JSON 正文中的 `code` 和 `error` 分别给出错误码与说明。例如，`transition_in_progress` 表示已有生命周期操作正在进行。请保留同一响应中的 `X-Trace-ID`。网关错误及管理员查询命令见[请求故障排查](../troubleshooting/)。
