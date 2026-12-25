/* KING KEIBA WIN5 reference generator v1.0. Research only; no bet placement or production writes. */
(function(root,factory){const api=factory(); if(typeof module==="object"&&module.exports)module.exports=api;else root.KingWin5Reference=api;})(typeof globalThis!=="undefined"?globalThis:this,function(){
"use strict";
const CAP=[1,30,100,500];
const RATES={"1":[0.17692644034219426,0.309182806874156,0.41660637737898837,0.4991867252574277,0.576579335489285,0.6388923924504695,0.702006279503492,0.752247688910639,0.8116305351367987,0.8615524197277985,0.900472560385986,0.9245485871117143,0.9461316475876718,0.9667120728247507,0.9808058079521319,0.9872924980618297,0.9915384783555571,0.9915552954511438],"2":[0.17692644034219426,0.309182806874156,0.41660637737898837,0.4991867252574277,0.576579335489285,0.6388923924504695,0.702006279503492,0.752247688910639,0.8116305351367987,0.8615524197277985,0.900472560385986,0.9245485871117143,0.9461316475876718,0.9667120728247507,0.9808058079521319,0.9872924980618297,0.9915384783555571,0.9915552954511438],"3":[0.18661157284317625,0.30198725061234744,0.38615833106537983,0.4788467979986183,0.5546386626750686,0.6361928737412859,0.7141378985492077,0.7731022463206817,0.817506332823916,0.8504977285573723,0.8900888688843762,0.9197756819561622,0.9465766114681683,0.9677366173299558,0.9832295308476563,0.993081520715138,0.9972664182385329,0.9972664182385329],"4":[0.2755088089378491,0.38467322942302434,0.4971776241259424,0.6208347982343061,0.7322063361850073,0.7850404312668464,0.8368979257002227,0.8693796632680965,0.8999081995390446,0.9008848001875073,0.9304367358099926,0.9382495409976951,0.9638950740263291,0.9832708308918319,0.9852240321887574,0.9934470096488145,0.9944236102972773,0.9944236102972773],"5":[0.2755088089378491,0.38467322942302434,0.4971776241259424,0.6208347982343061,0.7322063361850073,0.7850404312668464,0.8368979257002227,0.8693796632680965,0.8999081995390446,0.9008848001875073,0.9304367358099926,0.9382495409976951,0.9638950740263291,0.9832708308918319,0.9852240321887574,0.9934470096488145,0.9944236102972773,0.9944236102972773]};
const VERSION="MISA_WIN5_CONFIDENCE_v1.0_20261226";
const uniq=x=>new Set(x).size===x.length;
const round=(x,n=12)=>Number(x.toFixed(n));
const finite=Number.isFinite;
function validate(legs){
 if(!Array.isArray(legs)||legs.length!==5)throw Error("WIN5公式5レースが必要");
 if(!legs.every(l=>typeof l.raceId==="string"&&l.raceId)||!uniq(legs.map(l=>l.raceId)))throw Error("レースID重複・不足");
 for(const l of legs){
  if(!Array.isArray(l.activeIds)||!l.activeIds.length||!uniq(l.activeIds)||l.activeIds.some(x=>typeof x!=="string"||!x))throw Error(l.raceId+": 有効出走集合が不正");
  if(l.type==="regular"){
   if(!Number.isInteger(l.stars)||l.stars<1||l.stars>5||!finite(l.trust)||l.trust<0||l.trust>100)throw Error(l.raceId+": 信頼度未算出");
   if(!Array.isArray(l.ranked)||!l.ranked.length||!uniq(l.ranked.map(x=>x.id))||l.ranked.some(x=>!l.activeIds.includes(x.id)||!finite(x.score)))throw Error(l.raceId+": 順位・有効出走集合不一致");
   if(l.ranked.some((x,i)=>i>0&&x.score>l.ranked[i-1].score))throw Error(l.raceId+": 順位逆転");
  }else if(l.type==="obstacle"||l.type==="newcomer"||l.type==="manual"){
   if(!Array.isArray(l.manualIds)||!l.manualIds.length||!uniq(l.manualIds)||l.manualIds.some(x=>!l.activeIds.includes(x)))throw Error(l.raceId+": 手動候補未登録・不正");
   const c=l.manualCounts||CAP.map((_,i)=>Math.min(l.manualIds.length,i<2?1:2));
   if(c.length!==4||c.some((n,i)=>!Number.isInteger(n)||n<1||n>l.manualIds.length||(i>0&&n<c[i-1])))throw Error(l.raceId+": 手動候補数不正");
  }else throw Error(l.raceId+": 種別不明");
 }
}
function lowFirst(legs){return legs.map((_,i)=>i).sort((a,b)=>(legs[a].type==="regular"?legs[a].trust:Infinity)-(legs[b].type==="regular"?legs[b].trust:Infinity)||a-b);}
function compareTie(a,b,order,legs){
 for(const i of order)if(i<a.ns.length&&i<b.ns.length&&a.ns[i]!==b.ns[i])return a.ns[i]-b.ns[i];
 // Boundary gap is report evidence; never adds extra unvalidated probability weight.
 return 0;
}
function allocate(legs,cap,stage,floor){
 const order=lowFirst(legs);
 let dp=new Map([[1,{v:0,ns:[]}]]);
 for(let i=0;i<legs.length;i++){
  const l=legs[i],min=floor[i],next=new Map();let options=[];
  if(l.type==="regular"){
   for(let k=min;k<=Math.min(18,l.ranked.length);k++)options.push([k,Math.log(RATES[l.stars][k-1])]);
  }else{
   const n=(l.manualCounts||CAP.map((_,j)=>Math.min(l.manualIds.length,j<2?1:2)))[stage];
   if(n>=min)options=[[n,0]];
  }
  for(const [p,x] of dp)for(const [k,q] of options){
   const cost=p*k;if(cost>cap)continue;const cand={v:x.v+q,ns:[...x.ns,k]},old=next.get(cost);
   if(!old||cand.v>old.v+1e-12||(Math.abs(cand.v-old.v)<=1e-12&&compareTie(cand,old,order,legs)>0))next.set(cost,cand);
  }
  dp=next;if(!dp.size)return null;
 }
 let best=null;
 for(const [points,x] of dp){
  let cand={...x,points};
  if(!best||round(cand.v)>round(best.v)||(round(cand.v)===round(best.v)&&(points<best.points||(points===best.points&&compareTie(cand,best,order,legs)>0))))best=cand;
 }
 return best;
}
function generate(legs,options={}){
 try{validate(legs);}catch(e){return {version:VERSION,status:"HOLD",reason:String(e.message),patterns:[],recommendedCap:null,highlightCap:null};}
 const opt=options||{};
 // Only for research. Source has ability-only retrospective samples and no validated 5-leg win day.
 let floor=[1,1,1,1,1],patterns=[];
 for(let i=0;i<CAP.length;i++){
  const cap=CAP[i],best=allocate(legs,cap,i,floor);
  if(!best){patterns.push({cap,status:"HOLD",reason:"固定手動候補と上限に適合する組合せなし"});continue;}
  floor=best.ns.slice();
  const selections=legs.map((l,j)=>{
   const k=best.ns[j],ranked=l.type==="regular",ids=ranked?l.ranked.slice(0,k).map(x=>x.id):l.manualIds.slice(0,k);
   const gap=ranked&&k<l.ranked.length?round(l.ranked[k-1].score-l.ranked[k].score,4):null;
   return {raceId:l.raceId,k,ids,stars:ranked?l.stars:null,trust:ranked?l.trust:null,boundaryGap:gap,manual:!ranked,lowSample:ranked&&[1,5].includes(l.stars)};
  });
  patterns.push({cap,status:"参考・仮想比較",points:best.points,costYen:best.points*100,counts:best.ns,selections,
   comparativeIndex:Math.exp(best.v),indexIsProbability:false,manualIncluded:selections.some(x=>x.manual)});
 }
 const warnings=[];
 if(!opt.targetListVerified)warnings.push("公式WIN5対象5R確認なし");
 if(!opt.prestartEvidenceVerified)warnings.push("発走前時点・市場馬場・取消・入力版の証跡未確認");
 if(legs.some(l=>l.type!=="regular"))warnings.push("手動別体系レースあり（比較指数に確率寄与なし）");
 if(legs.some(l=>l.type==="regular"&&([1,5].includes(l.stars)||l.ranked.length<l.activeIds.length)))warnings.push("信頼度小標本又は未算出馬あり");
 // User-selected ticket cap, never silently upgrade budget; highlight only among generated choices within it.
 let highlightCap=null;const budget=opt.maxPoints;
 if(Number.isInteger(budget)&&budget>0&&!warnings.length){
  const e=patterns.filter(p=>p.points!=null&&p.points<=budget&&p.cap<=budget);
  e.sort((a,b)=>round(b.comparativeIndex)-round(a.comparativeIndex)||a.points-b.points||a.cap-b.cap);
  if(e.length)highlightCap=e[0].cap;
 }
 return {version:VERSION,status:"研究参考・正式推奨HOLD",recommendedCap:null,highlightCap,
  highlightLabel:highlightCap!==null?"予算内の参考候補":"推奨保留",warnings,
  reason:"能力のみの過去探索。公式12月6開催の5レグ全捕捉0。推奨は別期間検証・責任者承認後。",
  patterns,meta:{caps:CAP.slice(),researchLink:"https://drive.google.com/file/d/1VzKcl9TJ_Z101HIBxKoEB_UPqfowiJ4A/view"}};
}
return Object.freeze({generate,VERSION});
});
