// 從發布檔 index.html 取出完整題庫（學生實際拿到的版本），供檢查使用
const fs = require('node:fs'), path = require('node:path'), vm = require('node:vm'), crypto = require('node:crypto');

function loadBank(file = path.join(__dirname, '../index.html')) {
  const html = fs.readFileSync(file, 'utf8');
  const data = html.split('<script>\n').find(s => s.includes('root.buildBank=buildBank'));
  // 兩種航線題的題號由 app.js 產生，直接取用原程式，避免另寫一份而不同步
  const routes = [/^BANK\._lk=\[\];.*$/m, /^BANK\._cx=\[\];.*$/m].map(r => html.match(r)?.[0]);
  if (!data || routes.some(r => !r)) throw new Error('在 index.html 找不到題庫程式');
  const win = {}; win.window = win;
  const ctx = vm.createContext(win);
  vm.runInContext(data.split('\n</script>')[0], ctx);
  // 轉成一般物件，才能用 deepEqual 比對
  return JSON.parse(vm.runInContext('var BANK=buildBank(HAND,GEN,PERIODS);' + routes.join('\n') + '\nJSON.stringify([].concat(...Object.values(BANK)))', ctx));
}

const sign = q => crypto.createHash('sha1').update(JSON.stringify([q.q, q.c, q.ctx || '', q.fig || ''])).digest('hex').slice(0, 10);
const idsOf = bank => Object.fromEntries(bank.map(q => [q.id, sign(q)]));

// 比對鎖定的題號與現在的題號。
// moved：原本的題目跑到別的題號，學生的舊紀錄會對到別的題目；removed：題號不見了；
// changed：同一題號的文字改了（改錯字或改寫）；added：新題
function compareIds(locked, now) {
  const where = new Map();
  for (const [id, s] of Object.entries(now)) if (locked[id] !== s) where.set(s, id);
  const r = { moved: [], removed: [], changed: [], added: Object.keys(now).filter(id => !Object.hasOwn(locked, id)) };
  for (const [id, s] of Object.entries(locked)) {
    if (now[id] === s) continue;
    if (where.has(s)) r.moved.push([id, where.get(s)]);
    else if (!Object.hasOwn(now, id)) r.removed.push(id);
    else r.changed.push(id);
  }
  return r;
}
module.exports = { loadBank, idsOf, compareIds };
