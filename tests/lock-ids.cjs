// 題號檢查。學生的作答紀錄用題號保存，所以舊題號不能換成別的題目。
//   node tests/lock-ids.cjs                             只檢查
//   node tests/lock-ids.cjs --update                    加了新題或改寫文字後，更新 question-ids.json
//   node tests/lock-ids.cjs --update --accept-removed   確定要停用題目時才用
const fs = require('node:fs'), path = require('node:path');
const { loadBank, idsOf, compareIds } = require('./bank.cjs');
const FILE = path.join(__dirname, 'question-ids.json');
const update = process.argv.includes('--update'), acceptRemoved = process.argv.includes('--accept-removed');

const bank = loadBank(), now = idsOf(bank), text = new Map(bank.map(q => [q.id, q.q]));
const r = compareIds(JSON.parse(fs.readFileSync(FILE, 'utf8')), now);
const show = (title, list, line) => { if (list.length) console.log(title + '：' + list.length + ' 題\n' + list.slice(0, 20).map(x => '  ' + line(x)).join('\n') + (list.length > 20 ? '\n  …' : '')); };
show('題號移位（不允許）', r.moved, ([a, b]) => a + ' 的題目跑到 ' + b);
show('題號消失', r.removed, id => id);
show('題號相同、文字有改（請確認仍是同一個考點）', r.changed, id => id + ' ' + text.get(id));
show('新題', r.added, id => id + ' ' + text.get(id));

let error = '';
if (r.moved.length) error = '舊題號換成了別的題目。新資料請放在該章最後面的新表，不要插進舊表，也不要刪除舊的列。';
else if (r.removed.length && !(update && acceptRemoved)) error = '有題號消失。確定要停用時，請執行 node tests/lock-ids.cjs --update --accept-removed';
else if (r.added.length && !update) error = '有新題還沒登記，請執行 node tests/lock-ids.cjs --update';
if (error) { console.error('\n未通過：' + error); process.exit(1); }
if (update) { fs.writeFileSync(FILE, JSON.stringify(now, null, 0).replace(/,/g, ',\n') + '\n'); console.log('已更新 question-ids.json，共 ' + bank.length + ' 題'); }
else console.log('題號檢查通過，共 ' + bank.length + ' 題');
