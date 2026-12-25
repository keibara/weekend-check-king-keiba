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
 const debut=isDebut(r),keys=debut?['d0','d1','d2','d3','market','total','mark']:['ability','condition','review','market','total','mark'];
 const labels=debut?[...debutHeads,'市場','総合力','印']:[...heads,'印'];
 const d=debutView(r,h);const vals=debut?[...d.parts,d.market??null,d.grandTotal??d.total,d.mark]:[...h.scores,h.mark];
 const cell=(x,i)=>!debut&&((i===1&&h.op.conditionHoldZero)||(i===2&&h.op.reviewHoldZero))?'保（0）':debut&&i===4&&x==null?'保留':debut&&i===6?x:!debut&&i===5?x:i===0||(!debut&&i===4)||(debut&&i===5)?sdRaw(x):sdSigned(x);
 const blood=debut&&d.items?(()=>{const g=k=>{const it=d.items[k];return it?(it[0]==='保留'?'保留':it[0]):'―'};return '<div class=sd-odds-strip>血統特徴：父産駒 芝ダ '+g('血統_父産駒の芝ダ')+'／距離 '+g('血統_父産駒の距離')+'／新馬 '+g('血統_父産駒の新馬')+'、母・兄姉 '+g('血統_母・兄姉')+'、母父条件 '+g('血統_母父条件')+'（血統30点内訳、詳細は血統タップ）</div>'})():'';
 return '<table class="dt-eval sd-table"><tr>'+labels.map((l,i)=>'<th>'+sdButton(keys[i],esc(l),l)+'</th>').join('')+'</tr><tr>'+vals.map((x,i)=>'<td>'+sdButton(keys[i],esc(cell(x,i)),labels[i])+'</td>').join('')+'</tr></table>'+blood+(h.op.marketEvidence?'<div class=sd-odds-strip>単勝 '+esc(h.op.marketEvidence.odds)+'倍／'+esc(h.op.marketEvidence.popularity)+'人気｜'+esc(h.op.marketEvidence.observedAt)+'</div>':'')+'<div class=sd-panel id=score-detail-panel hidden></div>';
};
const cwA=sdAbility,cwC=sdCondition,cwR=sdReview,cwM=sdMarket,cwT=sdTotal,cwMark=sdMark,cwN=sdNewGroup;
sdAbility=function(h){return h.op?sdRow('能力点',esc(sdRaw(h.scores[0])),h.op.abilityReason||'未算出')+sdRow('採用走',esc(h.op.abilityRuns??'―'))+h.runs.map(t=>sdRow(t.actualOrder+'走前',esc(sdRaw(t.index)),t.indexState)).join(''):cwA(h)};
sdCondition=function(r,h){if(!r.currentWeek)return cwC(r,h);const hz=h.op.conditionHoldZero;return sdRow('C1部分原点',esc(hz?'保（0）':sdSigned(h.op.conditionRaw)),hz?'条件保留のため保（0）表示・計算は0（確認済み0と区別）':'')+sdRow('運用条件',esc(hz?'保（0）':sdSigned(h.scores[1])),'原点×0.75（今週限り、旧×0.25撤廃）'+(hz?'／保（0）は0で計算':''))+h.op.conditionItems.map(x=>{const ih=x.raw==null&&String(x.state).startsWith('HOLD');return sdRow(x.item+(x.item==='調教'?'（参考）':''),esc(ih?'保（0）':sdSigned(x.raw==null?null:Number(x.raw))),x.state+'｜'+(x.evidence||'')+(ih?'｜保留のため保（0）・計算0':''))}).join('')+sdNote('調教参考点は条件内に一度のみ加算。条件保留は保（0）表示・計算0（対象外・無配点・参考のみ非選択は保（0）にしない）。展開は無配点、コースは既存配点。')};
sdReview=function(h){if(!h.op)return cwR(h);const hz=h.op.reviewHoldZero,un=h.scores[2]==null&&!hz;return sdRow(hz?'回顧保（0）':un?'回顧（未回顧）':h.op.reviewPartial?'回顧部分点':'回顧合成',esc(hz?'保（0）':sdSigned(h.scores[2])),h.op.reviewSynthesisState||'合成根拠未登録')+sdRow(hz?'前走回顧（保留）':'前走回顧（監査済み）',esc(hz?'保（0）':sdSigned(h.op.previousReview)),h.op.reviewState||'未登録')+sdNote('合成は前走のみ100%、前走＋2走前66.67:33.33、3走60:30:10（追加倍率なし、旧×0.375撤廃）。未確認走はHOLD、繰り上げ・0点補完なし。回顧保留は保（0）表示・計算0（確認済み0と区別）。未回顧は保留と区別し点なし。')};
sdMarket=function(r,h){if(r.currentWeek&&isDebut(r)){const nc=h.op.newcomer||{};return sdRow('市場点（新馬・最大+1.5）',esc(nc.market==null?'保留':sdSigned(nc.market)),h.op.marketEvidence?'単勝 '+h.op.marketEvidence.odds+'倍／'+h.op.marketEvidence.popularity+'人気｜原票取得 '+h.op.marketEvidence.observedAt+'｜出典 '+(h.op.marketEvidence.source||'―')+'｜原票SHA '+(h.op.marketEvidence.sha256||'未記録'):'朝の市場登録待ち（同時点全頭オッズで算出、欠測補完なし）')+sdRow('新馬総合（専用評価＋市場）',esc(sdRaw(nc.grandTotal??nc.total)),'専用評価100点（調教45・血統30・厩舎15・騎手10）と市場点0〜+1.5を別々に表示・保存。総合最大101.5。人気・オッズの重複評価なし。')}return r.currentWeek?sdRow('市場',esc(sdSigned(h.scores[3])),h.op.marketEvidence?'原票取得 '+h.op.marketEvidence.observedAt:'発走前市場登録待ち'):cwM(r,h)};
sdTotal=function(r,h){return r.currentWeek?sdRow('運用総合（市場前）',esc(sdRaw(h.scores[4])),'能力I1a＋条件C1原点×0.75（今週限り）＋回顧（前走のみ100%）＋市場（最大+1）の単純加算')+sdNote('正式総合・順位・印未認定。保（0）は確認済み0と表示区別し、保留理由は内訳に明記。未回顧・市場は点なし。'):cwT(r,h)};
sdMark=function(r,h){return r.currentWeek?sdNote(r.approvedOutput?'運用印 '+h.mark+'（正式認定とは別）':'正式な順位・印の接続待ち。'):cwMark(r,h)};
sdNewGroup=function(r,h,j){if(!r.currentWeek)return cwN(r,h,j);const nc=h.op.newcomer;if(!nc)return sdNote(h.op.newcomerState||'新馬専用評価の登録待ち。通常戦の点数を使用しません。');const axes=[['調教','時計・ラップ','動き・反応','中間調教・負荷・本数','併せ馬・相手関係'],['血統','父産駒の芝ダ','父産駒の距離','父産駒の新馬','母・兄姉','母父条件'],['厩舎','新馬','今回条件','初戦調整方針'],['騎手','新馬','今回条件','厩舎コンビ']][j];return sdRow(debutHeads[j],esc(sdRaw(nc.parts[j])),'新馬専用評価v1.1（試験境界）')+axes.slice(1).map(name=>{const it=nc.items?nc.items[axes[0]+'_'+name]:null;return it?sdRow(name,esc(it[0]==='保留'?'保留':it[0]+' '+sdRaw(it[1])),it[2]):''}).join('')+(j===0?sdNote('総合はQ13補正P（情報充足率'+Math.round((nc.coverage||0)*100)+'%）。動き・併せ・初戦調整方針は根拠不足で保留、確認済D=0とは区別。市場点は騎手の右の別枠（0〜+1.5、未登録時は保留）。正式認定値ではない。'):'')};
const cwHorseResult=integratedHorseResult;
integratedHorseResult=function(r,h){if(!r.currentWeek)return cwHorseResult(r,h);const prov=h.provisionalBadges||[];const provText=prov.map(b=>b.label+'（暫定・薄色）支持'+b.hit_count+'/'+b.sample_count+'走｜過去走 '+(b.source_past_rx||[]).join('・')+'｜'+b.rule).join('／');return '<details class=evidence-summary><summary>特徴バッジ・血統</summary>'+sdRow('特徴バッジ',esc(h.op.badges.join('／')||'なし'),'既存候補・無配点・方向未認定')+sdRow('暫定バッジ（薄色）',esc(prov.map(b=>b.badge).join('／')||((h.op.badgeState==='未確認')?'未確認（特徴なしではない）':'なし')),provText||'少数サンプルの事実に基づく暫定候補・無配点・方向未確認。候補なしは未確認で、特徴なしとはしない。')+sdRow('父',esc(h.basic.sire||'―'))+sdRow('母父',esc(h.basic.damsire||'―'))+sdRow('馬ID',esc(h.horseId||'未確認'),h.op.identity+'｜JRA馬ID '+esc(h.jraHorseId||'未確認'))+'</details>'};
const cwSort=sortRows;
sortRows=function(i,k,d){cwSort(i,k,d);const r=races[i],root=document.getElementById('list'+i);if(!r?.currentWeek||!root)return;
 root.querySelectorAll('.sort > span:last-child,.debut-sort > span:last-child').forEach(x=>x.textContent='印');
 if(isDebut(r)){const p=root.querySelector('p.sub');if(p)p.textContent='新馬専用評価v1.1（調教45・血統30・厩舎15・騎手10、Q13補正P）＋市場点0〜+1.5（別枠）';
  const head=root.querySelector('.debut-sort .debut-parts');if(head&&!head.querySelector('.cw-market-head')){const s=document.createElement('span');s.className='cw-market-head';s.textContent='市場';head.append(s)}
  root.querySelectorAll('button.debut-horse').forEach(btn=>{const m=/horse\(\d+,(\d+)\)/.exec(btn.getAttribute('onclick')||'');if(!m)return;const h=r.horses.find(x=>x.slot===Number(m[1]));if(!h)return;const nc=h.op.newcomer||{};const parts=btn.querySelector('.debut-parts');if(parts&&!parts.querySelector('.cw-market-cell')){const s=document.createElement('span');s.className='cw-market-cell';s.title='市場点（新馬・最大+1.5、専用評価とは別枠）';s.textContent=nc.market==null?'保留':(nc.market>0?'+':'')+Number(nc.market.toFixed(2));parts.append(s)}
   const em=btn.querySelector('em');if(em&&nc.grandTotal!=null)em.textContent=Number(nc.grandTotal.toFixed(2));});}
 else if(r.raceType==='obstacle'){const p=root.querySelector('p.sub');if(p)p.textContent='障害：評価対象外';}
 // Render candidate badges on the existing name cell without changing the horse grid.
 
};
const cwResearch=research;
research=function(){return postSummary('2026-12-19')+postSummary('2026-12-20')+card('分析','<p class=entry-notice>前週までの分析を維持。今週の結果取り込み後に累積します。正式採点・独立検証は別管理。</p>')};
const cwDraw=draw;
draw=function(){cwDraw();const m=document.getElementById('mode');if(m)m.textContent=days.map(x=>x.slice(5).replace('-','/')).join('・');
 document.querySelectorAll('details.entry-notice').forEach(e=>{const s=e.querySelector('summary'),p=e.querySelector('p');if(s)s.textContent='今週の運用評価';if(p)p.textContent=days.map(x=>x.slice(5).replace('-','/')).join('・')+' '+CW.version+'。能力・条件・回顧・バッジは運用データ。調教だけ参考点を条件内に含みます。回顧は監査済み119頭（前走のみ100%）＋保留185頭は保（0）表示・計算0、条件は12項目個別判定・C1原点×0.75（今週限り、条件保（0）133頭）、血統コース補助69頭・枠4頭を条件に反映、未回顧267頭は区別して点なし。暫定バッジは薄色表示・無配点。新馬117頭は専用評価v1.1接続済（動き・併せ・初戦調整方針は保留）＋市場点0〜+1.5を騎手の右に別枠表示（未登録時は保留、朝の市場登録で再計算）、馬場は当日登録で更新。正式認定値は変更しません。';});
 if(typeof query!=='undefined'&&query){document.querySelectorAll('details.racefold').forEach((el,i)=>{const r=races[i];if(!r)return;const hit=r.horses.filter(h=>h.name.includes(query));if(hit.length){const sm=el.querySelector('summary');if(sm&&!sm.querySelector('.cw-search-hit')){const d=document.createElement('div');d.className='cw-search-hit';d.style.cssText='font-size:12px;color:#52637a;padding:2px 8px';d.textContent='該当馬：'+hit.map(h=>(h.no??'―')+' '+h.name+' '+h.mark).join('／');sm.append(d);}}});}
};
// 当日更新: 馬場・市場登録後の再計算と発走前固定（承認済み方式のみ）
// 信頼度・波乱度（通常・新馬共通）。点差・分布・充足率から算出、勝率ではない。
const cwTrustUpset=(t,cov)=>{
 const gap=t[0]-t[1],top4=t[0]-t[Math.min(3,t.length-1)],spread=t[0]-t[t.length-1];
 const trust=Math.round(100*cov*(0.25+0.75*gap/(gap+5))*10)/10;
 const upset=Math.round(100*(0.4*5/(5+gap)+0.4*10/(10+top4)+0.2*20/(20+spread))*10)/10;
 const flames=upset<55?1:upset<65?2:upset<75?3:upset<85?4:5;
 return {trust,upset,flames,stars:Math.min(5,Math.max(1,Math.floor(trust/20)+1)),gap:Math.round(gap*10000)/10000,top4spread:Math.round(top4*10000)/10000};
};
// 新馬買い目（たかし指示 2026-12-26）：通常戦と同じD/A/B/C方式。
// 専用評価＋市場点の総合（grandTotal、市場未登録時は専用評価）で信頼度・波乱度・点差を算出。
// 市場未登録時は最終推奨HOLD維持、朝の市場登録（applyMarketUpdate）で再生成する。
window.cwDebutReference=function(r){
 const scoreOf=h=>h.op.newcomer?.grandTotal??h.op.newcomer?.total??null;
 const ranked=r.horses.filter(h=>!h.status&&Number.isFinite(scoreOf(h))).sort((a,b)=>scoreOf(b)-scoreOf(a)||a.slot-b.slot);
 if(ranked.length<7){r.opReference=null;return null}
 const cov=ranked.length/r.horses.length;
 const q=cwTrustUpset(ranked.map(scoreOf),cov);
 r.opReference={new:true,coverage:Math.round(cov*10000)/10000,ranked:ranked.length,field:r.horses.length,
  trust:q.trust,upset:q.upset,stars:q.stars,flames:q.flames,absoluteFlames:q.flames,gap:q.gap,top4spread:q.top4spread,
  order:ranked.map(h=>h.horseId),roster:r.horses.map(h=>h.horseId).sort(),
  sourceScores:Object.fromEntries(r.horses.map(h=>[h.horseId,scoreOf(h)])),
  newHorses:Object.fromEntries(r.horses.map(h=>[h.horseId,{mark:h.op.newcomer?.mark||'―'}]))};
 return r.opReference;
};
window.cwRecompute=function(r){
 const ranked=r.horses.filter(h=>!h.status&&Number.isFinite(h.scores[4])).sort((a,b)=>b.scores[4]-a.scores[4]||(b.scores[0]||0)-(a.scores[0]||0)||a.slot-b.slot);
 const marks=['◎','○','▲','△','△']; // 印上限5
 ranked.forEach((h,i)=>{h.mark=marks[i]||'―';h.op.preMarketRank=i+1});
 r.horses.forEach(h=>{if(!ranked.includes(h))h.mark='―'});
 if(r.raceType==='regular'&&ranked.length>=2){
  const cov=ranked.length/r.horses.length,q=cwTrustUpset(ranked.map(h=>h.scores[4]),cov);
  r.opReference={new:false,coverage:Math.round(cov*10000)/10000,ranked:ranked.length,field:r.horses.length,trust:q.trust,upset:q.upset,
   stars:q.stars,flames:q.flames,absoluteFlames:q.flames,gap:q.gap,
   top4spread:q.top4spread,order:ranked.map(h=>h.horseId),
   roster:r.horses.map(h=>h.horseId).sort(),sourceScores:Object.fromEntries(r.horses.map(h=>[h.horseId,h.scores[4]])),newHorses:{}};
 }
};
window.applyMarketUpdate=function(raceRx,oddsByHorseId,observedAt,meta){
 const r=pre.find(x=>x.rx===raceRx);if(!r)return {ok:false,reason:'race not found'};
 if(r.raceType==='obstacle')return {ok:false,reason:'障害は市場補正対象外（別体系）'};
 const debut=r.raceType==='newcomer';
 if(!observedAt||!(meta&&meta.source))return {ok:false,reason:'取得時刻・出典なしのため市場HOLD'};
 const start=new Date(r.date+'T'+r.time+':00+09:00'),obs=new Date(observedAt);
 if(!(obs<start))return {ok:false,reason:'発走後・時刻異常のため市場HOLD（遡及反映禁止）'};
 const active=r.horses.filter(h=>!h.status);
 const oddsOf=h=>Number.isFinite(oddsByHorseId[h.horseId])?oddsByHorseId[h.horseId]:oddsByHorseId[h.jraHorseId];
 const keys=Object.keys(oddsByHorseId);
 const expected=new Set(active.flatMap(h=>[h.horseId,h.jraHorseId]));
 if(keys.some(k=>!expected.has(k)))return {ok:false,reason:'出走集合不一致（取消・別レース混入疑い）のため市場HOLD'};
 if(!active.every(h=>Number.isFinite(oddsOf(h))&&oddsOf(h)>0))
  return {ok:false,reason:'同時点全頭オッズ不足のため市場HOLD（欠測補完なし）'};
 const sum=active.reduce((a,h)=>a+1/oddsOf(h),0),n=active.length;
 const pop=[...active].sort((a,b)=>oddsOf(a)-oddsOf(b));
 active.forEach(h=>{
  const o=oddsOf(h),x=n*(1/o)/sum;
  // 通常: Lx0.5・最大+1。新馬: 現行方式を上限1.5に合わせ Lx0.75・最大+1.5（加点のみ）
  const mp=Math.round(Math.min(debut?1.5:1,Math.max(0,(x-1)*(debut?0.75:0.5)))*10000)/10000;
  h.op.marketEvidence={odds:o,popularity:pop.indexOf(h)+1,observedAt,source:meta.source,sha256:meta.sha256||null};
  if(debut){
   h.op.newcomer=h.op.newcomer||{parts:[null,null,null,null],total:null};
   h.op.newcomer.market=mp; // 専用評価100点とは別に保存
   h.op.newcomer.grandTotal=Number.isFinite(h.op.newcomer.total)?Math.round((h.op.newcomer.total+mp)*10000)/10000:null;
   h.scores[3]=mp;
  }else{
   h.scores[3]=mp;
   if(Number.isFinite(h.op.preMarketTotal))h.scores[4]=Math.round((h.op.preMarketTotal+h.scores[3])*10000)/10000;
  }
 });
 if(debut){
  const ranked=active.filter(h=>Number.isFinite(h.op.newcomer.grandTotal)).sort((a,b)=>b.op.newcomer.grandTotal-a.op.newcomer.grandTotal||a.slot-b.slot);
  const marks=['◎','○','▲','△','△'];
  ranked.forEach((h,i)=>{h.op.newcomer.mark=marks[i]||'―';h.op.newcomer.rank=i+1;h.mark=h.op.newcomer.mark});
  r.horses.forEach(h=>{if(!ranked.includes(h)){h.mark='―';if(h.op.newcomer)h.op.newcomer.mark='―'}});
  cwDebutReference(r); // 市場込み総合で買い目（D/A/B/C）を再生成
 }else cwRecompute(r);
 draw();
 return {ok:true,race:r.venue+r.no+'R',observedAt};
};
// 当日馬場→馬場適性点: 事前登録した近走の馬場別実績（同一芝ダ）と当日公式状態で判定。
// 標本不足はHOLD維持（推測補完なし）。配点は既存馬場項目（強±1/中±0.5）。
window.applyTrackUpdate=function(date,venue,values,observedAt){
 const m=meetings.find(m=>m.date===date&&m.venue===venue);if(!m)return {ok:false,reason:'meeting not found'};
 Object.assign(m,values,{更新時刻:observedAt});
 let scored=0,held=0;
 pre.filter(r=>r.date===date&&r.venue===venue&&r.raceType==='regular').forEach(r=>{
  const surf=r.track.startsWith('芝')?'芝':'ダート';
  const cond=values[surf]||values['馬場']||null;
  r.horses.forEach(h=>{
   const it=h.op.conditionItems?.find(x=>x.item==='馬場');if(!it)return;
   const past=h.runs.filter(t=>t['馬場']&&t.date.includes(surf==='芝'?'芝':'ダ'));
   const same=past.filter(t=>t['馬場']===cond),other=past.filter(t=>t['馬場']!==cond);
   const rate=a=>a.length?a.filter(t=>parseInt(t['着順'])<=3).length/a.length:null;
   const sr=rate(same),orr=rate(other);
   let raw=null,state='HOLD_馬場標本不足';
   if(cond&&same.length>=3&&other.length>=2&&sr!==null&&orr!==null){
     const diff=sr-orr;
     if(diff>=0.34){raw=1;state='馬場適性（強）'}else if(diff>=0.17){raw=0.5;state='馬場適性（中）'}
     else if(diff<=-0.34){raw=-1;state='馬場不適（強）'}else if(diff<=-0.17){raw=-0.5;state='馬場不適（中）'}
     else{raw=0;state='中立0_確認済み'}
   }
   const old=it.raw;
   it.raw=raw;it.state=cond?state:'HOLD_当日馬場未取得';
   it.evidence='当日'+surf+'馬場「'+(cond||'未取得')+'」('+observedAt+')。同馬場'+same.length+'走複勝率'+(sr===null?'―':Math.round(sr*100)+'%')+'、他馬場'+other.length+'走'+(orr===null?'―':Math.round(orr*100)+'%')+'（近走登録分）。標本不足はHOLD維持。';
   if(raw!==null)scored++;else held++;
   if(h.op.conditionRaw!==null&&!h.op.conditionHoldZero){
     h.op.conditionRaw=Math.round((h.op.conditionRaw-(old||0)+(raw||0))*10000)/10000;
     h.op.conditionRaw=Math.min(5,Math.max(-3,h.op.conditionRaw));
     h.scores[1]=Math.round(h.op.conditionRaw*0.75*10000)/10000;
     h.op.preMarketTotal=Math.round(((h.scores[0]||0)+h.scores[1]+(h.scores[2]||0))*10000)/10000;
     h.scores[4]=Math.round((h.op.preMarketTotal+(h.scores[3]||0))*10000)/10000;
   }
  });
  cwRecompute(r);
 });
 draw();return {ok:true,date,venue,observedAt,scored,held};
};
// 日曜確定枠・新馬専用・結果取り込み（承認済み出力の接続口。未提出は保留表示維持）
window.applyFrameUpdate=function(updates,observedAt){ // [{entryKey,frame,no,status}]
 let n=0;for(const u of updates||[]){for(const r of pre){const h=r.horses.find(x=>x.entryKey===u.entryKey);
  if(h){if(u.frame!=null)h.frame=u.frame;if(u.no!=null)h.no=u.no;if(u.status!=null)h.status=u.status;
   r.entryConfirmed=true;r.entryAt='確定枠登録 '+observedAt;n++;}}}
 draw();return {ok:true,updated:n,observedAt};};
window.applyNewcomerUpdate=function(updates,observedAt){ // [{entryKey,parts,total,mark,source}]
 let n=0;for(const u of updates||[]){for(const r of pre){const h=r.horses.find(x=>x.entryKey===u.entryKey);
  if(h&&u.parts){h.op.newcomer=Object.assign({},h.op.newcomer,{parts:u.parts,total:u.total,mark:u.mark,source:u.source,observedAt});
   h.op.newcomerState='新馬専用評価v1.1接続済（'+observedAt+'）';n++;}}}
 pre.filter(r=>r.raceType==='newcomer').forEach(r=>cwDebutReference(r));
 draw();return {ok:true,updated:n,observedAt};};
window.applyResultUpdate=function(raceRx,results,observedAt){ // 結果は発走前評価へ逆流させない
 const r=pre.find(x=>x.rx===raceRx);if(!r)return {ok:false,reason:'race not found'};
 r.result={results,observedAt};draw();return {ok:true,race:r.venue+r.no+'R',observedAt};};
// 発走前固定: レース別スナショット（版・時刻・原票証跡・印・買い目型を含む）。
// ブラウザ内保存＋JSON返却。共通Driveへの保存はtools/freeze_prestart.pyでレース別に行う。
window.freezePrestart=function(raceRx,label){
 const races=raceRx?pre.filter(r=>r.rx===raceRx):pre;
 const snaps=races.map(r=>({label:label||'発走前固定',frozenAt:new Date().toISOString(),version:CW.version,
  formula:CW.formula||null,rx:r.rx,date:r.date,venue:r.venue,no:r.no,time:r.time,
  betType:(typeof makeBetPatterns==='function'&&r.opReference)?(makeBetPatterns(r.opReference)?.type||null):(r.betType||null),
  betFinal:'HOLD',
  opReference:r.opReference||null,
  horses:r.horses.map(h=>({entryKey:h.entryKey,horseId:h.horseId,no:h.no,frame:h.frame,status:h.status,
   scores:h.scores,mark:h.mark,rank:h.op.preMarketRank??null,marketEvidence:h.op.marketEvidence||null}))}));
 for(const snap of snaps){try{localStorage.setItem('prestartFreeze_'+snap.rx,JSON.stringify(snap))}catch(e){}}
 return raceRx?snaps[0]:snaps;
};
for(const q of CW.marketUpdates||[])applyMarketUpdate(q.raceRx,q.odds,q.observedAt,q.meta);
for(const q of CW.meetingUpdates||[])applyTrackUpdate(q.date,q.venue,q.values,q.observedAt);
for(const q of CW.newcomerUpdates||[])applyNewcomerUpdate(q.updates,q.observedAt);
for(const q of CW.resultUpdates||[])applyResultUpdate(q.raceRx,q.results,q.observedAt);
pre.filter(r=>r.raceType==='newcomer').forEach(r=>cwDebutReference(r));

draw();
