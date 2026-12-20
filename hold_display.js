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
// HQ: 12/20 たかし指示・対象1頭の参考能力復旧（正式固定データは不変）。
// MUSE_ABILITY_RECOVERY_20261219_v2.zip SHA256 9c6f86dea05286abd66dc9db474d69f5d8401e1074cbc1bc29d9986f60893ab6
function applyOceanRecovery(r) {
  if(r.id!=='202606050611')return;
  const h=r.horses.find(h=>h.horseId==='2021106766');
  if(!h||h.status||h.basic?.preMarket!=null||h.basic?.classBase!==92||h.basic?.condition!==0||h.basic?.reviewUsed!=null)return;
  // 同一走ID・実走順・保存指数を照合。推測補完しない。
  const runs=['202606010111','202506050311','202508040412'].map((id,i)=>({id:'2021106766-'+id,order:i+1,index:[91,90,97][i]}));
  if(typeof RUN_INFO==='undefined'||!runs.every(q=>h.runs.some(t=>t.runId===q.id&&t.actualOrder===q.order)&&RUN_INFO[q.id]?.[0]===q.index))return;
  // 既存I1a、3:2:1、転向補正なし。納品候補の表示精度0.01に合わせる。
  const weighted=(91*3+90*2+97)/6, ability=Math.round((92+(weighted-92)*0.5)*100)/100;
  const eligible=r.horses.filter(x=>!x.status);
  if(eligible.some(x=>x!==h&&!Number.isFinite(x.basic?.preMarket)))return;
  h.recoveryCandidate={ability,weighted,source:'能力復旧v2・原典指数は独立検証未完了'};
  r.recoveryReference=true;
  h.basic={...h.basic,ability,preMarket:ability};
  h.scores=[ability,0,null,null,ability];
  const ranked=eligible.slice().sort((a,b)=>b.basic.preMarket-a.basic.preMarket||a.slot-b.slot);
  ranked.forEach((x,i)=>{x.basic={...x.basic,preRank:i+1}});
}

function applyMarketHoldDisplay() {
  for (const r of pre) {
    if (!marketHold(r)) continue;
    applyOceanRecovery(r);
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


// 市場の算術参考試算（証跡HOLDとは独立）。元スコア/順位/印は一切書き換えない。
function marketReferenceTrial(r){
  if(!marketHold(r)||typeof MARKET_EVIDENCE==='undefined')return null;
  const e=MARKET_EVIDENCE[r.id],active=r.horses.filter(h=>!h.status),n=active.length,o=e?.horses;
  if(!e||!['20261220_1130','20261220_1400'].includes(e.captureId)||!o||!n||Object.keys(o).length!==n||
    !active.every(h=>Number.isFinite(o[h.horseId]?.odds)&&o[h.horseId].odds>=1&&Number.isInteger(o[h.horseId].popularity)&&o[h.horseId].popularity>=1&&o[h.horseId].popularity<=n))return null;
  const sum=active.reduce((a,h)=>a+1/o[h.horseId].odds,0),round=v=>Math.round(v*10000)/10000;
  const rows=active.map(h=>{
    const q=o[h.horseId],p=(1/q.odds)/sum,point=round(Math.min(1,Math.max(0,(n*p-1)/2))),pre=h.basic?.preMarket;
    return {id:h.horseId,no:h.no,name:h.name,odds:q.odds,pop:q.popularity,point,pre:Number.isFinite(pre)?pre:null,total:Number.isFinite(pre)?round(pre+point):null,rank:null,mark:'―'};
  }).sort((a,b)=>(b.total??-Infinity)-(a.total??-Infinity)||a.no-b.no);
  let last=null,rank=0;rows.forEach((q,i)=>{if(q.total==null)return;if(q.total!==last)rank=i+1;last=q.total;q.rank=rank;q.mark=rank===1?'◎':rank===2?'○':rank===3?'▲':rank<=6?'△':'―'});
  return {capture:e.captureId==='20261220_1400'?'14:00':'11:30',rows};
}
function marketReferenceHorse(r,h){return marketReferenceTrial(r)?.rows.find(q=>q.id===h.horseId)||null;}
