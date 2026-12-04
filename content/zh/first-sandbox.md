使用团队已有的 Kontinue 服务，在沙箱中运行一条 shell 命令。在同一个终端中创建实例、核对命令输出，再释放实例。

## 连接已有服务 {#connect}

向集群管理员获取两个服务地址和租户令牌。管理员也可以提供已就绪的模板 ID。在 Bash 中确认 `curl`、`jq` 和 `uuidgen` 可用，并将下列域名替换为实际地址。使用内部 CA 的部署可通过 `CURL_CA_BUNDLE` 指定 CA 证书文件。

```bash
export KONTINUE_API_URL=https://api.example.com
export KONTINUE_GATEWAY_URL=https://gateway.example.com
read -rsp 'Tenant token: ' KONTINUE_TENANT_TOKEN; echo
export KONTINUE_TENANT_TOKEN
```

列出当前租户已就绪的模板。每行包含一个模板 ID 及其名称。输出为空表示当前租户没有已就绪的模板。

{{listTemplates}}

## 创建沙箱 {#create}

输入上一步返回的模板 ID。留空将使用 Kontinue 的 Python 基础镜像。在私有部署中，请使用管理员提供的模板，或确认工作节点可以获取该镜像。

{{prepareCreate}}

提交创建请求。如果客户端在收到响应前断开连接，重新执行以下命令块。保留原请求体和幂等键，API 将返回同一个实例。

{{userCreate}}

`SANDBOX_ID` 标识实例，`ACCESS_TOKEN` 用于授权面向该实例的网关请求。

## 执行命令并释放实例 {#run}

{{gateway}}

响应应包含 `"stdout":"hello\n"` 和 `"exitCode":0`。需要保留进程状态时，参见[挂起和恢复](../lifecycle/#pause)。要释放实例，在同一终端执行删除请求。

{{release}}

删除成功时返回 HTTP 204，响应正文为空。此后该实例无法再执行命令。

## 请求错误 {#help}

- 查询模板时返回 HTTP 401，表示生命周期 API 未接受租户凭据。检查 API 地址和配置的租户令牌。
- 执行命令时返回 HTTP 401，检查网关收到的 `accessToken` 和 `sandboxId` 是否来自同一次创建响应。
- 返回 HTTP 503 时，向管理员提供响应头 `X-Trace-ID`、请求时间和沙箱 ID。令牌仅保存在本地。

提交给管理员的错误码和追踪信息见[请求故障排查](../troubleshooting/#capture)。完成首次调用后，可继续使用 [Python SDK 处理一份 CSV](../file-job/)。
