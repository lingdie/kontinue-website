Python 和 TypeScript SDK 使用相同的两个服务地址。客户端使用租户令牌创建沙箱。执行命令或读取文件时，客户端将该实例的访问令牌发给网关。

## Python {#python}

先设置[团队已有服务](../first-sandbox/#connect)或[本地 Kind 集群](../quickstart/#connect)的 API 地址、网关地址和租户令牌。使用与部署版本匹配的仓库代码，在仓库根目录执行以下命令，将 SDK 加入当前终端的 Python 模块搜索路径。导入成功后应输出 `Sandbox`。

{{sdkPath}}

将以下代码保存为 `hello.py`，执行 `python3 hello.py`。退出 `with` 代码块时，SDK 会删除实例，即使其中的命令抛出了异常。

{{python}}

异步应用可导入 `AsyncSandbox`，并使用 `async with await AsyncSandbox.create(...)` 管理实例。需要读写文件的完整示例见[在沙箱中处理 CSV](../file-job/)。

## TypeScript {#typescript}

设置相同的三个连接变量。将示例保存为仓库根目录下的 `hello.mts`，以便 Node.js 按相对路径加载 SDK。使用 Node.js 22.18 或更高版本执行 `node hello.mts`。即使命令失败，`finally` 代码块也会释放实例。

{{typescript}}

## 连接配置 {#configuration}

| 环境变量 | 取值 |
| --- | --- |
| `KONTINUE_API_URL` | 生命周期 API 的基础 URL。SDK 会自行追加 `/v1/sandboxes` 等路径。 |
| `KONTINUE_GATEWAY_URL` | 网关的基础 URL，用于执行命令、读写文件和打开交互终端。 |
| `KONTINUE_TENANT_TOKEN` | 管理员签发的租户令牌。 |

本地开发集群将生命周期 API 映射到 18081 端口，将网关映射到 18080 端口。超时单位与实例参数见[沙箱配置与超时](../sandbox-options/#timeouts)。Go 客户端位于 `pkg/sdk`。
