// Link saved review contributions to the matching horse. No ability calculation.
(function(){
 const priorPanel=sdReview,priorTable=scoreDetailTable;
 function linked(r,h){
  const b=h.basic||{}, target=String(r.date||'');
  const evidence=(h.runs||[]).filter(t=>{
   const v=reviews[t.runId], created=String(v?.created||'').match(/^\d{4}-\d{2}-\d{2}/)?.[0], date=String(t.date||'').slice(0,10);
   return String(t.runId||'').startsWith(h.horseId+'-')&&Number.isInteger(t.actualOrder)&&t.actualOrder>=1&&t.actualOrder<=3&&date&&date<target&&v&&created&&created<target;
  });
  if(h.status)return {point:null,reason:'出走状態により保留',evidence};
  if(!evidence.length)return {point:null,reason:'対象日前の回顧根拠なし',evidence};
  if(!Number.isFinite(b.reviewUsed))return {point:null,reason:'保存済み投入点なし',evidence};
  return {point:b.reviewUsed,reason:'保存済み旧方式の投入点',evidence,ref:b.reviewRef};
 }
 const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
 const fmt=n=>n==null?'―':(n>0?'+':'')+String(n);
 sdReview=function(h){
  const r=pre.find(x=>x.horses.includes(h));
  if(!r)return priorPanel(h);
  const v=linked(r,h);
  return '<div class="sd-sub">馬別回顧点｜保存済み参考値</div>'+
   '<div class="sd-row"><div><b>'+esc(h.name)+'</b><p>'+esc(v.reason)+'</p></div><span>'+esc(fmt(v.point))+'</span></div>'+
   '<p class="sd-note">回顧根拠 '+v.evidence.length+'走。投入点は馬別保存値で、各走の新8段階への換算や能力点との再計算は行っていません。</p>'+
   priorPanel(h);
 };
 scoreDetailTable=function(r,h){
  let html=priorTable(r,h);
  if(isDebut(r))return html;
  const v=linked(r,h),old=sdButton('review',signed(h.scores[2]),'回顧');
  const value=v.point==null?'<span class="miss">―</span>':sdNum(v.point);
  return html.replace(old,sdButton('review',value,'回顧'));
 };
})();
