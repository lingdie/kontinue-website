客户端通过生命周期 API 创建沙箱，取得实例 ID 和访问令牌，再通过网关发送命令或文件请求。执行命令时，网关将请求转发给沙箱内的进程服务 `ktd`。

## 组件与职责 {#components}

Carrier Pod 提供网络命名空间和 Pod IP。Kubernetes 工作节点上的 `kontinued` 管理 Carrier 槽位，并调用 gVisor 运行时 `runsc`。沙箱内的 `ktd` 作为 PID 1 运行，负责初始化、命令执行和文件操作。在「运行时拓扑」视图中选择资源，可查看其依赖关系。通过图内的标签可切换至恢复层级和各项生命周期操作。

```diagram
topology
```

PostgreSQL 保存沙箱的归属和生命周期状态。Redis 记录空闲的 Carrier 槽位和生效的路由。快照存储保存清单和检查点数据。共享卷上的文件需要[单独备份](../files/#cleanup)。

## 从内存模板创建沙箱并执行命令 {#request}

本例使用已就绪的内存模板，假设集群中存在兼容的工作节点和空闲 Carrier 槽位。图中采用 API 服务直接调用工作节点 RPC 的激活方式。在上图中选择「创建沙箱」可查看槽位激活过程，选择「请求转发」可查看网关的调用路径。下方列出各步骤及其源码位置。

```diagram
sequence
```

API 服务先在 PostgreSQL 中提交 `RUNNING` 状态，再向 Redis 发布路由。网关依赖该路由访问沙箱。路由记录包含节点、槽位和本次执行的标识。执行 ID 用于防止上一次激活延迟返回的结果覆盖当前路由。

## 内存恢复路径 {#restore}

| 路径 | 适用条件 | 工作节点的操作 |
| --- | --- | --- |
| L1 · tmpfs | 模板已固定在节点的 tmpfs 中 | 为本次执行创建指向检查点文件的硬链接。 |
| L2 · 本地 CAS | 所需的非零数据块均已保存在本地内容寻址存储中 | 在本地磁盘上重建快照文件。 |
| L3 · ArenaFS | 本地缺少部分数据块 | 加载已保存的内核状态和内存页索引，按需从对端节点或对象存储读取缺失的内存页。 |

内存恢复要求工作节点的 CPU 架构、CPU 特性及 `runsc` 版本与快照兼容。若池中没有空闲 Carrier，控制面需要先创建 Carrier Pod，等待其注册后再激活槽位。

## 请求故障排查 {#diagnose}

创建沙箱与执行命令是两个独立的 HTTP 请求。若创建成功、首条命令失败，应从网关响应中取得追踪 ID。若创建失败，可沿调用记录依次检查节点选择、槽位激活、状态提交和路由发布。查询方法见[管理员查询调用记录](../troubleshooting/#operator)。

工作节点在 `internal/node/hydrator/driver_gvisor.go` 中调用运行时恢复沙箱。槽位初始化见 `internal/node/hydrator/service.go` 中的 `hydrateSlot`。API 服务和网关的处理逻辑分别见 `internal/apiserver/activation.go` 中的 `advanceActivation` 和 `internal/gateway/proxy.go` 中的 `handleProxy`。
