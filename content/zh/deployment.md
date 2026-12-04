首次在已有 Kubernetes 集群部署 Kontinue 时，应先准备工作节点和外部存储，再安装仓库中的 Helm chart。若集群已部署 Kind 开发清单中的同名组件，需要另行规划迁移。两套清单中的 Deployment 选择器不同，Kubernetes 会拒绝原地修改。

## 准备工作节点 {#workers}

工作节点运行 Linux、containerd、gVisor 和 Kontinue CRI shim。默认的 `systrap` 平台无需 `/dev/kvm`。启用 FUSE，并按同版本的 `deploy/production/README.md` 配置 RuntimeClass、节点标签和 kubelet 的检查点功能。

要跨节点恢复既有进程，节点必须具有兼容的 CPU 和 runsc 版本。使用共享卷时，检查所有节点上的挂载路径、卷存储标识和目录权限。

确认 kubectl 的当前上下文指向目标集群，再应用以下清单以创建命名空间、RBAC 资源和 RuntimeClass。配置各工作节点需要节点管理权限。

```bash
kubectl config current-context
kubectl apply -f deploy/00-namespace-rbac.yaml -f deploy/01-runtimeclass.yaml
```

工作节点的 kubelet 通过 `/run/kontinue/cri.sock` 连接 CRI shim。每个节点均需配置容器运行时、运行时处理器、检查点操作权限以及独立的 RPC 身份。工作节点、快照存储及网络探针就绪后，再添加 `kontinue.sh/memory-ckpt-ready=true` 标签。证书 SAN、挂载传播和路径要求见同版本的 `deploy/production/README.md`。

## 准备服务和凭据 {#services}

- PostgreSQL 保存持久元数据。连接到可写主库，授予应用账号迁移数据库结构的权限。
- Redis 保存路由和 Carrier 池。所有服务副本应连接到同一个 Redis 主节点。
- S3 兼容存储保存快照。节点需要读写对象，API 服务读取快照，并回收不再被引用的快照对象。
- 在 kontinue-system 中创建 chart 引用的 Secret 和信任根。具体的键名和证书身份见同版本 chart 的 README。

| 默认对象 | 部署前核对 |
| --- | --- |
| kontinue-trust | ConfigMap 包含 postgres.crt、redis.crt、s3.crt、api.crt、node-rpc.crt 和 kubelet.crt。 |
| kontinue-postgres-client、kontinue-redis-client | 每个 Secret 提供 username 和 password。 |
| kontinue-api-tls、kontinue-gateway-tls | 服务证书链和私钥，SAN 覆盖客户端实际连接的名字。 |
| kontinue-api-rpc | API 调用工作节点时使用的客户端证书和私钥。 |
| kontinue-tenants、kontinue-signing、kontinue-traces | 分别提供 tenants.json、keys.json 和 tokens.json。 |
| kontinue-object-store | 提供 credentials.json，或按 chart 配置使用工作负载身份。 |

## 验证并安装 chart {#install}

将四个组件镜像的 digest、存储地址和卷存储标识写入 `site.yaml`。通过服务端校验确认目标集群接受 Helm 渲染的资源。

镜像位于 `ghcr.io/lingdie/kontinue/` 下。以下是 site.yaml 的字段示例，尖括号中的值由部署方填写。生产 chart 校验镜像 digest，需从所用构建的发布记录或 registry 索引中取实际值。独立的运行时发布分支提供 `python-agent` 和 `carrier` 镜像。API 服务、网关及工作节点镜像使用与所选 chart 对应的构建产物。Kind 附带的 Redis 和 PostgreSQL 镜像用于本地开发。

{{chartValues}}

{{manifest}}

使用已准备好的命名空间安装。确认 DaemonSet 就绪的节点数符合预期后，对 API 和网关的 HTTPS `/readyz` 端点执行就绪检查。

{{install}}

## 验收与交接 {#handoff}

确认使用者可以通过 HTTPS 访问 API 和网关。向使用者提供两个服务地址和租户令牌。部署若使用内部 CA，还需提供相应的 CA 证书。为该租户指定一个已就绪的模板，或确认工作节点可拉取供首次运行的基础镜像。从集群外部验证[创建沙箱、执行命令和删除实例](../first-sandbox/)，以检查 TLS、节点选择和网关路由。

Helm chart 的 `imagePullSecrets` 用于组件 Pod。沙箱基础镜像由工作节点上的 containerd 拉取。私有镜像需要在各节点配置仓库凭据，或预先将镜像导入 containerd 的 `k8s.io` 命名空间。Carrier Pod 在 kontinue-sandboxes 命名空间，使用该命名空间的 ServiceAccount 拉取凭据。
