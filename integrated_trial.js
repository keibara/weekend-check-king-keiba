// Historical integration preview. Values remain separate from official masters.
const itNum=x=>Number.isFinite(x)?Number(x.toFixed(3)).toString():'―';
const itSigned=x=>Number.isFinite(x)?(x>0?'+':'')+itNum(x):'―';
const itData=(r,h)=>typeof INTEGRATED_TRIAL!=='undefined'?INTEGRATED_TRIAL[r.id]?.[h.horseId]:null;
const itHas=r=>!!INTEGRATED_TRIAL[r.id]&&!isDebut(r);
const itAbility=(r,h)=>ABILITY_PREVIEW_DATA[r.id]?.[h.horseId]?.score;
const itCondition=(r,h)=>{const x=itData(r,h);return x?.[3]==='実比較あり'&&Number.isFinite(x[0])?x[0]:null};
const itMarket=(r,h)=>itData(r,h)?.[5]??null;
const itLegacyReview=(r,h)=>!h.status&&reviewLinkInfo(r,h).eligible.length&&Number.isFinite(h.basic?.reviewUsed)?h.basic.reviewUsed:null;
const itReviewLabel=(r,h)=>{const v=itLegacyReview(r,h);return v==null?'―':'旧'+itSigned(v)};
const itTotal=(r,h)=>{const a=itAbility(r,h);return h.status||!Number.isFinite(a)?null:a+(itCondition(r,h)??0)*0.25+(itMarket(r,h)??0)};
const itValue=(r,h,k)=>[itAbility(r,h),itCondition(r,h),null,itMarket(r,h),itTotal(r,h)][k];
function itOrder(r,k=4,d=-1){
 return [...r.horses].sort((a,b)=>{
  if(!!a.status!==!!b.status)return a.status?1:-1;
  if(k<0)return (a.no??a.slot)-(b.no??b.slot);
  const x=itValue(r,a,k),y=itValue(r,b,k);
  return (!Number.isFinite(x)||!Number.isFinite(y)?Number(!Number.isFinite(x))-Number(!Number.isFinite(y)):d*(x-y))||
   (itAbility(r,b)??-Infinity)-(itAbility(r,a)??-Infinity)||a.slot-b.slot;
 });
}
function itMark(r,h){
 if(h.status||itTotal(r,h)==null)return '―';
 const n=itOrder(r).filter(x=>!x.status&&itTotal(r,x)!=null).indexOf(h)+1;
 return n===1?'◎':n===2?'○':n===3?'▲':n<=6?'△':'―';
}
function integratedRow(h,action,r){
 const a=itAbility(r,h),c=itCondition(r,h),m=itMarket(r,h),v=itTotal(r,h),mark=itMark(r,h);
 const rv=reviewLinkInfo(r,h).eligible.length;
 return '<button class="horse'+(h.status?' scratched':'')+'" onclick="'+action+'">'+box(h)+
 '<strong><span class=hname>'+esc(h.name)+'</span><span class=wj><span class=rider>'+esc(riderShort(h))+'</span><b>'+fmtW(h.weight)+'</b></span></strong>'+
 '<em title="確認済み項目の部分参考点">'+itNum(v)+'</em><i class="'+markClass(mark)+'">'+esc(h.status||mark)+'</i>'+
 '<small class=rev title="対象日前の旧回顧記録">'+rv+'走</small><span class=bar>'+join(h.dist||[],(x,j)=>'<span style="width:'+x+'%;background:'+colors[j]+'"></span>')+'</span>'+
 '<span class=ab>'+itNum(a)+'</span><span title="条件実比較の試験原点">'+itSigned(c)+'</span><span title="旧回顧保存点・総合未加算">'+itReviewLabel(r,h)+'</span>'+signed(m)+'</button>';
}
function integratedCourse(r){
 const m=String(r.track||'').match(/(芝|ダート)\s*(\d+)\s*m/);
 if(!m)return '<p class=sub>コース形状未確認</p>';
 const venue=r.venue,dist=r.date==='2026-12-20'&&venue==='阪神'&&[1,2,12].includes(r.no)?({1:1800,2:1200,12:1400}[r.no]):+m[2];
 const key=venue+'|'+m[1]+'|'+dist,c=INTEGRATED_COURSES[key];
 return '<details class="evidence-summary"><summary>今回のコース特徴</summary><p>'+esc(venue+' '+m[1]+dist+'m')+'</p>'+
 (c?'<p><b>'+esc(c.direction+'回り')+'</b>　直線 '+esc(c.straight??'未確認')+'m　坂 '+esc(c.hill??'未確認')+'</p><p>'+esc(c.keywords??'')+'</p>':'<p>台帳接続保留</p>')+
 '<p class=sub>既存コース台帳の参考。内外・使用内柵は発走前確認が必要です。'+
 '<button type=button onclick="openCourse('+races.indexOf(r)+')">コース解説を開く</button></p></details>';
}
function integratedResults(r){
 const q=postRace(r);
 return '<details class="evidence-summary"><summary>確定結果・払戻を確認</summary>'+
 (q?'<p>上位：'+esc((q.top3||[]).map(x=>Array.isArray(x)?x.join('・'):x).join(' ／ '))+'</p><p>'+Object.entries(q.payout||{}).filter(([k])=>k.startsWith('単勝|')||k.startsWith('複勝|')).map(([k,v])=>esc(k.replace('|',' ')+' '+v+'円')).join(' ／ ')+'</p><a target="_blank" rel="noopener" href="'+esc(q.source)+'">結果原典</a>':
 '<p>確定結果原票は未接続です。'+(r.source?'<a target="_blank" rel="noopener" href="'+esc(r.source)+'">JRA出馬表原典</a>':'')+'</p>')+
 '<p class=sub>結果は事後表示。評価入力には使用しません。</p></details>';
}
function integratedSummary(r){
 if(!itHas(r))return '';
 const hs=r.horses.filter(h=>!h.status),counts=hs.map(h=>itData(r,h));
 const n=fn=>counts.filter(x=>x&&fn(x)).length;
 return '<p class=sub>12/19・20 統合参考表示。総合欄は能力＋条件試験換算＋確認済み市場の部分点です。回顧の「旧」は保存済み参考点で、総合には未加算です。新回顧点は未確定です。</p>'+
 '<p class=sub>条件実比較 '+n(x=>x[3]==='実比較あり')+'頭／代替候補 '+n(x=>x[3]==='21%代替使用')+'頭。代替・競合・減点候補は加算保留。</p>'+
 integratedCourse(r)+integratedResults(r);
}
const itPriorTable=scoreDetailTable;
scoreDetailTable=function(r,h){
 if(!itHas(r))return itPriorTable(r,h);
 const vals=[itNum(itAbility(r,h)),itSigned(itCondition(r,h)),itReviewLabel(r,h),itSigned(itMarket(r,h)),itNum(itTotal(r,h)),itMark(r,h)];
 const keys=['ability','condition','review','market','total','mark'],labels=['能力','条件','回顧','市場','総合（部分）','印'];
 return '<table class="dt-eval sd-table"><tr>'+labels.map((l,i)=>'<th>'+sdButton(keys[i],esc(l),l)+'</th>').join('')+'</tr><tr>'+
 vals.map((v,i)=>'<td>'+sdButton(keys[i],esc(v),labels[i])+'</td>').join('')+'</tr></table>'+sdOddsStrip(r,h)+'<div class=sd-panel id=score-detail-panel hidden></div>';
};
const itPriorCond=sdCondition,itPriorReview=sdReview,itPriorTotal=sdTotal,itPriorMark=sdMark,itPriorAbility=sdAbility;
sdCondition=function(r,h){
 if(!itHas(r))return itPriorCond(r,h);
 const x=itData(r,h),c=itCondition(r,h);
 if(!x)return sdNote('馬ID未接続。条件は保留。');
 return sdRow('採用候補',esc(x[1]||'―'),x[2])+sdRow('試験原点',esc(itSigned(c)),x[3]||'比較保留')+
 sdRow('根拠過去走ID',esc(x[4]||'―'),'v5隔離判定。コースは事後情報を含みます。')+
 sdNote('実比較のみ試験表示。21%代替・減点・競合は加算保留。未確認は0点にしません。')+
 itPriorCond(r,h);
};
sdReview=function(h){
 const r=pre.find(x=>x.horses.includes(h));if(!r||!itHas(r))return itPriorReview(h);
 const v=reviewLinkInfo(r,h);
 return sdRow('旧回顧保存点',esc(itSigned(itLegacyReview(r,h))),'旧方式の参考値・総合未加算')+
 sdRow('接続済み旧回顧',esc(v.eligible.length+'走'),'馬ID・過去レースID・実走順・作成日を照合')+
 v.eligible.map(({t,v})=>sdRow(t.actualOrder+'走前 '+String(t.date).slice(0,10),esc(v.grade||'―'),'旧等級')).join('')+
 sdNote('新回顧点は未確定。旧等級を新方式へ機械換算していません。'+(v.outside.length?' 時点等の確認待ち '+v.outside.length+'走。':''));
};
sdTotal=function(r,h){
 if(!itHas(r))return itPriorTotal(r,h);
 const a=itAbility(r,h),c=itCondition(r,h),m=itMarket(r,h),t=itTotal(r,h);
 return sdRow('能力参考',esc(itNum(a)),'I1a仮計算')+sdRow('条件試験',esc(itSigned(c)),'実比較の候補原点。総合への試験換算は×0.25')+
 sdRow('回顧',esc(itReviewLabel(r,h)),'旧保存点は総合未加算。新方式未確定')+sdRow('市場参考',esc(itSigned(m)),'取得時点確認済み分のみ')+
 sdFormula('部分参考 '+itNum(t))+sdNote('保留項目は合算対象外。正式総合力・予測精度は未確定です。');
};
sdMark=function(r,h){return itHas(r)?sdRow('部分参考印',esc(itMark(r,h)),'部分参考点による表示。正式印ではありません。'):itPriorMark(r,h)};
const itOriginalReviewLink=reviewLinkInfo;
reviewLinkInfo=function(r,h){
 const v=itOriginalReviewLink(r,h),isolated=v.eligible.filter(x=>INTEGRATED_REVIEW_HOLD.has(x.t.runId));
 return {...v,eligible:v.eligible.filter(x=>!INTEGRATED_REVIEW_HOLD.has(x.t.runId)),outside:[...v.outside,...isolated.map(x=>x.t)]};
};
function itTrack(r){
 if(r.date==='2026-12-20'&&r.venue==='阪神'&&[1,2,12].includes(r.no))return ({1:'ダート 1800m',2:'ダート 1200m',12:'芝 1400m'})[r.no];
 return r.track;
}
function itResult(r){return INTEGRATED_RESULTS[r.date+'|'+r.venue+'|'+r.no]||null}
function itFinish(r,h){return itResult(r)?.finish.find(x=>x[1]===Number(h.no))?.[0]??null}
function integratedResults(r){
 const q=itResult(r);
 if(!q)return '<details class=evidence-summary><summary>確定結果・払戻</summary><p>原票未接続</p></details>';
 const debut=isDebut(r);
 return '<details class=evidence-summary><summary>確定結果・払戻｜JRA</summary>'+
 '<div style="overflow:auto"><table class="dt-eval result-score-table"><thead><tr><th>着順</th><th>馬番</th><th>馬名</th><th>総合力</th><th>印</th></tr></thead><tbody>'+
 [...q.finish].sort((a,b)=>a[0]-b[0]||a[1]-b[1]).map(([n,no])=>{
  const h=r.horses.find(t=>Number(t.no)===no);
  const v=h?(debut?debutView(r,h).total:itTotal(r,h)):null;
  const mark=h?(debut?displayMark(r,h):itMark(r,h)):'―';
  return '<tr><td>'+esc(n)+'</td><td>'+esc(no)+'</td><td style="text-align:left">'+esc(h?.name||'照合待ち')+'</td><td>'+itNum(v)+'</td><td>'+esc(mark)+'</td></tr>';
 }).join('')+'</tbody></table></div>'+
 '<p>'+Object.entries(q.payout||{}).map(([k,v])=>esc(k.replace('|',' ')+' '+v+'円')).join(' ／ ')+'</p>'+
 '<p><a href="'+esc(q.source)+'" target="_blank" rel="noopener">JRA確定結果原典</a></p>'+
 '<p class=sub>着順は確定結果。総合力・印は'+(debut?'新馬参考':'能力・条件試験換算・確認済み市場による部分参考')+'。発走前固定の予測成績ではありません。</p></details>';
}
sdCondition=function(r,h){
 if(!itHas(r))return itPriorCond(r,h);
 const x=itData(r,h);if(!x)return sdNote('馬ID未接続。条件は保留。');
 const fields=['芝ダート','距離','コース','展開','馬場','騎手','調教','斤量','出走間隔','枠順','血統','クラス'];
 const notes={'展開':'脚質・想定ペースの参考表示','馬場':'対象日時点の公式馬場と同馬比較が必要','騎手':'騎乗馬の実力差を揃えた別枠検証','調教':'馬別調教原票が未接続','斤量':'増減のみで加減点しない','出走間隔':'同馬の過去パターンで確認','枠順':'同コース・頭数帯の比較が必要','血統':'本人の実走未経験を確認した場合の参考','クラス':'能力側で扱う'};
 const selected=x[1],point=itCondition(r,h);
 return sdRow('条件区分',esc(x[2]||'保留'),x[3]||'比較保留')+
 fields.map(f=>sdRow(f,esc(f===selected&&point!=null?itSigned(point):'―'),f===selected?(point!=null?'実比較・試験原点':'採用候補・加算保留'):(notes[f]||'最強1項目以外は加算保留'))).join('')+
 sdRow('根拠過去走ID',esc(x[4]||'―'),'v5隔離判定')+
 sdNote('コースの内外等に事後情報を含みます。実比較のみ試験加算。代替・減点・競合は保留です。');
};
sdReview=function(h){
 const r=pre.find(x=>x.horses.includes(h));if(!r||!itHas(r))return itPriorReview(h);
 const v=reviewLinkInfo(r,h);
 return sdRow('旧回顧保存点',esc(itSigned(itLegacyReview(r,h))),'旧方式の参考値・総合未加算')+
 sdRow('接続済み旧回顧',esc(v.eligible.length+'走'),'馬ID・過去レースID・実走順・作成日を照合')+
 v.eligible.map(({t,v})=>sdRow(t.actualOrder+'走前 '+String(t.date).slice(0,10),esc(v.grade||'―'),'旧等級')+(v.note?sdNote(v.note):'')).join('')+
 sdNote('新回顧点は未確定。旧等級を新方式へ機械換算していません。'+(v.outside.length?' 時点・隔離等の確認待ち '+v.outside.length+'走。':''));
};
const itPriorBets=bets;
bets=function(){const r=races[race];return itHas(r)?select(races.map(t=>t.no+'R '+esc(t.name)),race,'choose')+integratedResults(r)+card('買い目', '<p class=sub>統合参考点による正式買い目は保留です。</p>'):itPriorBets()};
heads[4]='総合（部分）';
const itPriorAbilityPanel=sdAbility,itPriorMarketPanel=sdMarket;
sdAbility=function(h){
 const r=pre.find(x=>x.horses.includes(h));if(!r||!itHas(r))return itPriorAbilityPanel(h);
 const a=ABILITY_PREVIEW_DATA[r.id]?.[h.horseId];
 return a&&Number.isFinite(a.score)?sdRow('I1a参考',esc(itNum(a.score)),'既存指数による試算')+
 sdRow('採用走',esc(a.n+'走'))+sdRow('クラス基準',esc(itNum(a.base)))+
 sdRow('加重平均',esc(itNum(a.mean)),'直近3実走 3:2:1')+sdRow('転向補正',esc(itSigned(a.transfer||0)))+
 sdNote('基準へ0.5圧縮。指数の正式補正履歴・代用区分は未確認です。'):sdNote(a?.hold||'能力指数未接続。算出保留。');
};
sdMarket=function(r,h){
 if(!itHas(r))return itPriorMarketPanel(r,h);
 const x=itData(r,h),m=itMarket(r,h);
 return sdRow('市場参考',esc(itSigned(m)),m==null?'発走前の同時点オッズ確認待ち':'取得 '+x[6])+
 sdNote('通常戦の試験値。最大＋1。市場原票が揃わない場合は保留。');
};
function integratedHorseResult(r,h){
 const n=itFinish(r,h);return '<div class="dt-memo"><b>確定結果（事後）</b><p>'+esc(n==null?'着順未接続':n+'着')+'</p></div>';
}
const itOldHorseResult=integratedHorseResult;
integratedHorseResult=function(r,h){
 const b=h.basic||{},x=itData(r,h);
 return itOldHorseResult(r,h)+'<details class="evidence-summary"><summary>馬の特徴・今回の材料</summary>'+
 sdRow('枠・馬番',esc((h.frame??'―')+'枠 / '+(h.no??'―')+'番'))+
 sdRow('騎手・斤量',esc((h.riderFull||h.rider||'―')+' / '+(h.weight??'―')+'kg'))+
 sdRow('父',esc(b.sire||'―'),'保存血統参考')+sdRow('母父',esc(b.damsire||'―'),'保存血統参考')+
 sdRow('条件の採用候補',esc(x?.[1]||'―'),x?.[2]||'保留')+
 sdNote('脚質は過去走の通過順欄も参照。血統・枠・騎手の事実表示だけでは加点しません。')+'</details>';
};

// Refresh the initial listing after the integration functions are available.
draw();
