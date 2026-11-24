/** 以 UTF-8 通过 HTTP 复现前端 runtime 命令，并等待结果。 */
const base = process.env.CHORUS_DAEMON_URL ?? 'http://127.0.0.1:5178';
const text = process.argv[2] ?? '你现在在chorus里面了，感受一下你的环境吧，然后说说接下来要做什么';
const response = await fetch(`${base}/api/runtime/messages`, {
  method: 'POST', headers: { 'content-type': 'application/json; charset=utf-8' },
  body: JSON.stringify({ text, actor: 'user' }),
});
const enqueued = await response.json();
if (!response.ok) throw new Error(JSON.stringify(enqueued));
for (let attempt = 0; attempt < 60; attempt += 1) {
  await new Promise((resolve) => setTimeout(resolve, 1000));
  const commands = await fetch(`${base}/api/commands`).then((r) => r.json());
  const row = commands.find((item) => item.id === enqueued.commandId);
  if (row?.result?.status === 'completed' || row?.result?.status === 'failed') {
    console.log(JSON.stringify({ commandId: enqueued.commandId, status: row.result.status, result: row.result }, null, 2));
    process.exitCode = row.result.status === 'completed' ? 0 : 1;
    break;
  }
}
