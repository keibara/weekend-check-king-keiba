// 市場時刻一元検証 v5.5（Python版 market_time.py と同一判定）。
// 日付・原票時刻・取得時刻・発走時刻・締切・取消反映時刻・同時点証跡を
// 単一処理で検証する。欠測/逆転/発走後/前日オッズ/取消未反映はすべてHOLD。
// 推測補完禁止。公開経路（市場表示・詳細表示等）は本関数を通すこと。
function mtParse(s){
  if(!s||typeof s!=='string'||!/T.*(?:Z|[+-][0-9]{2}:[0-9]{2})$/.test(s))return null;
  const t=Date.parse(s);return Number.isFinite(t)?t:null;
}
function mtJstDate(t){
  if(t==null)return null;
  return new Date(t+9*3600*1000).toISOString().slice(0,10);
}
function mtDateOf(raw){
  if(!raw||typeof raw!=='string')return null;
  const t=mtParse(raw);if(t!=null)return mtJstDate(t);
  return /^\d{4}-\d{2}-\d{2}$/.test(raw)?raw:null;
}
// race: {raceId,raceDate,startAt,cutoffAt,capturedAt/fetchedAt（取得時刻・必須）,
//        sourceAt（原票情報時刻・必須、取得時刻で代用禁止）,oddsDate（情報日・追加照合）,
//        windowStart,windowEnd,snapshotId,horses:[{name,status,oddsAsOf,oddsStartAt,
//        oddsSnapshotId,scratchNotifiedAt,scratchReflectedSnapshotId}]}
// 戻り値 {ok,reason}
function validateMarketTime(race){
  const no=reason=>({ok:false,reason});
  const horses=race.horses||[];
  if(!race.raceId)return no('レースIDなし');
  const start=mtParse(race.startAt);if(start==null)return no('公式発走時刻なし/不正/TZなし');
  const cutoff=mtParse(race.cutoffAt);if(cutoff==null)return no('締切時刻なし/不正/TZなし');
  const captured=mtParse(race.capturedAt||race.fetchedAt);if(captured==null)return no('取得時刻なし/不正/TZなし');
  if(!race.snapshotId)return no('snapshotId欠落（必須証跡）');
  if(cutoff>start)return no('時刻逆転（締切時刻が発走時刻より後）');
  if(captured>=start)return no('取得時刻が発走時刻以降');
  if(captured>cutoff)return no('取得時刻が締切時刻以降');
  const raceDate=race.raceDate||mtJstDate(start);
  if(mtJstDate(start)!==raceDate)return no('対象開催日と発走日（JST）が不一致');
  if(mtJstDate(captured)!==raceDate)return no('対象開催日とオッズ取得日（JST）が不一致（前日オッズ不使用）');
  // 原票情報時刻は必須。取得時刻で代用禁止。欠測・日付のみ・不正・TZなしはHOLD。
  const source=mtParse(race.sourceAt);
  if(source==null)return no('原票情報時刻なし/不正/TZなし（取得時刻で代用不可）');
  if(mtJstDate(source)!==raceDate)return no('対象開催日とオッズ情報日（JST）が不一致（前日オッズ不使用）');
  if(source>captured)return no('時刻逆転（原票時刻が取得時刻より後）');
  if(source>=start)return no('原票時刻が発走時刻以降');
  if(source>cutoff)return no('原票時刻が締切時刻以降');
  if(race.oddsDate&&mtDateOf(race.oddsDate)!==raceDate)
    return no('対象開催日とオッズ情報日（JST）が不一致（前日オッズ不使用）');
  if(race.windowStart||race.windowEnd){
    const ws=mtParse(race.windowStart),we=mtParse(race.windowEnd);
    if(ws==null||we==null)return no('取得窓時刻なし/不正/TZなし');
    if(ws>we)return no('時刻逆転（取得窓の開始が終了より後）');
    if(we>=start)return no('取得窓終了が発走時刻以降');
    if(captured<ws||captured>we)return no('取得時刻が取得窓の範囲外（時刻逆転/証跡不一致）');
    if(mtJstDate(ws)!==raceDate||mtJstDate(we)!==raceDate)return no('対象開催日と取得窓日（JST）が不一致（前日オッズ不使用）');
  }
  const notifiedList=horses.filter(h=>h.status==='取消'||h.status==='除外')
    .map(h=>mtParse(h.scratchNotifiedAt));
  for(const h of horses){
    const raw=h.oddsAsOf||h.oddsDate;
    if(raw){
      if(mtDateOf(raw)!==raceDate)return no('対象開催日とオッズ情報日（JST）が不一致 '+(h.name||''));
      const od=mtParse(raw);
      if(od!=null&&notifiedList.some(n=>n!=null&&od<=n))
        return no('馬別原票情報時刻が取消通知時刻以前（取消未反映） '+(h.name||''));
      if(od!=null){
        if(od>captured)return no('時刻逆転（原票時刻が取得時刻より後） '+(h.name||''));
        if(od>=start)return no('原票時刻が発走時刻以降 '+(h.name||''));
      }
    }
    if(h.status==='出走'){
      if(!h.oddsSnapshotId||h.oddsSnapshotId!==race.snapshotId)return no('取消後同一スナップショットでないオッズ混在');
      if(h.oddsStartAt!==race.startAt)return no('異なる発走時刻のオッズ混在');
    }
    if(h.status==='取消'||h.status==='除外'){
      const notified=mtParse(h.scratchNotifiedAt);
      if(notified==null)return no('取消時刻/反映証跡不明 '+(h.name||''));
      if(!h.scratchReflectedSnapshotId||h.scratchReflectedSnapshotId!==race.snapshotId)return no('取消反映証跡不明 '+(h.name||''));
      if(source<=notified)return no('原票情報時刻が取消通知時刻以前（取消未反映） '+(h.name||''));
      if(captured<=notified)return no('取得時刻が取消通知時刻以前（取消未反映） '+(h.name||''));
      if(notified>=start)return no('取消通知時刻が発走時刻以降 '+(h.name||''));
    }
  }
  return {ok:true,reason:''};
}
