// 用真的瀏覽器確認：更新後讀得到舊的作答紀錄；存不進去時會提醒，而且不影響作答。
// 需要 Chrome 或 Edge（可用 CHROME_BIN 指定）。題庫沒有增減時，可設定 OLD_INDEX=舊版 index.html，另外和舊版逐項比對。
const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs'), os = require('node:os'), path = require('node:path'), http = require('node:http');
const { spawn } = require('node:child_process');
const { loadBank } = require('./bank.cjs');

const CHROME = [process.env.CHROME_BIN, '/usr/bin/google-chrome', '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
  'C:/Program Files/Google/Chrome/Application/chrome.exe', 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe'].find(p => p && fs.existsSync(p));
const skip = !CHROME && !process.env.CI ? '找不到 Chrome 或 Edge' : false;
const pages = { '/new': path.join(__dirname, '../index.html'), '/old': process.env.OLD_INDEX };
const STORE = 'shehui-archipelago-v2', ROUND = 'shehui-round';

let server, chrome, profile, ws, base, seq = 0;
const waiting = new Map();
function send(method, params = {}, sessionId) {
  return new Promise((resolve, reject) => { waiting.set(++seq, { resolve, reject }); ws.send(JSON.stringify({ id: seq, method, params, sessionId })); });
}
before(async () => {
  if (skip) return;
  assert.ok(CHROME, '自動檢查環境裡沒有 Chrome');
  server = http.createServer((q, s) => {
    const file = pages[q.url];
    s.writeHead(file || q.url === '/blank' ? 200 : 404, { 'Content-Type': 'text/html; charset=utf-8' });
    s.end(file ? fs.readFileSync(file) : '');
  });
  await new Promise(r => server.listen(0, '127.0.0.1', r));
  base = 'http://127.0.0.1:' + server.address().port;
  profile = fs.mkdtempSync(path.join(os.tmpdir(), 'island-test-'));
  chrome = spawn(CHROME, ['--headless=new', '--remote-debugging-port=0', '--user-data-dir=' + profile, '--no-first-run', '--no-default-browser-check', '--window-size=390,844', ...(process.env.CI ? ['--no-sandbox'] : []), 'about:blank']);
  const url = await new Promise((resolve, reject) => {
    let err = ''; const t = setTimeout(() => reject(new Error('瀏覽器沒有啟動：' + err)), 30000);
    chrome.on('error', reject);
    chrome.stderr.on('data', d => { err += d; const m = err.match(/listening on (ws:\S+)/); if (m) { clearTimeout(t); resolve(m[1]); } });
  });
  ws = new WebSocket(url);
  await new Promise((r, j) => { ws.onopen = r; ws.onerror = j; });
  ws.onmessage = e => { const m = JSON.parse(e.data), p = waiting.get(m.id); if (!p) return; waiting.delete(m.id); m.error ? p.reject(new Error(m.error.message)) : p.resolve(m.result); };
});
after(async () => {
  if (skip) return;
  if (ws) { const gone = new Promise(r => chrome.once('exit', r)); await send('Browser.close').catch(() => {}); await gone; ws.close(); }
  server?.close();
  if (profile) fs.rmSync(profile, { recursive: true, force: true, maxRetries: 10, retryDelay: 200 });
});

// 每個測試用獨立的瀏覽器資料；外部網路（3D 引擎、字型）一律擋掉，只測題目與進度
async function open(store = {}, setup = '') {
  const { browserContextId } = await send('Target.createBrowserContext');
  const { targetId } = await send('Target.createTarget', { url: 'about:blank', browserContextId });
  const { sessionId } = await send('Target.attachToTarget', { targetId, flatten: true });
  const cdp = (m, p) => send(m, p, sessionId);
  await cdp('Page.enable'); await cdp('Network.enable'); await cdp('Network.setBlockedURLs', { urls: ['https://*'] });
  await cdp('Emulation.setDeviceMetricsOverride', { width: 390, height: 844, deviceScaleFactor: 2, mobile: true });
  const run = async expr => {
    const r = await cdp('Runtime.evaluate', { expression: '(async()=>{' + expr + '})()', awaitPromise: true, returnByValue: true });
    if (r.exceptionDetails) throw new Error(r.exceptionDetails.exception?.description || r.exceptionDetails.text);
    return r.result.value;
  };
  const until = async (expr, what) => { for (let i = 0; i < 100; i++) { if (await run('try{return !!(' + expr + ')}catch(e){return false}')) return; await new Promise(r => setTimeout(r, 100)); } throw new Error('等不到：' + what); };
  const go = async url => { await cdp('Page.navigate', { url: base + url }); await until('location.pathname===' + JSON.stringify(url) + '&&document.readyState==="complete"', url); };
  await go('/blank');
  await run('const s=' + JSON.stringify(store) + ';for(const k in s)localStorage.setItem(k,s[k]);');
  if (setup) await cdp('Page.addScriptToEvaluateOnNewDocument', { source: setup });
  return { cdp, run, until, go, close: () => send('Target.disposeBrowserContext', { browserContextId }) };
}

const bank = loadBank();
const today = Math.floor((Date.now() - new Date().getTimezoneOffset() * 60000) / 86400000);
// 舊紀錄：每 7 題取一題，其中有答錯的、今天該複習的、還沒到期的，並標記一題有疑問
function oldProgress() {
  const q = {};
  bank.filter((_, i) => i % 7 === 0).forEach((x, i) => { const ok = i % 4 !== 0; q[x.id] = [3, ok ? 2 : 1, ok ? 1 : 0, ok ? 2 : 0, today + (i % 5) - 2]; });
  return { q, diff: 'mix', n: 10, flag: { [bank[7].id]: 1 }, toured: 1, lite: true };
}
const READ = `
  const t=s=>[...document.querySelectorAll(s)].map(e=>e.textContent.trim());
  const out={progress:t('#progressText')[0],review:t('#reviewBtn')[0],hub:t('#hubChip .sub')[0],labels:t('#labels .sc'),stars:t('.mstars'),bars:[...document.querySelectorAll('.mini i')].map(e=>e.style.width)};
  document.querySelector('#hubChip').click(); document.querySelector('#hNb').click();
  out.wrong=t('#panelBody .wq'); out.store=localStorage.getItem('${STORE}'); return out;`;

test('更新後，舊紀錄的題數、錯題、複習日期都不變', { skip }, async () => {
  const st = oldProgress(), p = await open({ [STORE]: JSON.stringify(st) });
  await p.go('/new');
  const now = await p.run(READ), rec = id => st.q[id];
  const wrong = bank.filter(q => rec(q.id) && !rec(q.id)[2]), due = bank.filter(q => rec(q.id) && rec(q.id)[4] <= today);
  assert.ok(wrong.length > 100 && due.length > 100);
  assert.deepEqual([...now.wrong].sort(), wrong.map(q => q.q).sort(), '錯題本的題目');
  assert.match(now.review, new RegExp('(^|\\D)' + due.length + '(\\D|$)'), '今日複習題數');
  const saved = JSON.parse(now.store);
  assert.deepEqual(saved.q, st.q, '作答次數、對錯與複習日期');
  assert.deepEqual(saved.flag, st.flag, '標記');
  assert.equal(await p.run('return !!document.querySelector(".save-warn")'), false, '存得進去時不該出現提醒');
  if (pages['/old']) { await p.go('/old'); assert.deepEqual(await p.run(READ), now, '和舊版網頁顯示的內容'); }
  await p.close();
});

test('更新後，答到一半的測驗可以接著答', { skip }, async () => {
  const ids = bank.slice(0, 5).map(q => q.id);
  const round = { o: { scope: 'island', id: 'twh' }, head: ['臺灣史島', '測試', '', 'hist'], isl: null, diff: 'mix', ids, i: 2, res: [true, false], op: null, el: 1000, at: Date.now() };
  const p = await open({ [STORE]: JSON.stringify(oldProgress()), [ROUND]: JSON.stringify(round) });
  await p.go('/new');
  await p.until('document.querySelector("#rsGo")', '「繼續作答」');
  await p.run('document.querySelector("#rsGo").click()');
  assert.equal(await p.run('return document.querySelector("#qtext").textContent.trim()'), bank[2].q);
  await p.close();
});

test('存不進去時提醒並可匯出；不中斷作答；恢復後自動收起', { skip }, async () => {
  const st = oldProgress(), p = await open({ [STORE]: JSON.stringify(st) }, `
    const real=Storage.prototype.setItem; window.__full=true;
    Storage.prototype.setItem=function(k,v){ if(window.__full) throw new DOMException('full','QuotaExceededError'); return real.call(this,k,v); };
    const make=URL.createObjectURL; URL.createObjectURL=b=>{ window.__blob=b; return make.call(URL,b); };`);
  await p.go('/new');
  const shown = 'return !!document.querySelector(".save-warn:not([hidden])")';
  // 網站開啟時會先存一次設定，所以不用等到作答就能發現存不進去
  assert.equal(await p.run(shown), true, '一開啟就要提醒');
  await p.run('document.querySelector("#reviewBtn").click(); document.querySelector(".opt").click();');
  assert.equal(await p.run(shown), true, '作答時仍要看得到提醒');
  const before = await p.run('return document.querySelector("#qtext").textContent');
  const backup = await p.run('document.querySelector("#swDl").click(); return JSON.parse(await window.__blob.text())');
  const answered = Object.keys(st.q).filter(id => backup.q[id][0] === 4);
  assert.equal(answered.length, 1, '備份要包含剛才沒存進去的作答');
  assert.equal(await p.run('return document.querySelector("#qtext").textContent'), before, '匯出不能離開目前的題目');
  await p.run('window.__full=false; document.querySelector("#nextBtn").click(); document.querySelector(".opt").click();');
  assert.equal(await p.run(shown), false, '存得進去後要自動收起');
  assert.equal(await p.run(`return JSON.parse(localStorage.getItem('${STORE}')).q['${answered[0]}'][0]`), 4, '先前沒存到的也一併存回');
  await p.run('window.__full=true; document.querySelector("#nextBtn").click(); document.querySelector(".opt").click(); document.querySelector("#swOff").click();');
  await p.run('document.querySelector("#nextBtn").click(); document.querySelector(".opt").click();');
  assert.equal(await p.run(shown), false, '按「先不用」後不再打擾');
  await p.close();
});
