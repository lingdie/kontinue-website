# Kontinue Docs

[Kontinue](https://github.com/lingdie/kontinue) 的中英文使用与开发手册。Node.js 从 Markdown 生成静态页面，浏览文档无需连接沙箱集群。

## 本地运行

在仓库根目录执行以下命令，使用 Node.js 22 或更新版本。

```sh
npm ci
npm start
```

打开 [中文首页](http://127.0.0.1:4173/zh/) 或 [English home](http://127.0.0.1:4173/en/)。可用 `PORT` 和 `HOST` 修改监听地址。编辑时运行 `npm run dev`，保存后刷新浏览器即可看到更改。

## 文档版本

默认入口是持续更新的 `dev`。初版快照使用 `v0.1.0-dev.1`，编号仅用于文档。右上角可以切换版本；切换语言、使用搜索或翻到下一篇都会留在选定的版本内。

- `/zh/dev/quickstart/` 阅读最新的中文快速开始。
- `/en/v0.1.0-dev.1/quickstart/#connect` 固定引用初版英文文档的连接章节。
- 原有的 `/zh/quickstart/` 等入口自动跳到开发版，保留查询参数和章节锚点。

使用者指南见 `v0.1.0-dev.2`，交互架构图自 `v0.1.0-dev.3` 起提供。`v0.1.0-dev.4` 增加 CSV 任务、沙箱配置与请求排错指南。发布下一份文档快照时，在仓库根目录运行 `npm run docs:snapshot -- v0.1.0-dev.5`，然后执行 `npm run build`。脚本把当时的双语正文、首页文案、导航和示例写入 `versions/`，拒绝覆盖同名快照。将新文件随网站源码一同保存即可。以后编辑 `content/` 只会更新 dev。各版本共用界面和阅读交互。

## 写一篇文档

1. 在 `src/catalog.mjs` 设置页面路径、图标和双语导航标题。
2. 先依据对应版本的 API、源码和可运行示例撰写 `content/en/` 下的英文稿，再在 `content/zh/` 添加同名译稿。保持标识符、协议字段和源码引用一致。按上下文区分 sandbox、sandbox base image 和 sandbox agent，分别译为「沙箱」「沙箱基础镜像」和「沙箱代理」。第一段是页面摘要，二级标题末尾使用稳定的锚点，例如 `## 恢复进程 {#resume}`。两个语言版本的锚点和顺序应一致，构建时会检查。
3. 常用命令放在 `src/snippets.mjs`。在 Markdown 中单独写一行 `{{python}}` 即可嵌入对应示例。章节会自动加入页面目录和该语言的搜索索引。

首页与导航位于 `src/views.mjs`。样式、浏览器交互和插图位于 `assets/`。运行 `npm run build` 会在 `dist/` 生成中英文页面、静态资源和搜索索引；将目录内容部署到域名根路径，开启目录索引页 `index.html` 即可。

## 架构图

架构页嵌入 `lingdie/kontinue-landing` 的独立 Ilograph HTML 导出。英文和中文原件来自该仓库的 `public/ilograph.html`、`public/ilograph.zh.html`，按提交号保存在 `vendor/kontinue-landing/<revision>/`。更新时复制两份新导出到新目录，并更新 `src/editions.mjs` 中的 `landingRevision`；快照保留原有提交号。构建时加入文档主题适配层，并根据中文版的时序步骤重建参与资源索引，包含嵌套的子时序。测试以英文导出为基准核对每个视图的参与资源、关系和调用顺序。创建请求的逐步源码索引仍来自各语言的 `request.yaml`。

## Local development

From the repository root, run `npm ci && npm start` with Node.js 22 or later. Use `npm run dev` while editing, then refresh the page. Build the static site with `npm run build` and serve the contents of `dist/` at the origin root with directory indexes enabled.

Both editions share page slugs, section anchors and runnable examples. Write the English page against the implementation first, then translate it into Chinese. Keep API fields, component identifiers, code samples and source references aligned. The build generates navigation, section links and a separate search index for each language.

The `dev` edition tracks ongoing work. Share a URL containing `v0.1.0-dev.1` to cite the first fixed documentation snapshot. To freeze another edition, run `npm run docs:snapshot -- v0.1.0-dev.5` before building. Tags identify documentation snapshots independently of runtime releases.
