// v5.6 HOLD時表示処理（隔離環境）
// 市場評価HOLD（証跡不足等）のレースは、固定済み市場前データから
// 市場前総合点・市場前順位・市場前参考印を表示する。
// 市場反映後の総合点・順位・印・信頼度・波乱度・買い目を混在させない。
// HOLD判定は公開証跡候補（market_evidence_candidate.js）の
// evidenceStatus/holdReason を正とする。推測補完はしない。
// 12/20 independently audited 11:30 scope; 14:00 snapshot is a subset.
const HOLD_20261220 = new Set(["202606050607", "202606050608", "202606050609", "202606050610", "202606050611", "202606050612", "202607040606", "202607040607", "202607040608", "202607040609", "202607040610", "202607040611", "202607040612", "202609050607", "202609050608", "202609050609", "202609050610", "202609050611", "202609050612"]);
const marketHoldReason = r => {
  if (!r || !HOLD_20261220.has(r.id)) return null;
  return '原票時刻・個別取得時刻・締切証跡不足（再検証承認待ち）';
};
const marketHold = r => marketHoldReason(r) != null;

// initializeWeekend 内、applyBasicInfo 後・freeze 前に呼ばれる。
// HOLDレースの馬表示値を市場前へ差し替える（市場点は表示しない）。
function applyMarketHoldDisplay() {
  for (const r of pre) {
    if (!marketHold(r)) continue;
    r.marketHold = true;
    r.marketHoldReason = marketHoldReason(r);
    for (const h of r.horses) {
      const b = h.basic || {};
      const preTotal = b.preMarket ?? null;
      const preRank = b.preRank ?? null;
      h.scores = [h.scores[0], h.scores[1], h.scores[2], null,
                  h.status ? null : preTotal];
      h.mark = h.status ? '―'
        : preRank === 1 ? '◎' : preRank === 2 ? '○' : preRank === 3 ? '▲'
        : (preRank >= 4 && preRank <= 6) ? '△' : '―';
      h.displayRank = h.status ? null : preRank;
      h.displayTotal = h.status ? null : preTotal;
    }
  }
}

