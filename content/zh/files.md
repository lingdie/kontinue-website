临时输入和中间结果可写入沙箱文件系统，需要保留的文件应在删除实例前取回。两个沙箱需要访问同一目录时，可以分别挂载同一个共享卷。

## 写入和读取文件 {#files}

以下示例向已有沙箱写入文本并读回。处理模型文件或压缩包时，可写入字节数据，并在读取时指定 `format="bytes"`。

```python
sandbox.files.write("/tmp/note.txt", "checkpoint complete")
text = sandbox.files.read("/tmp/note.txt")
print(text)
```

## 在两个沙箱中挂载同一卷 {#mount}

向 `POST /v1/volumes` 提交 `{"volumeId":"workbench"}`，再在创建沙箱的请求中加入以下挂载配置。第二个沙箱挂载同一卷 ID 后，即可读取第一个沙箱写入该卷的文件。

```json
{
  "baseImage": "ghcr.io/lingdie/kontinue/python-agent:dev",
  "volumes": [{"volumeId": "workbench", "mountPath": "/data", "readOnly": false}]
}
```

仅读取结果的实例应将 `readOnly` 设置为 `true`。挂载此卷的工作节点必须能通过同一路径访问同一共享文件系统。

## 备份与释放 {#cleanup}

共享卷的数据需要单独备份。生成进程检查点时，共享目录中的数据仍由底层文件系统管理。

先删除引用该卷的沙箱，再调用 `DELETE /v1/volumes/workbench`。若沙箱或尚未完成的派生操作仍引用该卷，API 返回 HTTP 409。删除卷记录后，管理员可回收相应的存储目录。
