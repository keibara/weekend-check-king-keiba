// Fictional, offline only
const styles=['逃げ','先行','中団','差し','追込'], plans=['的中重視','バランス','高配当','一撃']
const audit={version:'demo.1',source:'架空例',at:'2026-12-12T09:00:00+09:00'}
const reviews={},results={},pre=[],meetings=[]
for(const venue of ['中山','阪神']) {
 meetings.push({venue,天候:'晴れ',芝:'良',ダート:'稍重',クッション値:9.4,芝含水率:'12%',ダート含水率:null,時計傾向:'未判定',脚質傾向:'未判定',内外の有利不利:'未判定',出走取消:null,騎手変更:null,更新時刻:'12/12 09:00'})
 for(const [i,name] of ['冬空特別','雪明かりステークス','常緑カップ','3歳以上2勝クラス'].entries()){
 const id='demo-'+venue+(9+i)
 const horses=['アオノカナタ','ユキノシルエット','カゼノミナト','ヒカリノオト','ツキノアーチ','シロイコバト','ミナミノツバサ','アサノホシ'].map((n,j)=>{
 const horseId=id+'-'+(j+1)
 const runs=['11/21 東京 芝1600','10/10 京都 芝1800','09/12 中山 芝1600'].map((date,k)=>{
 const runId=horseId+'-past'+k
 if((j+k+i)%4!==3)reviews[runId]={...audit,horseId,grade:k===1?'暫定 B':'確定 A',note:['直線で進路が狭まる','先行して粘る','外を回って伸びる'][k],next:'広い直線'}
 return {runId,date,クラス:'1勝',人気:j+1,着順:(j+k)%8+1,着差:'0.0秒',上がり:'34.5秒',通過:'3-4',能力指数:83-k,レースレベル:'未判定'}
 })
 return {horseId,no:j+1,frame:j+1,name:n,weight:j%2?55:57,rider:['青木','高田','川野','小林'][j%4],runs,style:[1,3,2,0,1,4,2,null][j],dist:[[15,60,25,0,0],[0,0,25,60,15],[0,30,60,10,0],[80,20,0,0,0],[20,50,30,0,0],[0,0,0,20,80],[10,20,45,25,0],null][j],scores:[[82,76,82,72,79,68,74,null][j],[2,0,1,-1,2,null,1,0][j],[1,2,0,1,null,0,-1,0][j],null,[85,78,83,72,null,null,74,null][j]],mark:['◎','△','○','―','―','―','▲','―'][j],basis:['過去走指数参照','距離適性','各走の回顧参照','未判定']}
 })
 pre.push({...audit,id,venue,name,no:i+9,time:['14:10','14:45','15:25','16:05'][i],track:['芝 1600m','ダート 1800m','芝 2000m','ダート 1200m'][i],trust:[4,2,null,3][i],upset:[3,4,null,1][i],horses,pace:[null,null,null],pros:'1番　能力 82',cons:'4番　条件 −1',recommend:null,reason:null,bets:[[{role:'本線',type:'複勝',line:'1',count:1,yen:100}],[{role:'本線',type:'馬連',line:'1–3',count:1,yen:100},{role:'押さえ',type:'単勝',line:'1',count:1,yen:100},{role:'押さえ',type:'複勝',line:'1',count:1,yen:100}],[],[]]})
 if(!i)results[id]={...audit,at:'2026-12-12T14:20:00+09:00',order:'3 → 1 → 7',settled:[['的中',130,30],['的中',510,210]]}
 }
}
function freeze(o){if(o&&typeof o==='object'){Object.values(o).forEach(freeze);Object.freeze(o)}}
freeze(pre)
const summaries={}, analysis=[{},{}],currentReviews={}
