// Slugs and section anchors are shared by both editions.
export const groups = [
  { zh: '开始使用', en: 'Getting started', pages: [
    ['', 'book-open', '文档概览', 'Overview'],
    ['first-sandbox', 'zap', '连接已有服务', 'Use an existing service'],
    ['file-job', 'file-spreadsheet', '在沙箱中处理 CSV', 'Process a CSV in a sandbox'],
  ] },
  { zh: '使用沙箱', en: 'Using sandboxes', pages: [
    ['lifecycle', 'rotate-cw', '沙箱生命周期', 'Sandbox lifecycle'],
    ['sandbox-options', 'settings-2', '沙箱配置与超时', 'Sandbox settings & timeouts'],
    ['templates', 'layers-3', '内存模板', 'Memory templates'],
    ['commands', 'square-terminal', '命令与进程', 'Commands & processes'],
    ['files', 'folder-open', '文件与共享卷', 'Files & volumes'],
  ] },
  { zh: '开发与部署', en: 'Develop & deploy', pages: [
    ['quickstart', 'laptop', '本地开发集群', 'Local development'],
    ['architecture', 'workflow', '架构与请求流程', 'Architecture'],
    ['deployment', 'server', '部署到已有集群', 'Cluster installation'],
    ['troubleshooting', 'stethoscope', '请求故障排查', 'Troubleshoot requests'],
  ] },
  { zh: '接口参考', en: 'API reference', pages: [
    ['sdk', 'code-xml', 'SDK 参考', 'SDK reference'],
    ['api', 'braces', 'HTTP API', 'HTTP API'],
  ] },
];
export const repository = 'https://github.com/lingdie/kontinue';
