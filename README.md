# Moonledger · 会话用量

[在线体验 · Try the demo](https://xixing404-pixel.github.io/moonledger/) · [English demo](https://xixing404-pixel.github.io/moonledger/?lang=en) · 数据在浏览器内处理，敏感内容建议使用离线版。

在本地查看 Codex JSONL 会话日志的累计 Token。解压后直接打开 **index.html**，无需服务器或第三方依赖。

1. 点「试用示例」。合成数据包含两份不同会话和一份重复日志，合计 4,110 Token。
2. 选择一份或多份 UTF-8 JSONL 文件，点击「统计用量」。合计最多 32 MiB。每个文件应对应一个会话。
3. 下载 JSON 报告或点击「清空」。工具不联网、不写入浏览器存储。报告只有编号、统计数字和异常计数，不含文件名、会话 ID 或对话。请勿上传原始日志。

## 分布与导出

每行显示会话占比与可用的输入、缓存、输出和推理计数。缓存属于输入，推理属于输出，不重复相加。缺失字段留空。CSV 只写编号和数字，可用电子表格打开。重复 ID 保留末值更大的文件，相同末值保留先读到的一份，遇到重置请手动选择所需版本。

The distribution view shows token shares and available breakdowns. CSV contains only numeric fields and column names. Cached and reasoning counts are subsets.

## 如何解读

只读取 type 为 event_msg、payload.type 为 token_count 的 payload.info.total_token_usage.total_tokens。按行序取每份日志最后的有效非负安全整数。重复快照不累加。累计值回退会提示，仍取末值。变动次数不等于请求数。空白行、其他事件和无 info 的事件被忽略，损坏的 JSON 和异常计数会计入异常行。只含零值的会话会跳过。

同一 session_meta.payload.id 以末值最大的有效日志为准，选取同一会话的副本时请只保留最新完整版本。没有 ID 的文件各自计数。分支可能继承历史计数，合计不适合推算价格、订阅剩余额度或跨会话的实际新增用量。

## English

Open index.html offline and select complete Codex session JSONL files. The report uses the final valid cumulative token count per file and keeps the largest final total per session ID. Missing IDs cannot be deduplicated. The output is a diagnostic summary only. No billing or remaining quota is inferred.

Run `node test.cjs` with Node.js 18+ to test the parser. All examples are synthetic. MIT.


Browser tests · Run `node browser.test.cjs` with Playwright and Chrome installed. Set BROWSER_CHANNEL to msedge for Edge.
