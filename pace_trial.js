// HQ28 pace trial v1. No mutation; no scoring or final recommendation.
const PACE_TRIAL=(()=>{
 const names=['逃げ','先行','中団','差し','追込'];
 const labels={H:'ハイ',MH:'ミドル寄りハイ',M:'ミドル',SM:'スロー寄りミドル',S:'スロー',HOLD:'保留'};
 const rank=['S','SM','M','MH','H'];
 const style=(n,p)=>p===1?0:4*(p-1)<=n-1?1:2*(p-1)<=n-1?2:4*(p-1)<=3*(n-1)?3:4;
 const eps=1e-9;
 const pace=(e,f)=>e>=2-eps&&f>=.4-eps?'H':e>=2-eps||f>=.4-eps?'MH':e<1-eps&&f<.25-eps?'S':e<1-eps||f<.25-eps?'SM':'M';
 const records=h=>{
  const slots=new Map();let broken=false;
  for(const t of h.runs||[]){if(!Number.isInteger(t.actualOrder)||t.actualOrder<1||t.actualOrder>3)continue;
   if(slots.has(t.actualOrder)){broken=true;continue}slots.set(t.actualOrder,t)}
  const n=Number.isInteger(h.actualHistoryCount)&&h.actualHistoryCount>0?Math.min(3,h.actualHistoryCount):3;
  const rows=[];
  for(const [i,t] of slots){if(i>n||t['着順']==null||!Number.isInteger(t['頭数'])||t['頭数']<1||typeof t['通過']!=='string'||!/^\d+(?:-\d+)*$/.test(t['通過']))continue;
   const p=t['通過'].split('-').map(Number);if(p.some(x=>x<1||x>t['頭数']))continue;
   rows.push({n:t['頭数'],p,first:style(t['頭数'],p[0]),id:t.runId})}
  return {n,rows:broken?[]:rows};
 };
 const position=(q,k)=>{const p=q.rows.filter(t=>k===0||t.p.length===4).map(t=>(t.p[k===0?0:k+1]-1)/Math.max(1,t.n-1));
  if(!p.length)return {mean:null,samples:0};
  return {mean:p.reduce((a,b)=>a+b,0)/p.length,samples:p.length};};
 const analyze=(r,debut)=>{
  const horses=r.horses.map(h=>{const q=debut?{n:0,rows:[]}:records(h),valid=q.rows.length,counts=names.map((_,i)=>q.rows.filter(t=>t.first===i).length);return {id:h.horseId,slot:h.slot,n:q.n,valid,counts,pos:[0,1,2].map(k=>position(q,k))}});
  if(debut||!horses.length)return {horses,code:'HOLD',reason:'新馬戦・過去通過なし',e:null,f:null,possible:[]};
  const N=horses.length, sum=fn=>horses.reduce((a,h)=>a+fn(h),0), loE=sum(h=>h.counts[0]/h.n),loF=sum(h=>(h.counts[0]+h.counts[1])/h.n)/N,missing=sum(h=>(h.n-h.valid)/h.n),hiE=loE+missing,hiF=loF+missing/N;
  const low=pace(loE,loF),high=pace(hiE,hiF);
  const validHorses=horses.filter(h=>h.valid).length;
  return {horses,code:validHorses&&low===high?low:'HOLD',reason:!validHorses?'通過情報なし':low!==high?'欠測により分類が変わる可能性':'',e:[loE,hiE],f:[loF,hiF],possible:rank.slice(rank.indexOf(low),rank.indexOf(high)+1),validHorses};
 };
 const band=p=>p===0?0:p<=.25?1:p<=.5?2:p<=.75?3:4;
 return {names,labels,rank,style,pace,records,analyze,band};
})();
if(typeof module!=='undefined')module.exports=PACE_TRIAL;
