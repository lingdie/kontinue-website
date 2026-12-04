export const copy = {
  zh: {
    docs: '文档', search: '搜索文档', nav: '文档导航', menu: '打开导航', close: '关闭',
    theme: '切换阅读外观', light: '浅色', dark: '深色', language: '切换语言', skip: '跳到正文',
    handbook: '使用与开发手册', title: 'Kontinue 文档', intro: '在 Kubernetes 上运行有状态沙箱。使用内存模板启动实例，挂起和恢复进程，或从同一进程状态派生独立实例。',
    start: '开始使用沙箱', startPage: 'first-sandbox', design: '本地开发', designPage: 'quickstart', explore: '探索文档', example: '运行第一条命令',
    prerequisite: '使用团队服务或本地集群的连接配置，在终端查看沙箱命令的输出。', setup: '配置 SDK', exampleSetupPage: 'sdk', exampleLang: '示例语言',
    cards: [
      ['file-job', 'file-spreadsheet', 'peach', '在沙箱中处理 CSV', '上传订单明细，运行 Python 脚本，再将统计结果读回本机。'],
      ['templates', 'layers-3', 'sage', '内存模板', '保存预热后的进程状态，供多个独立实例复用。'],
      ['architecture', 'workflow', 'lilac', '架构与请求流程', '查看创建沙箱和执行命令时控制面、工作节点与网关的调用关系。'],
    ],
    outline: '本页目录', previous: '上一篇', next: '下一篇', results: '搜索结果',
    searchPrompt: '搜索页面、命令或 API…', typical: '常用页面', keyboard: '选择', open: '打开', footer: '使用与开发文档',
  },
  en: {
    docs: 'Docs', search: 'Search docs', nav: 'Documentation', menu: 'Open navigation', close: 'Close',
    theme: 'Change appearance', light: 'Light', dark: 'Dark', language: 'Change language', skip: 'Skip to content',
    handbook: 'User & developer handbook', title: 'Kontinue Docs', intro: 'Run stateful sandboxes on Kubernetes. Start from a warm template, pause and resume a process, or fork its memory into independent instances.',
    start: 'Use a sandbox', startPage: 'first-sandbox', design: 'Develop locally', designPage: 'quickstart', explore: 'Explore the docs', example: 'Run your first command',
    prerequisite: 'Use your team’s endpoints or a local cluster. The command prints Hello, Kontinue! in your terminal.', setup: 'Configure the SDK', exampleSetupPage: 'sdk', exampleLang: 'Example language',
    cards: [
      ['file-job', 'file-spreadsheet', 'peach', 'Process a CSV', 'Upload order lines, run a Python script and read the total back in your application.'],
      ['templates', 'layers-3', 'sage', 'Memory templates', 'Capture a warmed-up process and reuse it across independent instances.'],
      ['architecture', 'workflow', 'lilac', 'Architecture', 'Trace sandbox creation and command execution across the control plane, worker and gateway.'],
    ],
    outline: 'On this page', previous: 'Previous', next: 'Next', results: 'Search results',
    searchPrompt: 'Search pages, commands or APIs…', typical: 'Popular pages', keyboard: 'Select', open: 'Open', footer: 'Documentation',
  },
};
