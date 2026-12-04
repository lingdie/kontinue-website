使用 Kind 可以在本地构建 Kontinue、部署组件，并通过沙箱验证变更。以下命令在仓库根目录执行。使用已有集群的读者可参见[连接已有服务](../first-sandbox/)。

## 准备集群 {#cluster}

安装 Docker、kind、kubectl、Go、Rust、Python 3.10 或更高版本，以及 Helm 或 Cilium CLI。Linux 工作节点需要能够访问 `/dev/fuse`。如果 `kind get clusters` 已列出 `kontinue-dev` 且组件已就绪，可直接[配置连接](#connect)。

```bash
make kind-up
kubectl --context kind-kontinue-dev -n kontinue-system get pods
```

首次部署会编译组件、构建镜像并导入 Kind 集群。确认 API 服务、网关和节点守护进程就绪后，再发起请求。

## 连接 API 和网关 {#connect}

Kind 将生命周期 API 映射到本机端口 18081，将网关映射到端口 18080。Python 客户端随仓库提供，需要将其目录加入当前终端的模块搜索路径。

{{connection}}

从开发集群读取本地租户凭据。连接其他集群时，使用管理员提供的服务地址和租户令牌。

{{tenant}}

## 执行第一条命令 {#run}

将示例保存为仓库根目录下的 `hello.py`，在同一终端运行 `python3 hello.py`。所需的 Python 基础镜像已在部署时导入 Kind。

{{python}}

输出 `Hello, Kontinue!` 表示沙箱创建和命令执行均已成功。退出 `with` 代码块后，SDK 会删除实例。需要保留进程状态时，参见[挂起和恢复](../lifecycle/#pause)。

## 验证代码变更 {#verify}

修改 API 服务或网关后，在仓库根目录运行对应包的测试。修改 Rust 编写的沙箱代理 `ktd` 或协议类型后，运行 Rust 工作区测试。

```bash
go test ./internal/apiserver ./internal/gateway
make test-rust
```

`hack/build-images.sh runtime` 构建 Python 沙箱基础镜像及 Carrier Pod 镜像。进行端到端验证时，先执行 `make kind-deploy` 重新构建并加载组件，再执行 `make kind-e2e`。使用本次部署创建的新实例验证变更。各阶段的实现见[创建请求时序](../architecture/#request)。

## 模板实验与集群清理 {#next}

[双实例模板实验](../templates/#experiment)演示同一内存快照在两个实例中的恢复结果。完成全部本地测试后，可运行 `make kind-down` 删除整个 kontinue-dev 集群。
