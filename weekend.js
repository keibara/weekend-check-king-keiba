// Display-only data snapshot. No scoring, no executable research logic.
const styles=['逃げ','先行','中団','差し','追込'],plans=['的中重視','バランス','高配当','一撃']
let pre=[];const reviews={},results={},summaries={},analysis=[{},{}],currentReviews={}
const audit={version:'20261217-thu-display.1',at:'2026-12-17 19:45 JST',source:'JRA木曜取得出馬表'}
const days=['2026-12-19','2026-12-20']
const venues=['中山','中京','阪神']
const meetings=days.flatMap(date=>venues.map(venue=>({date,venue,天候:null,芝:null,ダート:null,クッション値:null,芝含水率:null,ダート含水率:null,時計傾向:null,脚質傾向:null,内外の有利不利:null,出走取消:'未確認',騎手変更:'未確認',更新時刻:audit.at})))
function freeze(o){if(o&&typeof o==='object'){Object.values(o).forEach(freeze);Object.freeze(o)}}
function initializeWeekend(){
 for(const r of pre){
  Object.assign(r,{version:audit.version,at:audit.at,trust:null,upset:null,pace:[null,null,null],pros:null,cons:null,recommend:null,reason:null,bets:[[],[],[],[]]})
  for(const h of r.horses){
   Object.assign(h,{style:null,dist:null,scores:[null,null,null,null,null],mark:'―',basis:[]})
   for(const t of h.runs)if(t.review){reviews[t.runId]=t.review;delete t.review}
  }
 }
 if(typeof applyBasicInfo==='function')applyBasicInfo()
 if(typeof applyMarketHoldDisplay==='function')applyMarketHoldDisplay()
 freeze(pre);freeze(reviews)
}
