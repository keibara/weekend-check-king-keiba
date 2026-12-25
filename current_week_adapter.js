// Shared CURRENT adapter. No old score lookup, no post-event inputs to forecast.
const historicalPre=pre;
const CW=CURRENT_WEEK;window.kingCurrentWeekActive=true;
const cwSigned=x=>Number.isFinite(x)?'<span class='+ (x>0?'pos':x<0?'neg':'zero')+'>'+(x>0?'+':'')+Number(x.toFixed(2))+'</span>':'<span class=miss>―</span>';
const cwHold0='<span class="zero hold0" title="保留のため保（0）表示・計算は0（確認済み0と区別、理由は内訳）">保（0）</span>';
const cwScoreCell=(h,i)=>h.op&&((i===1&&h.op.conditionHoldZero)||(i===2&&h.op.reviewHoldZero))?cwHold0:cwSigned(h.scores[i]);
pre=CW.races;
days.splice(0,days.length,...CW.days);venues.splice(0,venues.length,...CW.venues);
meetings.splice(0,meetings.length,...days.flatMap(date=>venues.map(venue=>({date,venue,天候:null,芝:null,ダート:null,クッション値:null,芝含水率:null,ダート含水率:null,時計傾向:null,脚質傾向:null,内外の有利不利:null,出走取消:'取得時点変更なし（以後未確認）',騎手変更:'取得時点変更なし（以後未確認）',更新時刻:CW.version}))));
for(const q of CW.meetingUpdates||[]){const m=meetings.find(m=>m.date===q.date&&m.venue===q.venue);if(m)Object.assign(m,q.values,{更新時刻:q.observedAt});}
win5Sets.splice(0,win5Sets.length,...days.map(date=>CW.win5.find(x=>x.date===date)||({date,ids:[null,null,null,null,null],notice:'WIN5対象5競走の公式登録待ち。未確認の組合せを生成しません。',source:'https://www.jra.go.jp/keiba/'})));
win5Selected.clear();w5Restore();
day=0;v=0;race=0;heads[4]='部分総合';
// Use exact current week source records only.
const cwReviewLink=reviewLinkInfo;
reviewLinkInfo=function(r,h){
 if(!r.currentWeek)return cwReviewLink(r,h);
 const t=h.runs.find(x=>x.runId===h.op.reviewRun);
 return {eligible:Number.isFinite(h.op.previousReview)&&t?[{t,v:{created:null,grade:null}}]:[],outside:[],wrong:[]};
};
const cwPace=paceFor;
paceFor=function(r){return r.currentWeek?r.paceData:cwPace(r)};
const cwCourse=paceCourse;
paceCourse=function(r){
 if(!r.currentWeek)return cwCourse(r);
 return '<div class=pace-course><b>'+esc(r.courseData.state||'コース未接続')+'</b>'+r.courseData.shape.map(x=>'<p>'+esc(x['回り区分'])+'｜直線 '+esc(x['公式直線距離_A(m)']||'―')+'m（A値）｜高低差 '+esc(x['公式高低差(m)']||'―')+'m<br>'+esc(x['坂・起伏公式']||'')+'<br>'+esc(x['使用コース(開催日接続)']||'')+'</p>').join('')+'</div>';
};
const cwPaceBlock=paceBlock;
paceBlock=function(r,i){return r.currentWeek&&r.raceType==='obstacle'?'<p class=sub>障害：展開評価対象外</p>':cwPaceBlock(r,i)};
const cwEvidence=evidenceSummary;
evidenceSummary=function(r){if(!r.currentWeek)return cwEvidence(r);return '<p class=sub>'+(r.approvedOutput?'承認済み運用評価。正式認定値とは別。':'運用点は取得済み項目の部分合計。回顧は監査済み部分点＋保留は保（0）で0計算、条件保留も保（0）、市場は保留（順位・印は市場前運用総合）。')+' 特徴バッジは無配点・方向未認定。調教のみ参考点を条件内に含みます。</p>'};
const cwSDTable=scoreDetailTable;
scoreDetailTable=function(r,h){
 if(!r.currentWeek)return cwSDTable(r,h);
 const debut=isDebut(r),keys=debut?['d0','d1','d2','d3','total','mark']:['ability','condition','review','market','total','mark'];
 const labels=debut?[...debutHeads,'総合力','印']:[...heads,'印'];
 const d=debutView(r,h);const vals=debut?[...d.parts,d.total,d.mark]:[...h.scores,h.mark];
 const cell=(x,i)=>!debut&&((i===1&&h.op.conditionHoldZero)||(i===2&&h.op.reviewHoldZero))?'保（0）':i===5?x:i===0||i===4?sdRaw(x):sdSigned(x);
 return '<table class="dt-eval sd-table"><tr>'+labels.map((l,i)=>'<th>'+sdButton(keys[i],esc(l),l)+'</th>').join('')+'</tr><tr>'+vals.map((x,i)=>'<td>'+sdButton(keys[i],esc(cell(x,i)),labels[i])+'</td>').join('')+'</tr></table>'+(h.op.marketEvidence?'<div class=sd-odds-strip>単勝 '+esc(h.op.marketEvidence.odds)+'倍／'+esc(h.op.marketEvidence.popularity)+'人気｜'+esc(h.op.marketEvidence.observedAt)+'</div>':'')+'<div class=sd-panel id=score-detail-panel hidden></div>';
};
const cwA=sdAbility,cwC=sdCondition,cwR=sdReview,cwM=sdMarket,cwT=sdTotal,cwMark=sdMark,cwN=sdNewGroup;
sdAbility=function(h){return h.op?sdRow('能力点',esc(sdRaw(h.scores[0])),h.op.abilityReason||'未算出')+sdRow('採用走',esc(h.op.abilityRuns??'―'))+h.runs.map(t=>sdRow(t.actualOrder+'走前',esc(sdRaw(t.index)),t.indexState)).join(''):cwA(h)};
sdCondition=function(r,h){if(!r.currentWeek)return cwC(r,h);const hz=h.op.conditionHoldZero;return sdRow('C1部分原点',esc(hz?'保（0）':sdSigned(h.op.conditionRaw)),hz?'条件保留のため保（0）表示・計算は0（確認済み0と区別）':'')+sdRow('運用条件',esc(hz?'保（0）':sdSigned(h.scores[1])),'原点×0.25'+(hz?'／保（0）は0で計算':''))+h.op.conditionItems.map(x=>{const ih=x.raw==null&&String(x.state).startsWith('HOLD');return sdRow(x.item+(x.item==='調教'?'（参考）':''),esc(ih?'保（0）':sdSigned(x.raw==null?null:Number(x.raw))),x.state+'｜'+(x.evidence||'')+(ih?'｜保留のため保（0）・計算0':''))}).join('')+sdNote('調教参考点は条件内に一度のみ加算。条件保留は保（0）表示・計算0（対象外・無配点・参考のみ非選択は保（0）にしない）。展開は無配点、コースは既存配点。')};
sdReview=function(h){if(!h.op)return cwR(h);const hz=h.op.reviewHoldZero,un=h.scores[2]==null&&!hz;return sdRow(hz?'回顧保（0）':un?'回顧（未回顧）':h.op.reviewPartial?'回顧部分点':'回顧合成',esc(hz?'保（0）':sdSigned(h.scores[2])),h.op.reviewSynthesisState||'合成根拠未登録')+sdRow(hz?'前走回顧（保留）':'前走回顧（監査済み）',esc(hz?'保（0）':sdSigned(h.op.previousReview)),h.op.reviewState||'未登録')+sdNote('合成は前走60%・2走前30%・3走前10%、確認済み走のみ重みどおり加算（換算×0.375）。回顧保留は保（0）表示・計算0（確認済み0と区別、重み繰り上げなし）。未回顧は保留と区別し点なし。')};
sdMarket=function(r,h){return r.currentWeek?sdRow('市場',esc(sdSigned(h.scores[3])),h.op.marketEvidence?'原票取得 '+h.op.marketEvidence.observedAt:'発走前市場登録待ち'):cwM(r,h)};
sdTotal=function(r,h){return r.currentWeek?sdRow('運用総合（市場前）',esc(sdRaw(h.scores[4])),'能力＋条件＋回顧（保留は保（0）で0計算）')+sdNote('正式総合・順位・印未認定。保（0）は確認済み0と表示区別し、保留理由は内訳に明記。未回顧・市場は点なし。'):cwT(r,h)};
sdMark=function(r,h){return r.currentWeek?sdNote(r.approvedOutput?'運用印 '+h.mark+'（正式認定とは別）':'正式な順位・印の接続待ち。'):cwMark(r,h)};
sdNewGroup=function(r,h,j){return r.currentWeek?(h.op.newcomer?sdRow(debutHeads[j],esc(sdRaw(h.op.newcomer.parts[j])),'承認済み専用評価'):sdNote(h.op.newcomerState||'新馬専用評価の登録待ち。通常戦の点数を使用しません。')):cwN(r,h,j)};
const cwHorseResult=integratedHorseResult;
integratedHorseResult=function(r,h){if(!r.currentWeek)return cwHorseResult(r,h);const prov=h.provisionalBadges||[];const provText=prov.map(b=>b.label+'（暫定・薄色）支持'+b.hit_count+'/'+b.sample_count+'走｜過去走 '+(b.source_past_rx||[]).join('・')+'｜'+b.rule).join('／');return '<details class=evidence-summary><summary>特徴バッジ・血統</summary>'+sdRow('特徴バッジ',esc(h.op.badges.join('／')||'なし'),'既存候補・無配点・方向未認定')+sdRow('暫定バッジ（薄色）',esc(prov.map(b=>b.badge).join('／')||((h.op.badgeState==='未確認')?'未確認（特徴なしではない）':'なし')),provText||'少数サンプルの事実に基づく暫定候補・無配点・方向未確認。候補なしは未確認で、特徴なしとはしない。')+sdRow('父',esc(h.basic.sire||'―'))+sdRow('母父',esc(h.basic.damsire||'―'))+sdRow('馬ID',esc(h.horseId||'未確認'),h.op.identity+'｜JRA馬ID '+esc(h.jraHorseId||'未確認'))+'</details>'};
const cwSort=sortRows;
sortRows=function(i,k,d){cwSort(i,k,d);const r=races[i],root=document.getElementById('list'+i);if(!r?.currentWeek||!root)return;
 root.querySelectorAll('.sort > span:last-child,.debut-sort > span:last-child').forEach(x=>x.textContent='印');
 if(isDebut(r)){const p=root.querySelector('p.sub');if(p)p.textContent='新馬専用評価登録待ち';}
 else if(r.raceType==='obstacle'){const p=root.querySelector('p.sub');if(p)p.textContent='障害：評価対象外';}
 // Render candidate badges on the existing name cell without changing the horse grid.
 
};
const cwResearch=research;
research=function(){return postSummary('2026-12-19')+postSummary('2026-12-20')+card('分析','<p class=entry-notice>前週までの分析を維持。今週の結果取り込み後に累積します。正式採点・独立検証は別管理。</p>')};
const cwDraw=draw;
draw=function(){cwDraw();const m=document.getElementById('mode');if(m)m.textContent=days.map(x=>x.slice(5).replace('-','/')).join('・')+' '+CW.version;
 document.querySelectorAll('details.entry-notice').forEach(e=>{const s=e.querySelector('summary'),p=e.querySelector('p');if(s)s.textContent='今週の運用評価';if(p)p.textContent='能力・条件・回顧・バッジは運用データ。調教だけ参考点を条件内に含みます。回顧は監査済み119頭の部分点（前走のみ×60%）＋保留185頭は保（0）表示・計算0、条件は12項目個別判定（コース・騎手・斤量・間隔・枠を既存実績で再判定、条件保（0）133頭）、血統コース補助69頭・枠4頭を条件に反映、未回顧267頭は区別して点なし。暫定バッジは薄色表示・無配点。新馬専用評価は理由付き保留、市場・馬場は当日登録で更新。正式認定値は変更しません。';});
 if(typeof query!=='undefined'&&query){document.querySelectorAll('details.racefold').forEach((el,i)=>{const r=races[i];if(!r)return;const hit=r.horses.filter(h=>h.name.includes(query));if(hit.length){const sm=el.querySelector('summary');if(sm&&!sm.querySelector('.cw-search-hit')){const d=document.createElement('div');d.className='cw-search-hit';d.style.cssText='font-size:12px;color:#52637a;padding:2px 8px';d.textContent='該当馬：'+hit.map(h=>(h.no??'―')+' '+h.name+' '+h.mark).join('／');sm.append(d);}}});}
};
// 当日更新: 馬場・市場登録後の再計算と発走前固定（承認済み方式のみ）
window.cwRecompute=function(r){
 const ranked=r.horses.filter(h=>!h.status&&Number.isFinite(h.scores[4])).sort((a,b)=>b.scores[4]-a.scores[4]||a.slot-b.slot);
 const marks=['◎','○','▲','△','△','△'];
 ranked.forEach((h,i)=>{h.mark=marks[i]||'―';h.op.preMarketRank=i+1});
 r.horses.forEach(h=>{if(!ranked.includes(h))h.mark='―'});
 if(r.raceType==='regular'&&ranked.length>=2){
  const t=ranked.map(h=>h.scores[4]),gap=t[0]-t[1],top4=t[0]-t[Math.min(3,t.length-1)],spread=t[0]-t[t.length-1],cov=ranked.length/r.horses.length;
  const trust=Math.round(100*cov*(0.25+0.75*gap/(gap+5))*10)/10;
  const upset=Math.round(100*(0.4*5/(5+gap)+0.4*10/(10+top4)+0.2*20/(20+spread))*10)/10;
  const flames=upset<55?1:upset<65?2:upset<75?3:upset<85?4:5;
  r.opReference={new:false,coverage:Math.round(cov*10000)/10000,ranked:ranked.length,field:r.horses.length,trust,upset,
   stars:Math.min(5,Math.max(1,Math.floor(trust/20)+1)),flames,absoluteFlames:flames,gap:Math.round(gap*10000)/10000,
   top4spread:Math.round(top4*10000)/10000,order:ranked.map(h=>h.horseId),
   roster:r.horses.map(h=>h.horseId).sort(),sourceScores:Object.fromEntries(r.horses.map(h=>[h.horseId,h.scores[4]])),newHorses:{}};
 }
};
window.applyMarketUpdate=function(raceRx,oddsByHorseId,observedAt){
 const r=pre.find(x=>x.rx===raceRx);if(!r)return {ok:false,reason:'race not found'};
 const active=r.horses.filter(h=>!h.status);
 // 馬IDはUX型に統一。JRA馬ID入力は共通マスター確定対応（horseId=UX+JRA馬ID）で変換し、馬名では結合しない。
 const oddsOf=h=>Number.isFinite(oddsByHorseId[h.horseId])?oddsByHorseId[h.horseId]:oddsByHorseId[h.jraHorseId];
 if(!active.every(h=>Number.isFinite(oddsOf(h))&&oddsOf(h)>0))
  return {ok:false,reason:'同時点全頭オッズ不足のため市場HOLD（欠測補完なし）'};
 const sum=active.reduce((a,h)=>a+1/oddsOf(h),0),n=active.length;
 const pop=[...active].sort((a,b)=>oddsOf(a)-oddsOf(b));
 active.forEach(h=>{
  const o=oddsOf(h),x=n*(1/o)/sum;
  h.scores[3]=Math.round(Math.min(1,Math.max(0,(x-1)/2))*10000)/10000; // Lx0.5・最大+1
  h.op.marketEvidence={odds:o,popularity:pop.indexOf(h)+1,observedAt};
  if(Number.isFinite(h.op.preMarketTotal))h.scores[4]=Math.round((h.op.preMarketTotal+h.scores[3])*10000)/10000;
 });
 cwRecompute(r);draw();
 return {ok:true,race:r.venue+r.no+'R',observedAt};
};
window.applyTrackUpdate=function(date,venue,values,observedAt){
 const m=meetings.find(m=>m.date===date&&m.venue===venue);if(!m)return {ok:false,reason:'meeting not found'};
 Object.assign(m,values,{更新時刻:observedAt});
 pre.filter(r=>r.date===date&&r.venue===venue).forEach(r=>r.horses.forEach(h=>{
  const it=h.op.conditionItems?.find(x=>x.item==='馬場');
  if(it){it.state='当日馬場登録済（適性点は承認済み根拠がある場合のみ別途反映）';it.evidence=JSON.stringify(values)+'｜'+observedAt;}
 }));
 draw();return {ok:true,date,venue,observedAt};
};
window.freezePrestart=function(label){
 const snap={label:label||'発走前固定',frozenAt:new Date().toISOString(),version:CW.version,
  races:pre.map(r=>({rx:r.rx,date:r.date,venue:r.venue,no:r.no,
   horses:r.horses.map(h=>({entryKey:h.entryKey,scores:h.scores,mark:h.mark,rank:h.op.preMarketRank??null}))}))};
 try{localStorage.setItem('prestartFreeze_'+snap.frozenAt,JSON.stringify(snap))}catch(e){}
 return snap;
};
for(const q of CW.marketUpdates||[])applyMarketUpdate(q.raceRx,q.odds,q.observedAt);

draw();
