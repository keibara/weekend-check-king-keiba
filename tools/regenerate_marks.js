// 予想印3パターン再生成（たかし承認 2026-12-26）。current_week_data.js の印を同じ計算で更新する。
// 軸明確（★4以上かつ🔥2以下）5頭／混戦（★2以下または🔥4以上）7頭／標準6頭。
// 実際の印数＝min(パターン頭数, 出走頭数別上限[8以下5/9-12:6/13以上7], 有効評価頭数)。
// ◎○▲は上位3頭、以降△。取消・除外、能力HOLD、地方参考のみは対象外。穴・消しは維持。
// 貴史の注目馬「注」は CW.attentionMarks（出走キー単位）で別管理し、自動印に影響しない。
// 使い方: node tools/regenerate_marks.js [current_week_data.js のパス]
const fs = require('fs');
const path = process.argv[2] || 'current_week_data.js';
const src = fs.readFileSync(path, 'utf8');
const CW = eval(src.replace(/^const CURRENT_WEEK=/, '(').replace(/;?\s*$/, ')'));

const trustUpset = (t, cov) => {
  const gap = t[0] - t[1], top4 = t[0] - t[Math.min(3, t.length - 1)], spread = t[0] - t[t.length - 1];
  const trust = Math.round(100 * cov * (0.25 + 0.75 * gap / (gap + 5)) * 10) / 10;
  const upset = Math.round(100 * (0.4 * 5 / (5 + gap) + 0.4 * 10 / (10 + top4) + 0.2 * 20 / (20 + spread)) * 10) / 10;
  const flames = upset < 55 ? 1 : upset < 65 ? 2 : upset < 75 ? 3 : upset < 85 ? 4 : 5;
  return { trust, upset, flames, stars: Math.min(5, Math.max(1, Math.floor(trust / 20) + 1)) };
};
const pattern = (stars, flames) =>
  stars >= 4 && flames <= 2 ? { name: '軸明確', count: 5 } :
  stars <= 2 || flames >= 4 ? { name: '混戦', count: 7 } : { name: '標準', count: 6 };
const fieldCap = n => n <= 8 ? 5 : n <= 12 ? 6 : 7;
const keep = m => ['消', '消し', '穴'].includes(m) ? m : '―';

CW.markRule = {
  approvedAt: '2026-12-26', approvedBy: 'たかし',
  patterns: { '軸明確': '信頼度★4以上かつ波乱度🔥2以下 → 5頭', '混戦': '信頼度★2以下または波乱度🔥4以上 → 7頭', '標準': '上記以外 → 6頭' },
  fieldCap: { '8頭以下': 5, '9〜12頭': 6, '13頭以上': 7 },
  actual: 'min(パターン頭数, 出走頭数別上限, 有効評価頭数)',
  marks: '◎○▲は上位3頭、以降は△。穴・消しは既存承認条件を維持',
  excluded: '取消・除外、能力HOLD、地方参考のみの馬は自動予想印の対象外',
  newcomer: '専用評価の順位・信頼度・波乱度を使用。障害は別管理',
  attention: '貴史の注目馬「注」は本人指定のみ・出走キー単位・通常印と独立。評価点・順位・印上限・買い目に影響なし。未指定・翌週へ自動付与なし',
  timing: '市場前生成と09:00/11:30/14:00の市場・馬場更新で同じ計算。未発走・締切前のみ、固定済み上書き禁止',
};
if (!CW.attentionMarks) CW.attentionMarks = {};

let totals = {}, patterns = {};
for (const r of CW.races) {
  if (r.raceType === 'obstacle') { r.markPattern = null; continue; }
  const debut = r.raceType === 'newcomer';
  const scoreOf = h => debut ? (h.op.newcomer?.grandTotal ?? h.op.newcomer?.total ?? null) : h.scores[4];
  const ranked = r.horses.filter(h => !h.status && Number.isFinite(scoreOf(h)))
    .sort((a, b) => scoreOf(b) - scoreOf(a) || (debut ? 0 : (b.scores[0] || 0) - (a.scores[0] || 0)) || a.slot - b.slot);
  const q = ranked.length >= 2 ? trustUpset(ranked.map(scoreOf), ranked.length / r.horses.length) : { stars: 3, flames: 3 };
  const pat = pattern(q.stars, q.flames);
  const active = r.horses.filter(h => !h.status).length;
  const n = Math.min(pat.count, fieldCap(active), ranked.length);
  const marks = ['◎', '○', '▲'];
  ranked.forEach((h, i) => {
    h.mark = i < n ? (marks[i] || '△') : keep(h.mark);
    if (debut && h.op.newcomer) { h.op.newcomer.mark = h.mark; h.op.newcomer.rank = i + 1; }
    if (!debut) h.op.preMarketRank = i + 1;
  });
  r.horses.forEach(h => {
    if (!ranked.includes(h)) { h.mark = keep(h.mark); if (debut && h.op.newcomer) h.op.newcomer.mark = h.mark; }
  });
  r.markPattern = { pattern: pat.name, patternCount: pat.count, fieldCap: fieldCap(active),
    activeField: active, effective: ranked.length, markCount: n, stars: q.stars, flames: q.flames };
  totals[r.raceType] = (totals[r.raceType] || 0) + n;
  patterns[pat.name] = (patterns[pat.name] || 0) + 1;
}
if (!CW.version.includes('印3パターン')) CW.version += '・予想印3パターン＋注印';
fs.writeFileSync(path, 'const CURRENT_WEEK=' + JSON.stringify(CW) + ';\n');
console.log(JSON.stringify({ totals, patterns, attention: Object.keys(CW.attentionMarks).length }));
