// HQ30: display-only calculation explanation; no score or roster mutation.
let scoreDetailCurrent=null;
const sdRaw=(x)=>Number.isFinite(x)?String(Number(x.toFixed(2))):'―';
const sdSigned=x=>Number.isFinite(x)?(x>0?'+':'')+sdRaw(x):'―';
const sdNum=x=>'<b class="'+(x==null?'miss':x>0?'pos':x<0?'neg':'zero')+'">'+sdSigned(x)+'</b>';
const sdRow=(label,value,note='')=>'<div class=sd-row><div><b>'+esc(label)+'</b>'+(note?'<p>'+esc(note)+'</p>':'')+'</div><span>'+value+'</span></div>';
const sdNote=s=>'<p class=sd-note>'+esc(s)+'</p>';
const sdFormula=s=>'<div class=sd-formula>'+esc(s)+'</div>';
const sdKey=(r,h)=>r.id+'|'+h.horseId;
const sdData=()=>typeof SCORE_DETAIL==='undefined'?null:SCORE_DETAIL;
const sdClose=(a,b)=>Number.isFinite(a)&&Number.isFinite(b)&&Math.abs(a-b)<1e-7;
function sdButton(k,content,label){return '<button type=button class=sd-toggle data-sd="'+k+'" aria-controls="score-detail-panel" aria-expanded="false" aria-label="'+esc(label)+'の計算内訳" onclick="toggleScoreDetail(\''+k+'\')">'+content+'<span class=sd-arrow aria-hidden=true>⌄</span></button>'}
function scoreDetailTable(r,h){
 const newRace=isDebut(r),d=newRace?debutView(r,h):null,keys=newRace?['d0','d1','d2','d3','total','mark']:['ability','condition','review','market','total','mark'];
 const labels=newRace?[...debutHeads,'総合力','印']:[...heads,'印'];
 const values=newRace?[...d.parts.map(fmtScore),h.status?'―':fmtScore(d.total),esc(displayMark(r,h))]:[score(h.scores[0])==null?dtMiss:fmtScore(score(h.scores[0])),...h.scores.slice(1,4).map((x,i)=>h.status&&i===2?dtMiss:signed(x)),h.status?dtMiss:fmtScore(score(h.scores[4])),h.status?dtMiss:dtMark(h)];
 const cols=newRace?['20%','13%','13%','13%','13%','16%','12%']:['18%','13%','11%','11%','11%','19%','17%'];
 return '<table class="dt-eval sd-table"><colgroup>'+join(cols,w=>'<col style="width:'+w+'">')+'</colgroup><tr><th>騎手<br>斤量</th>'+join(labels,(label,i)=>'<th>'+sdButton(keys[i],esc(label),label)+'</th>')+'</tr><tr><td>'+esc(riderFull(h))+'<br>'+esc(fmtW(h.weight))+'</td>'+join(values,(val,i)=>'<td class="'+(keys[i]==='total'?'dt-total'+(!newRace?' rk'+rankOf(h.scores[4],h.totalRank||h.overallRank):''):keys[i]==='ability'?'dt-ab rk'+rankOf(h.scores[0],h.abilityRank):'')+'">'+sdButton(keys[i],val,labels[i])+'</td>')+'</tr></table>'+sdOddsStrip(r,h)+'<div class=sd-panel id=score-detail-panel hidden></div>';
}
function sdCondition(r,h){
 const x=sdData()?.conditions?.[sdKey(r,h)],c=score(h.scores[1]);
 if(!x||!sdClose(x[0],c))return sdNote('条件点 '+sdRaw(c)+'。対応する固定内訳が未接続、または点数が不一致のため内訳を保留。');
 const states=['未確認','候補・未正式','対象外候補','対象外・独立確認済','対象外・能力へ集約'];
 const terms=x[1].filter(q=>q[1]===1).map(q=>sdRaw(q[2]));
 return '<div class=sd-sub>HQ17固定候補・正式C1は未確定</div>'+join(x[1],q=>sdRow(sdData().fields[q[0]],q[1]===1?sdNum(q[2]):q[1]===4?'<b class=zero>0</b>':'<b class=miss>―</b>',states[q[1]]+'｜'+sdData().reasons[q[3]]))+sdFormula((terms.length?terms.join(' ＋ '):'候補加算なし')+' ＝ '+sdRaw(c))+sdNote('未確認・対象外候補は確定0点ではありません。候補原点・重複確認待ちを含みます。');
}
function sdRunList(h,kind){
 const runs=(h.runs||[]).filter(t=>Number.isInteger(t.actualOrder)&&t.actualOrder>=1&&t.actualOrder<=3).slice().sort((a,b)=>a.actualOrder-b.actualOrder);
 if(!runs.length)return sdNote('実走順に接続した過去走なし');
 return join(runs,t=>{
  const label=t.actualOrder+'走前 '+(t.date||'');
  if(kind==='ability'){const ri=typeof RUN_INFO!=='undefined'?RUN_INFO[t.runId]:null,lv=typeof RACE_LV!=='undefined'?RACE_LV[(t.runId||'').split('-')[1]]:null;return sdRow(label,esc(sdRaw(ri?.[0]??t.能力指数)),'掲載戦績指数／クラス基準 '+sdRaw(ri?.[1])+'／レースLV '+sdRaw(lv?.[0])+'（採点への使用内訳は未接続）')}
  const a=typeof reviews!=='undefined'?reviews[t.runId]:null;
  return sdRow(label,esc(a?.grade??'―'),a?(a.basis||'旧')+'回顧（走別の投入原点は未接続）':'回顧未接続・保留')
 });
}
function sdAbility(h){
 if(h.recoveryCandidate)return sdRow('暫定復旧能力',esc(sdRaw(h.recoveryCandidate.ability)))+sdFormula('(91 × 3 + 90 × 2 + 97 × 1) / 6 ≒ 91.666667\n92 ＋ (91.666667 − 92) × 0.5 ≒ 91.83')+sdRunList(h,'ability')+sdNote('能力復旧v2の候補。馬ID・実走順・掲載指数一致。指数原典の独立確認は未完了。正式能力ではありません。');
 return sdRow('保存済み能力点',esc(sdRaw(score(h.scores[0]))))+sdRow('今回のクラス基準',esc(sdRaw(h.basic?.classBase)))+sdRunList(h,'ability')+sdNote('能力点の走別換算・補正・加重後原点は現行公開データに未接続。掲載指数/LVを能力計算値とみなして再計算しません。');
}
function sdReview(h){
 const v=score(h.scores[2]),ref=h.basic?.reviewRef,used=h.basic?.reviewUsed;
 let content=sdRow('総合への投入点',sdNum(v),used==null?'未投入／保留。表の0は加算なし。':'保存済み参考投入値')+sdRow('旧等級由来の参考点',sdNum(ref),'二重加算しない');
 if(Number.isFinite(ref)&&Number.isFinite(used)&&Math.abs(ref*.25-used)<=.00051&&v!=null)content+=sdFormula(sdRaw(ref)+' × 25% ≒ '+sdSigned(used));
 else content+=sdNote('新旧別・走別の換算式の対応は未接続。保存済み投入点のみ示します。');
 return content+sdRunList(h,'review')+sdNote('旧回顧25%は現行参考総合への換算。正式新等級とは区別。');
}
// Evidence never alters stored scores. Reject incomplete, stale, mismatched or post-cutoff data.
function sdEvidence(r,e){
 if(typeof marketHold==='function'&&marketHold(r)||isDebut(r)||!e||e.raceId!==r.id||!e.source||!e.captureId||!/^([a-f0-9]{64})$/i.test(e.sha256||''))return null;
 // v5.4: 日付・原票/取得/発走/締切/取消反映・同時点証跡は market_time.js で一元検証。
 // 欠測・逆転・発走後・前日・取消未反映はHOLD（証跡として採用しない）。
 const mt=validateMarketTime({raceId:r.id,raceDate:r.date,startAt:e.startAt,cutoffAt:e.cutoffAt,
  capturedAt:e.capturedAt||e.fetchedAt,sourceAt:e.sourceAt,windowStart:e.windowStart,windowEnd:e.windowEnd,
  snapshotId:e.snapshotId||e.captureId,horses:r.horses.map(h=>{const se=(e.scratchEvidence||[]).find(x=>x.horseId===h.horseId)||{};return{name:h.name,status:h.status?(/除外/.test(h.status)?'除外':'取消'):'出走',
   oddsStartAt:e.startAt,oddsSnapshotId:e.snapshotId||e.captureId,
   scratchNotifiedAt:se.scratchNotifiedAt,scratchReflectedSnapshotId:se.scratchReflectedSnapshotId}})});
 if(!mt.ok)return null;
 if(!r.date||!/^\d{1,2}:\d{2}$/.test(r.time||''))return null;
 const start=Date.parse(e.startAt);
 if(!Number.isFinite(start)||start!==Date.parse(r.date+'T'+r.time.padStart(5,'0')+':00+09:00'))return null;
 const active=r.horses.filter(h=>!h.status),o=e.horses||{},ids=Object.keys(o);
 if(!active.length||ids.length!==active.length||!active.every(h=>Object.hasOwn(o,h.horseId)&&Number.isFinite(o[h.horseId].odds)&&o[h.horseId].odds>=1&&Number.isInteger(o[h.horseId].popularity)&&o[h.horseId].popularity>=1&&o[h.horseId].popularity<=active.length))return null;
 const sum=active.reduce((a,h)=>a+1/o[h.horseId].odds,0),n=active.length;
 if(!active.every(h=>{const point=score(h.scores[3]);return Number.isFinite(point)&&Math.abs(point-Math.min(1,Math.max(0,(n/(o[h.horseId].odds*sum)-1)/2)))<=.000051}))return null;
 return {e,sum,n};
}
// Historical source display: no inferred betting cutoff or individual fetch time.
function sdRawEvidence(r){
 const e=typeof MARKET_EVIDENCE==='undefined'?null:MARKET_EVIDENCE[r.id];
 if(!e||e.raceId!==r.id||!/^([a-f0-9]{64})$/i.test(e.sha256||'')||!/^([a-f0-9]{64})$/i.test(e.venueRawSha256||'')||!e.sourceUrl||!e.captureId)return null;
 const active=r.horses.filter(h=>!h.status),o=e.horses||{},n=active.length;
 if(!n||Object.keys(o).length!==n||!active.every(h=>{const q=o[h.horseId];return q&&Number.isFinite(q.odds)&&q.odds>=1&&Number.isInteger(q.popularity)&&q.popularity>=1&&q.popularity<=n}))return null;
 if(!r.date||!/^\d{1,2}:\d{2}$/.test(r.time||''))return null;
 const start=Date.parse(r.date+'T'+r.time.padStart(5,'0')+':00+09:00'),st=Date.parse(e.sourceAt);
 if(Date.parse(e.startAt)!==start)return null;
 // v5.3一元検証: 締切・取消反映等の証跡が欠ける場合は照合済みにしない（表示は参考のみ）。
 const mt=validateMarketTime({raceId:r.id,raceDate:r.date,startAt:e.startAt,cutoffAt:e.cutoffAt,
  capturedAt:e.capturedAt||e.fetchedAt,sourceAt:e.sourceAt,windowStart:e.windowStart,windowEnd:e.windowEnd,
  snapshotId:e.snapshotId||e.captureId,horses:r.horses.map(h=>{const se=(e.scratchEvidence||[]).find(x=>x.horseId===h.horseId)||{};return{name:h.name,status:h.status?(/除外/.test(h.status)?'除外':'取消'):'出走',
   oddsStartAt:e.startAt,oddsSnapshotId:e.snapshotId||e.captureId,
   scratchNotifiedAt:se.scratchNotifiedAt,scratchReflectedSnapshotId:se.scratchReflectedSnapshotId}})});
 const sum=active.reduce((a,h)=>a+1/o[h.horseId].odds,0),matched=!(typeof marketHold==='function'&&marketHold(r))&&mt.ok&&!!e.marketMatched&&!isDebut(r)&&Number.isFinite(st)&&active.every(h=>Number.isFinite(score(h.scores[3]))&&Math.abs(score(h.scores[3])-Math.min(1,Math.max(0,(n/(o[h.horseId].odds*sum)-1)/2)))<=.000051);
 return {e,sum,n,matched};
}
function sdJst(t){return t?String(t).slice(0,10)+' '+String(t).slice(11,16)+' JST':'―'}
function sdFuku(a,q){
 const t=Date.parse(q?.fukuAt),start=Date.parse(a?.e.startAt),end=Date.parse(a?.e.windowEnd);
 if(!a||!q||!Number.isFinite(t)||t>=start||t>end||!/^([a-f0-9]{64})$/i.test(a.e.fukuRawSha256||'')||!a.e.fukuSourceUrl||!Number.isFinite(q.fukuLow)||!Number.isFinite(q.fukuHigh)||q.fukuLow<1||q.fukuHigh<q.fukuLow)return null;
 return {range:q.fukuLow===q.fukuHigh?q.fukuLow+'倍':q.fukuLow+'〜'+q.fukuHigh+'倍',at:sdJst(q.fukuAt)};
}
function sdOddsStrip(r,h){
 if(h.status)return '<div class=sd-odds-strip>取消・除外｜オッズ・評価対象外</div>';
 const a=sdRawEvidence(r),q=a?.e.horses[h.horseId];if(!q)return '';
 const f=sdFuku(a,q);
 const note=(typeof marketHold==='function'&&marketHold(r))?'証跡不足・市場HOLD':!a.e.sourceAt?'時刻未取得・市場HOLD':isDebut(r)?'新馬市場補正対象外':a.matched?'市場点照合済（締切証跡未接続）':'市場HOLD';
 return '<div class=sd-odds-strip><b>単勝 '+esc(q.odds)+'倍</b>　<b>'+esc(q.popularity)+'番人気</b>　複勝 '+esc(f?.range??'―')+'<small>単勝 '+esc(sdJst(a.e.sourceAt))+'｜'+esc(note)+(f?'｜複勝 '+esc(f.at)+'（netkeiba）':'')+'</small></div>';
}
function sdMarket(r,h){
 if(h.status)return sdNote('取消・除外：市場評価対象外。');
 if(isDebut(r))return sdNote('新馬用市場補正は未決定。通常戦L方式を流用しません。');
 const v=score(h.scores[3]),n=r.horses.filter(h=>!h.status).length,proof=sdEvidence(r,typeof MARKET_EVIDENCE==='undefined'?null:MARKET_EVIDENCE[r.id]);
 let out=sdRow('公開市場点',sdNum(v),v==null?'HOLD・未加算':'保存済み公開値（最大＋1）')+sdRow('有効出走頭数',esc(n)+'頭','取消・除外を除く');
 if(proof){
  const {e,sum}=proof,{odds,popularity}=e.horses[h.horseId],p=1/odds/sum,x=n*p;
  out+=sdRow('単勝オッズ',esc(odds)+'倍')+sdRow('人気',esc(popularity)+'番人気','照合のみ・加点しない')+sdRow('オッズ時点',esc(e.sourceAt))+sdRow('取得時刻',esc(e.fetchedAt))+sdRow('逆数和',esc(sdRaw(sum)))+sdFormula('p = (1 / '+odds+') / '+sdRaw(sum)+' ≒ '+sdRaw(p)+'\nx = '+n+' × p ≒ '+sdRaw(x)+'\n公開点 = min(1, max(0, (x − 1) / 2)) ≒ '+sdRaw(v))+sdNote('出典：'+e.source+'／原票 SHA256：'+e.sha256);
 }else if(sdRawEvidence(r)){
  const a=sdRawEvidence(r),{e,sum,matched}=a,{odds,popularity}=e.horses[h.horseId],f=sdFuku(a,e.horses[h.horseId]),p=1/odds/sum,x=n*p;
  out+=sdRow('単勝オッズ',esc(odds)+'倍')+sdRow('人気',esc(popularity)+'番人気','照合のみ・加点しない')+sdRow('原票オッズ時点',esc(sdJst(e.sourceAt)),Number.isFinite(Date.parse(e.sourceAt))?'JRA原票掲載時刻':'日時解析不可または欠測・市場HOLD')+sdRow('取得窓',esc(sdJst(e.windowStart)+'〜'+String(e.windowEnd).slice(11,16)),'個別取得時刻ではない')+sdRow('複勝',esc(f?.range??'―'),f?'netkeiba原票時点 '+f.at+'（単勝と別時点・加点なし）':'未取得・証跡なし');
  if(matched)out+=sdRow('逆数和',esc(sdRaw(sum)))+sdFormula('p = (1 / '+odds+') / '+sdRaw(sum)+' ≒ '+sdRaw(p)+'\nx = '+n+' × p ≒ '+sdRaw(x)+'\n公開点 = min(1, max(0, (x − 1) / 2)) ≒ '+sdRaw(v))+sdNote('既公開市場点との算術照合済み。締切時刻証跡は原票にないため、新規適用・正式判定は行いません。');
  else out+=sdNote('市場評価HOLD。取得値は参考表示のみ。得点は新規計算・反映しません。');
  out+=sdNote('出典：'+e.source+'／原票 SHA256：'+e.sha256)+(f?sdNote('複勝出典：netkeiba／原票 SHA256：'+e.fukuRawSha256):'');
 }else{
  out+=sdRow('単勝／人気／時刻','―','個別原票証跡未接続・不一致時は内訳保留')+sdFormula('p = (1 / 単勝オッズ) / 逆数和\nx = 有効出走頭数 × p\n公開点 = min(1, max(0, (x − 1) / 2))')+sdNote('オッズを逆算・推定しません。複勝は未接続。');
 }
 const trial=marketReferenceHorse(r,h);if(trial)out+=sdRow('市場参考試算',sdNum(trial.point),'証跡HOLD・固定評価には未加算')+sdRow('市場加算後参考総合',esc(sdRaw(trial.total)))+sdRow('参考試算順位・印',esc((trial.rank??'―')+'位 '+trial.mark));
 return out;
}
function sdNewData(r,h,d){
 const q=sdData()?.newHorses?.[sdKey(r,h)];
 return q&&sdClose(q[0],d.total)&&JSON.stringify(q[1])===JSON.stringify(d.parts)&&JSON.stringify(q[2])===JSON.stringify(d.weights)?q:null;
}
function sdNewGroup(r,h,j){
 const d=debutView(r,h),q=sdNewData(r,h,d);
 if(!q)return sdNote('新馬参考指数の固定内訳が未接続、または一致しないため保留。');
 const [name,full,labels]=sdData().newGroups[j],g=q[3][j];
 return sdRow(name+'（'+full+'点）',esc(sdRaw(d.parts[j])),g[0]+'点分の観測／'+(full-g[0])+'点分は参考中間補完')+join(g[2],(it,k)=>sdRow(labels[k],sdNum(it[2]),it[1]==null?it[3]+'：'+it[0]+' × 50%':it[3]+'；'+it[0]+' × '+sdRaw(it[1])+' / 100'))+sdFormula(g[2].map(it=>sdRaw(it[2])).join(' ＋ ')+' ≒ '+sdRaw(g[1]))+sdNote('未観測は参考指数限定の50%補完。全欠測軸は表で―。正式等級・正式原点ではありません。');
}
function sdTotal(r,h){
 if(h.status)return sdNote('取消・除外：総合力順位・印の対象外。固定市場前点は原本保持。');
 if(isDebut(r)){
  const d=debutView(r,h),q=sdNewData(r,h,d);
  return q?join(q[3],(g,i)=>sdRow(sdData().newGroups[i][0],esc(sdRaw(g[1])),g[0]+'点分観測'))+sdFormula(q[3].map(g=>sdRaw(g[1])).join(' ＋ ')+' ≒ '+sdRaw(d.total))+sdNote('参考指数の丸め前各軸（表示は最大6桁）。市場点なし・正式等級未確定。') :sdRow('参考総合',esc(sdRaw(d.total)))+sdNote('詳細未接続・保留');
 }
 if(h.recoveryCandidate)return sdRow('暫定復旧能力',esc(sdRaw(h.recoveryCandidate.ability)))+sdRow('条件',sdNum(0))+sdRow('回顧（未評価）',sdNum(null))+sdRow('市場（HOLD）',sdNum(null))+sdFormula('91.83 ＋ 0 ＝ 91.83')+sdRow('参考総合',esc(sdRaw(h.scores[4])))+sdNote('回顧未評価・市場未加算。正式総合・固定済み発走前記録には反映しません。');
 const b=h.basic||{},a=score(h.scores[0]),c=score(h.scores[1]),rv=score(h.scores[2]),m=score(h.scores[3]),t=score(h.scores[4]),f=b.preMarket;
 let out=sdRow('能力',esc(sdRaw(a)))+sdRow('条件',sdNum(c))+sdRow('回顧（投入分）',sdNum(rv))+sdRow('固定市場前総合',esc(sdRaw(f)));
 if([a,c,rv,f].every(Number.isFinite)){
  const sum=a+c+rv;out+=sdFormula(sdRaw(a)+' ＋ '+sdRaw(c)+' ＋ '+sdRaw(rv)+' '+(Math.abs(sum-f)<=.00501?'≒':'≠')+' '+sdRaw(f));
  out+=sdNote(Math.abs(sum-f)<=.00501?'保存値精度で一致（表示は小数1桁）。':'保存値と内訳が一致しないため要確認。');
 }else out+=sdNote('欠測があるため加算過程は保留。');
 out+=sdRow('市場',sdNum(m),m==null?'未加算':'保存済み公開値')+sdRow('掲載総合',esc(sdRaw(t)));
 if(Number.isFinite(m)&&!Number.isFinite(f))out+=sdNote('市場点算出済みでも市場前総合欠測のため総合・順位・印は保留。');
 if(Number.isFinite(m)&&Number.isFinite(f)&&Number.isFinite(t))out+=sdFormula(sdRaw(f)+' ＋ '+sdRaw(m)+' '+(Math.abs(f+m-t)<=.00501?'≒':'≠')+' '+sdRaw(t));
 return out+sdNote('掲載値の説明のみ。正式総合ではありません。');
}
function sdMark(r,h){
 if(h.status)return sdNote('取消・除外：印対象外。');
 const d=isDebut(r)?debutView(r,h):null,mark=displayMark(r,h),rank=h.basic?.preRank,final=typeof BASIC_INFO!=='undefined'?BASIC_INFO[h.horseId]?.finalRank:null;
 if(typeof marketHold==='function'&&marketHold(r))return sdRow('掲載参考印',esc(mark))+sdRow('市場前参考順位',esc(rank??'―'))+sdNote(r.recoveryReference?'市場評価HOLD。能力復旧1頭を含む参考順位に再計算。正式・固定順位は変更しません。◎1位・○2位・▲3位・△4〜6位。7位以下は印なし。':'市場評価HOLD。市場前固定値のみを表示。市場反映後の順位は保存履歴に保持し、現行の参考印には使用しません。');
 if(staleScratch(r))return sdNote('取消反映後の参考順位は再計算待ち。印・穴・消しは保留。');
 return sdRow('掲載印',esc(mark))+(!d?sdRow('市場前参考順位',esc(rank??'―'))+sdRow('市場反映後参考順位',esc(final??'―')):'')+sdNote('参考順位による◎1位・○2位・▲3位・△4〜6位。新馬は同点に同じ印。穴・消しの数値境界は未承認のため未判定。正式印ではありません。');
}
function sdPanel(r,h,k){
 const labels={ability:'能力',condition:'条件',review:'回顧',market:'市場',total:'総合',mark:'印',d0:'調教',d1:'血統',d2:'厩舎',d3:'騎手'};
 const data=k==='ability'?sdAbility(h):k==='condition'?sdCondition(r,h):k==='review'?sdReview(h):k==='market'?sdMarket(r,h):k==='total'?sdTotal(r,h):k==='mark'?sdMark(r,h):/^d[0-3]$/.test(k)?sdNewGroup(r,h,+k[1]):'';
 return '<div class=sd-head><b>'+esc(labels[k]||'')+'の計算内訳</b><button type=button onclick="toggleScoreDetail(\''+k+'\')" aria-label="内訳を閉じる">閉じる ×</button></div>'+data;
}
function sdPaint(dlg,k){
 const panel=dlg.querySelector('#score-detail-panel'),r=detailNav?.r,h=r?.horses.find(t=>t.slot===detailNav.n);
 if(!panel||!h)return;
 const valid=k&&dlg.querySelector('[data-sd="'+k+'"]');k=valid?k:null;
 dlg.querySelectorAll('[data-sd]').forEach(b=>b.setAttribute('aria-expanded',String(b.dataset.sd===k)));
 panel.hidden=!k;panel.innerHTML=k?sdPanel(r,h,k):'';
 scoreDetailCurrent={race:r.id,key:k};
}
function toggleScoreDetail(key){const dlg=document.querySelector('dialog');if(!dlg||!detailNav)return;sdPaint(dlg,scoreDetailCurrent?.key===key?null:key)}
function initScoreDetail(dlg){const key=dlg.open&&scoreDetailCurrent?.race===detailNav?.r?.id?scoreDetailCurrent.key:null;sdPaint(dlg,key)}

