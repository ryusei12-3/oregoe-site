// 公開する前の点検。アプリ（おれ声）が読むファイルと、ページの作りを見る
import fs from 'node:fs';

let bad = 0;
const check = (ok, name) => {
  if (!ok) bad++;
  console.log(`${ok ? '✅' : '❌'} ${name}`);
};
const json = (file) => {
  try {
    return JSON.parse(fs.readFileSync(file, 'utf8'));
  } catch (e) {
    check(false, `${file}: 読めない（${e.message}）`);
    return null;
  }
};

// notices.json … カンマ1つの間違いで、アプリの「お知らせ」全体が読めなくなる
const rows = json('notices.json')?.notices;
check(Array.isArray(rows), 'notices.json: "notices" の一覧がある');
for (const r of Array.isArray(rows) ? rows : []) {
  const name = `notices.json「${r.title}」`;
  check(/^[\w.-]+$/.test(r.id ?? '') && rows.filter((x) => x.id === r.id).length === 1, `${name}: id がある・重ならない`);
  check(/^\d{4}-\d\d-\d\d$/.test(r.date ?? '') && !Number.isNaN(Date.parse(r.date)), `${name}: 日付の形`);
  check(typeof r.title === 'string' && !/\n/.test(r.title) && [...r.title].length <= 40, `${name}: 題は40字まで・改行なし`);
  check(typeof r.body === 'string' && r.body !== '' && [...r.body].length <= 600, `${name}: 本文は600字まで`);
  check(r.kind === undefined || ['update', 'gacha', 'event', 'apology'].includes(r.kind), `${name}: 種類`);
  check(r.image === undefined || fs.existsSync(r.image.replace('https://ryusei12-3.github.io/oregoe-site/', '')), `${name}: 絵がある`);
}

// update.json … required は閉じられない小窓を出すので、ここでは通さない（出すときは、この行を一緒に直す）
const update = json('update.json');
check(['none', 'notice'].includes(update?.level), 'update.json: level は none か notice');
check(/^\d+\.\d+\.\d+$/.test(update?.minVersion ?? ''), 'update.json: minVersion の形');

// ページ … 題・字の種類・中のリンク先
for (const f of ['index.html', 'support.html', 'privacy-policy.html', 'tokushoho.html']) {
  if (!fs.existsSync(f)) {
    check(false, `${f}: 無い`);
    continue;
  }
  const html = fs.readFileSync(f, 'utf8');
  check(/<title>[^<]+<\/title>/.test(html) && /charset="?utf-8/i.test(html) && /<\/html>\s*$/.test(html), `${f}: 題・字の種類・終わりがある`);
  const lost = [...html.matchAll(/(?:href|src)="([^"#:]+)(?:#[^"]*)?"/g)].map((m) => m[1]).filter((x) => x !== './' && !fs.existsSync(x));
  check(lost.length === 0, `${f}: 中のリンク先がある${lost.length ? `（無い: ${lost.join('・')}）` : ''}`);
}

console.log(bad ? `\n直すところ ${bad}か所` : '\n直すところなし');
process.exit(bad ? 1 : 0);
