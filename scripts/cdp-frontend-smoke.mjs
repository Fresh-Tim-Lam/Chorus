/** 前端实机 smoke：通过 CDP 在已打开的 Chorus 页面输入消息并读取结果。 */
const ENDPOINT = process.env.CHORUS_CDP ?? 'http://127.0.0.1:9222';
const MESSAGE = process.argv[2] ?? '请只回复 OK';

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
const targets = await fetch(`${ENDPOINT}/json/list`).then((response) => response.json());
const page = targets.find((target) => target.type === 'page' && target.url.includes('127.0.0.1:5178'));
if (!page) throw new Error('Chorus page target not found');

const socket = new WebSocket(page.webSocketDebuggerUrl);
await new Promise((resolve, reject) => { socket.onopen = resolve; socket.onerror = reject; });
let seq = 0;
const pending = new Map();
socket.onmessage = (event) => {
  const message = JSON.parse(String(event.data));
  if (message.id && pending.has(message.id)) { pending.get(message.id)(message); pending.delete(message.id); }
};
const send = (method, params = {}) => new Promise((resolve) => {
  const id = ++seq; pending.set(id, resolve); socket.send(JSON.stringify({ id, method, params }));
});
const evaluate = async (expression) => {
  const response = await send('Runtime.evaluate', { expression, returnByValue: true, awaitPromise: true });
  if (response.result?.exceptionDetails) throw new Error(response.result.exceptionDetails.text);
  return response.result?.result?.value;
};

const selectors = await evaluate(`Array.from(document.querySelectorAll('textarea,input,button')).map(e=>({tag:e.tagName,testid:e.dataset.testid,placeholder:e.placeholder,text:(e.textContent||'').trim().slice(0,40)})).filter(x=>x.testid||x.placeholder||x.text)`);
const inputSelector = ['[data-testid="lead-composer-input"]', '[data-testid="session-input"]']
  .find((selector) => selectors.some((element) => element.testid === selector.match(/data-testid="([^"]+)"/)?.[1]));
if (!inputSelector) throw new Error(`composer not found: ${JSON.stringify(selectors)}`);
const sendSelector = inputSelector.includes('lead') ? '[data-testid="lead-composer-send"]' : '[data-testid="session-send"]';

await evaluate(`(()=>{const el=document.querySelector(${JSON.stringify(inputSelector)}); el.focus(); el.value=${JSON.stringify(MESSAGE)}; el.dispatchEvent(new Event('input',{bubbles:true})); return el.value})()`);
await evaluate(`(()=>{const b=document.querySelector(${JSON.stringify(sendSelector)}); if(!b) return false; b.click(); return true})()`);
await sleep(20000);
const bodyText = await evaluate(`document.body.innerText.slice(-3000)`);
console.log(JSON.stringify({ inputSelector, sendSelector, message: MESSAGE, bodyTail: bodyText }, null, 2));
socket.close();
