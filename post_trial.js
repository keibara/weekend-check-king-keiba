// Isolated post-race experiment. Does not mutate scores, masters or saved predictions.
(function(){
 const signedPt=n=>n==null?'―':(n>0?'+':'')+String(Number(n.toFixed(4)));
 function condition(r,h){
  const x=itData(r,h),label=x?.[2]||'保留';
  if(isDebut(r))return {raw:null,kind:'新馬別枠'};
  if(label.includes('競合'))return {raw:0,kind:'競合・試験0'};
  if(label.includes('減点候補'))return {raw:-0.5,kind:'減点候補・正式保留'};
  if(label.includes('参考強'))return {raw:0.5,kind:'参考強'};
  if(label.includes('参考中'))return {raw:0.25,kind:'参考中'};
  if(label.includes('強加点候補'))return {raw:1,kind:x?.[3]||'強候補'};
  if(label.includes('中加点候補'))return {raw:0.5,kind:x?.[3]||'中候補'};
  if(label==='中立（両方式中立）')return {raw:0,kind:'中立'};
  return {raw:null,kind:label==='対象外'?'対象外':'HOLD'};
 }
 function calculate(r){
  const evidence=FINAL_POP_TRIAL[r.date+'|'+r.venue+'|'+r.no],n=r.horses.filter(h=>!h.status).length;
  const rows=r.horses.map(h=>{
   const c=condition(r,h),pop=evidence?.pop?.[h.no],p=Number.isInteger(pop)&&pop>=1&&pop<=n?pop:null;
   const confidence=p!=null&&n>1?100*(n-p)/(n-1):null;
   const a=isDebut(r)?debutView(r,h).total:(itHas(r)?itAbility(r,h):null);
   const baseline=isDebut(r)?debutView(r,h).total:(itHas(r)?itTotal(r,h):null);
   const bonus=!isDebut(r)&&confidence!=null?0.5*confidence/100:0;
   const total=!h.status&&Number.isFinite(a)?a+(c.raw??0)*0.25+bonus:null;
   return {h,c,p,confidence,a,baseline,total,bonus,oldRank:null,newRank:null};
  });
  const order=(field)=>rows.filter(x=>!x.h.status&&Number.isFinite(x[field])).sort((a,b)=>b[field]-a[field]||((b.a??0)-(a.a??0))||a.h.slot-b.h.slot);
  const oldOrder=isDebut(r)?rows.filter(x=>!x.h.status&&Number.isFinite(x.baseline)).sort((a,b)=>b.baseline-a.baseline||a.h.slot-b.h.slot):
    itOrder(r).map(h=>rows.find(x=>x.h===h)).filter(x=>x&&!x.h.status&&Number.isFinite(x.baseline));
  oldOrder.forEach((x,i)=>x.oldRank=i+1);
  const pre=rows.filter(x=>!x.h.status&&Number.isFinite(x.a)).sort((a,b)=>(b.a+(b.c.raw??0)*0.25)-(a.a+(a.c.raw??0)*0.25)||b.a-a.a||a.h.slot-b.h.slot);
  order('total').forEach((x,i)=>x.newRank=i+1);
  const leader=pre[0],confidence=leader?.confidence??null;
  return {rows,leader,confidence,evidence};
 }
 function panel(r,i){
  const q=calculate(r),ranked=q.rows.filter(x=>x.oldRank!=null&&x.newRank!=null);
  const moved=ranked.filter(x=>x.oldRank!==x.newRank).length;
  const old=ranked.find(x=>x.oldRank===1),now=ranked.find(x=>x.newRank===1);
  const topChanged=!!old&&!!now&&old.h.horseId!==now.h.horseId;
  const level=q.confidence==null?'HOLD':Math.max(1,Math.min(5,Math.ceil(q.confidence/20)));
  const cell=x=>{const d=x.oldRank!=null&&x.newRank!=null?x.oldRank-x.newRank:null;
   const change=d==null?'―':d>0?'↑'+d:d<0?'↓'+(-d):'＝';
   const cls=d>0?'pt-up':d<0?'pt-down':'';
   return '<tr><td class="'+cls+'">'+(x.oldRank??'―')+'→'+(x.newRank??'―')+'<small>'+change+'</small></td>'+
    '<td title="'+esc(x.h.name)+'">'+esc(x.h.no??'―')+' '+esc(x.h.name)+'</td>'+
    '<td>'+(Number.isFinite(x.a)?x.a.toFixed(1):'―')+'</td>'+
    '<td class="'+(x.c.raw==null?'pt-held':'')+'">'+signedPt(x.c.raw)+'<small>'+esc(x.c.kind)+'</small></td>'+
    '<td>'+(x.confidence==null?'―':Math.round(x.confidence)+'%')+'<small>'+esc(signedPt(Number(x.bonus.toFixed(3))))+'</small></td>'+
    '<td>'+(x.total==null?'―':x.total.toFixed(1))+'</td></tr>';
  };
  const ordered=[...q.rows].sort((a,b)=>(a.newRank??999)-(b.newRank??999)||(a.h.no??a.h.slot)-(b.h.no??b.h.slot));
  return '<details class="pt-panel" id="post-trial-'+i+'" open><summary>事後試算｜条件・確定人気・順位差分</summary>'+
   '<p class=pt-warning>確定単勝人気を使う事後試算です。発走前予測の成績や正式配点には反映しません。</p>'+
   '<p><b>レース信頼度 '+level+' / 5</b>　'+(q.confidence==null?'保留':Math.round(q.confidence)+'%')+
   '　基準馬 '+esc(q.leader?.h.name||'―')+'（確定 '+esc(q.leader?.p??'―')+'番人気）</p>'+
   '<p>順位変動 '+moved+'/'+ranked.length+'頭、首位交代 '+(topChanged?'あり':'なし')+'。比較可能な馬のみ集計。</p>'+
   '<p>列は現行→試験順位。条件は C1 原点、信頼欄の小字は加算点です。</p>'+
   '<table class=pt-table><thead><tr><th>順位差</th><th>馬番・馬名</th><th>能力</th><th>条件</th><th>信頼</th><th>試験総合</th></tr></thead><tbody>'+
   ordered.map(cell).join('')+'</tbody></table>'+
   '<details><summary>試験定義・保留の扱い</summary><ul>'+
   '<li>条件原点：強 +1、中 +0.5。参考強 +0.5、参考中 +0.25。減点候補 −0.5。競合は試験のみ 0、両方式中立は 0。</li>'+
   '<li>HOLD・未確認・対象外は原点なし。総合への寄与を省略し、部分評価とします。減点・競合・参考候補の正式採用は保留。新馬は専用評価を維持します。</li>'+
   '<li>信頼度は確率ではありません。人気順位の指標は 100 × (頭数 − 単勝人気) / (頭数 − 1)。レース値は条件加算後・人気加算前の首位馬の指標です。20%刻みで1〜5段階。</li>'+
   '<li>通常戦の試験総合＝能力＋条件原点×0.25＋信頼指標÷100×0.5。従来の市場点は置換し、二重加算しません。新馬は専用点のみで、人気加算しません。</li>'+
   '<li>能力欠測・取消・除外は順位保留。同点は能力、登録順。確定人気未接続時は信頼加算なしの部分参考です。</li></ul>'+
   (q.evidence?'<a class=pt-link target="_blank" rel="noopener" href="'+esc(q.evidence.source)+'">JRA確定結果・単勝人気</a>':'<p>確定人気原票未接続</p>')+'</details></details>';
 }
 window.postTrialAudit=calculate;
 const oldSort=sortRows;
 sortRows=function(i,k,d){
  oldSort(i,k,d);
  if(typeof kfTotal==='function')return;
  const r=races[i],list=document.getElementById('list'+i);if(!r||!list||!/^2026-12-(19|20)$/.test(r.date))return;
  document.getElementById('post-trial-'+i)?.remove();list.insertAdjacentHTML('afterend',panel(r,i));
 };
 const oldCourse=integratedCourse;
 integratedCourse=function(r){
  const m=String(itTrack(r)||'').match(/(芝|ダート)\s*(\d+)\s*m/);if(!m)return oldCourse(r);
  const c=INTEGRATED_COURSES[r.venue+'|'+m[1]+'|'+m[2]];
  const url=new URL(location.href);url.searchParams.set('course',[r.venue,m[1],m[2]].join('|'));
  return '<details class="evidence-summary"><summary>今回のコース特徴</summary><p class=pt-course-note>'+
    esc(r.venue+' '+m[1]+m[2]+'m')+(c?'、'+esc(c.direction)+'回り・直線'+esc(c.straight??'未確認')+'m・坂'+esc(c.hill)+'、'+esc(c.keywords||''):'、台帳接続保留')+
    '</p><p><a class=pt-link data-course-link="'+r.id+'" href="'+esc(url.href)+'">コース解説へのリンク</a></p>'+
    '<p class=sub>内外・使用内柵は発走前確認が必要です。既存台帳の参考表示です。</p></details>';
 };
 document.addEventListener('click',e=>{
  const a=e.target.closest?.('[data-course-link]');if(!a)return;
  const i=races.findIndex(r=>r.id===a.dataset.courseLink);if(i>=0){e.preventDefault();openCourse(i)}
 });
 const course=new URL(location.href).searchParams.get('course');
 if(course){const [venue,surface,distance]=course.split('|');if(venue&&['芝','ダート'].includes(surface)&&Number.isFinite(+distance)){
  cv=venue;cs=surface;courseTarget={venue,surface,distance:+distance};page=5;draw();
 }}
 function reviewText(el){
  const t=el.textContent.trim(),old=/^旧/.test(t),m=t.match(/^(?:旧\s*)?[（(]?([+−-]?\d+(?:\.\d+)?)[）)]?$/);
  if(!m||el.childElementCount)return;
  const n=Math.sign(Number(m[1].replace('−','-')))*Math.round(Math.abs(Number(m[1].replace('−','-'))));
  const s=(n>0?'+':'')+String(n);const v=old?'（'+s+'）':s;
  if(v!==t)el.textContent=v;
 }
 function refresh(){
  if(window.kingCurrentWeekActive)return;
  document.querySelectorAll('.horse > .score-review').forEach(reviewText);
  document.querySelectorAll('.sd-table td button[data-sd="review"]').forEach(el=>{
   for(const n of el.childNodes){if(n.nodeType!==3)continue;const t=n.textContent.trim(),m=t.match(/^(?:旧\s*)?[（(]?([+−-]?\d+(?:\.\d+)?)[）)]?$/);if(!m)continue;
    const v=Math.sign(Number(m[1].replace('−','-')))*Math.round(Math.abs(Number(m[1].replace('−','-'))));
    const s=(v>0?'+':'')+v;n.textContent=t.startsWith('旧')?'（'+s+'）':s;
   }
  });
 }
 let pending=false;new MutationObserver(()=>{if(!pending){pending=true;setTimeout(()=>{pending=false;refresh()},0)}}).observe(document.body,{childList:true,subtree:true});
 refresh();
})();
