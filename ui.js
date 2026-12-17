const $=s=>document.querySelector(s), tabs=['開催情報','レース','買い目・結果','分析','コース解説'],heads=['能力','条件','回顧','市場','総合力'],colors=['#dc583c','#dfac32','#259983','#367ec8','#8563bd']
let page=1,v=0,race=0,plan=1,scope=0,ci=0,loaded
const join=(a,f)=>a.map(f).join(''), val=x=>x==null?'未取得':typeof x!=='object'?x:x.state==='確定値'?x.value:x.state==='暫定値'?'暫定 '+x.value:x.state,row=(k,x)=>'<div class=row><span>'+k+'</span><b>'+val(x)+'</b></div>',rows=o=>join(Object.entries(o),([k,x])=>row(k,x)),fold=(k,x)=>'<details><summary>'+k+'</summary>'+x+'</details>',card=(k,x)=>'<section><h3>'+k+'</h3>'+x+'</section>'
const buttons=(a,n,fn)=>join(a,(x,i)=>'<button class="'+(i===n?'on':'')+'" aria-pressed="'+(i===n)+'" onclick="'+fn+'('+i+')">'+x+'</button>')
const pick=(...args)=>'<div class=pick>'+buttons(...args)+'</div>'
const select=(a,n,fn)=>'<select aria-label="表示対象" onchange="'+fn+'(this.selectedIndex)">'+join(a,(x,i)=>'<option '+(i===n?'selected':'')+'>'+x+'</option>')+'</select>'
const venue=i=>{v=i;race=0;draw()},tabTo=i=>{page=i;draw()},choose=i=>{race=i;draw()},changePlan=i=>{plan=i;draw()},changeScope=i=>{scope=i;draw()},course=i=>{ci=i;draw()}
const stars=(n,c)=>n==null?'<span class=off>―</span>':'<b class='+c+' aria-label="'+n+' / 5">'+'★'.repeat(n)+'☆'.repeat(5-n)+'</b>'
const status=r=>'<div class=stats><span>本命信頼度 '+stars(r.trust,'gold')+'</span><span>波乱度 '+stars(r.upset,'red')+'</span><span>前走回顧 '+r.horses.filter(h=>reviews[h.runs[0]?.runId]).length+'/'+r.horses.length+'</span></div>'
function listing(r,i){
return '<details ontoggle="expand(this,'+i+')"><summary class=head><div class=flex><b class=num>'+r.no+'R</b><strong>'+r.name+'</strong><time>'+r.time+'</time></div><div class=sub><b class='+(r.track.startsWith('芝')?'grass':'sand')+'>'+r.track+'</b>　'+r.horses.length+'頭　結果 '+(results[r.id]?'済':'未')+'　回顧 '+(currentReviews[r.id]?'済':'未')+'</div>'+status(r)+'</summary><div></div></details>'
}
const box=h=>'<span class=box style="background:'+['#ffffff','#1f2937','#dc2626','#1d4ed8','#facc15','#16a34a','#f97316','#f9a8d4'][h.frame-1]+';color:'+([2,3,4,6,7].includes(h.frame)?'#fff':'#111827')+'">'+h.no+'</span>'
let races
function expand(el,i){
if(!el.open||!el.isConnected)return
race=i; if(el.lastElementChild.childElementCount)return
const r=races[i], group=n=>join(r.horses.filter(h=>h.style===n),h=>'<button aria-label="'+h.name+' 詳細" onclick="horse('+i+','+h.no+')">'+box(h)+'</button>')
el.lastElementChild.innerHTML='<div class=flex><h3>出馬表</h3><button class=printbtn onclick="printRace('+i+')">印刷</button></div><div id="list'+i+'"></div>'+fold('展開予測・脚質配置図','<p>'+join(r.pace,(x,j)=>'SMH'[j]+'　'+(x??'―')+'　　')+'</p><div class=map>'+join(styles,(s,j)=>'<div style="border-top:4px solid '+colors[j]+'">'+s+'<br>'+r.horses.filter(h=>h.style===j).length+'頭'+group(j)+'</div>')+'</div>不明 '+group(null))+fold('買い目（仮データ）',join(plans,(p,j)=>row(p,r.bets[j].map(b=>b.role+' '+b.type+' '+b.line+' / '+b.count+'点').join(' / ')||'未設定'))+'<button onclick="choose('+i+');tabTo(2)">買い目・結果を開く</button>')
sortRows(i,-1,1)
}
function printRace(i){
const r=races[i];let area=$('#print-area')
if(!area){area=document.createElement('div');area.id='print-area';document.body.append(area)}
const clone=$('#list'+i).cloneNode(true)
clone.querySelectorAll('button').forEach(b=>{const d=document.createElement(b.className==='horse'?'div':'span');d.className=b.className;d.innerHTML=b.innerHTML;b.replaceWith(d)})
area.innerHTML='<div class=print-head><span class=print-guide>出馬表（全頭）の印刷プレビューです。「印刷・PDF保存」からこの表だけを印刷できます。</span><button class=printbtn onclick="window.print()">印刷・PDF保存</button><button class=printbtn onclick="closePrint()">閉じる</button></div><div class=print-body><div class=print-title>'+r.venue+' '+r.no+'R '+r.name+'　'+r.time+'　'+r.track+'　'+r.horses.length+'頭</div><div class=print-sub>週末チェック きんぐ競馬（試験版）／仮データ表示例・実際の予想には使用できません</div>'+clone.innerHTML+'</div>'
area.classList.add('show');area.scrollTop=0;document.body.style.overflow='hidden'
}
function closePrint(){const a=$('#print-area');if(a){a.classList.remove('show');a.innerHTML=''}document.body.style.overflow=''}
function score(x){
 if(Number.isFinite(x))return x
 return ['確定値','暫定値'].includes(x?.state)&&Number.isFinite(x.value)?x.value:null
}
function compare(k,d){return(a,b)=>{
let x=k<0?a.no:score(a.scores[k]),y=k<0?b.no:score(b.scores[k])
return (x==null||y==null?Number(x==null)-Number(y==null):d*(x-y))||a.no-b.no
}}
/* ランク色: データ側に等級（rank/grade等）があればそちらを優先する。
   等級がない場合は仮データ用暫定閾値で色付けする（表示のみ・採点には影響しない）。
   暫定閾値は仮データ分布（能力68〜82・総合力72〜85）から S>=82 / A78-81 / B74-77 / C70-73 / D<=69。
   実データ接続時は等級優先へ移行し、この暫定閾値は使わない */
const provRank=v=>v==null?'':v>=82?'S':v>=78?'A':v>=74?'B':v>=70?'C':'D'
const rankOf=(x,r)=>{const g=(x&&typeof x==='object'&&(x.rank||x.grade))||r;return /^[SABCD]$/.test(g||'')?g:provRank(score(x))}
/* 条件・回顧・市場: プラス緑・マイナス赤・0灰、表記は +1 / -2 / 0、欠測は ― */
const signed=x=>{const v=score(x);return v==null?'<span class=miss>―</span>':'<span class='+(v>0?'pos':v<0?'neg':'zero')+'>'+(v>0?'+':'')+v+'</span>'}
function sortRows(i,k,d){
const label=(x,j)=>'<button class="'+(j===k?'on':'')+'" onclick="sortRows('+i+','+j+','+(j===k?-d:-1)+')">'+x+(j===k?(d===1?'↑':'↓'):'')+'</button>'
$('#list'+i).innerHTML='<div class=table><div class=sort>'+label('馬番',-1)+'<small>脚質</small>'+join(heads,label)+'<span>印</span></div>'+join([...races[i].horses].sort(compare(k,d)),h=>'<button class=horse onclick="horse('+i+','+h.no+')">'+box(h)+'<strong><span class=hname>'+h.name+'</span><span class=wj><span class=rider>'+h.rider+'</span><b>'+h.weight+'</b></span></strong><em class="rk'+rankOf(h.scores[4],h.totalRank||h.overallRank)+'">'+(score(h.scores[4])??'―')+'</em><i class="'+({'◎':'mk1','○':'mk2','△':'mk3','▲':'mk-ippatsu'}[h.mark]||'')+'">'+h.mark+'</i><small>'+h.runs.filter(t=>reviews[t.runId]).length+'/3</small><span class=bar>'+join(h.dist||[],(x,j)=>'<span style="width:'+x+'%;background:'+colors[j]+'"></span>')+'</span><span class="ab rk'+rankOf(h.scores[0],h.abilityRank)+'">'+(score(h.scores[0])??'―')+'</span>'+join(h.scores.slice(1,4),signed)+'</button>')+'</div>'
}
function horse(i,n){
const r=races[i],h=r.horses.find(t=>t.no===n),dlg=$('dialog')
dlg.innerHTML='<div class=flex>'+box(h)+'<h2>'+h.name+'</h2><button onclick="this.closest(\'dialog\').close()">閉じる ×</button></div>'+h.weight+'kg　'+h.rider+'　総合力 '+(score(h.scores[4])??'―')+'　'+h.mark+(r.pros?.startsWith(h.no+'番')?row('好材料（表示例）',r.pros):'')+(r.cons?.startsWith(h.no+'番')?row('懸念材料（表示例）',r.cons):'')+'<p>'+join(styles,(s,j)=>s+' '+(h.dist?h.dist[j]+'%':'―')+'　')+'</p><h3>直近3走と回顧</h3>'+join(h.runs,t=>{
const a=reviews[t.runId]
return '<div class=run><b>'+t.date+'m　'+t.クラス+'　'+t.着順+'着</b><br>'+t.人気+'人気　着差 '+t.着差+'　上がり '+t.上がり+'　通過 '+t.通過+'<br>指数 '+t.能力指数+'　レベル '+t.レースレベル+'<p>回顧 '+(a?a.grade+'　'+a.note+'<br>次走注目　'+a.next:'未取得')+'</p></div>'
})+join(h.basis,(b,j)=>fold(heads[j]+'　'+val(h.scores[j]??'未判定'),b))+fold('監査情報',rows({レース:r.id,馬:h.horseId,取得:r.at,版:r.version,出典:r.source,過去走:h.runs.map(t=>t.runId).join(' / ')}))
dlg.showModal();dlg.scrollTop=0
}
const metrics=(keys,data={})=>join(keys.split(' '),k=>row(k,data[k]))
function bets(){
const r=races[race],a=results[r.id],s=a?.settled?.[plan]
return select(races.map(t=>t.no+'R '+t.name),race,'choose')+status(r)+card('買い目スタイル',pick(plans,plan,'changePlan')+row('暫定推奨',r.recommend??'未判定')+row('理由',r.reason??'未判定')+fold('4スタイルを比較',join(plans,(p,j)=>row(p,r.bets[j].map(b=>b.type+' '+b.yen+'円').join(' / ')||'未設定'))))+'<div class=grid>'+card('発走前 · '+plans[plan],join(['本線','押さえ'],role=>'<h3>'+role+'</h3>'+(join(r.bets[plan].filter(b=>b.role===role),b=>row(b.type+' '+b.line,b.count+'点　仮想 '+b.yen+'円'))||'未設定')))+card('確定結果',rows({着順:a?.order,的中判定:s?.[0],払戻金:s&&s[1]+'円',仮想収支:s&&s[2]+'円'}))+'</div>'+card('仮想成績',metrics('対象レース数 的中数 的中率 回収率 仮想購入総額 仮想払戻総額 累積仮想収支',summaries.total)+join(['スタイル別','券種別','本命信頼度別','波乱度別','信頼度 × 波乱度','本線のみ / 本線＋押さえ'],k=>fold(k,rows(summaries[k]||{成績:null}))))
}
function research(){
const a=analysis[scope]
return pick(['探索研究','正式な独立検証'],scope,'changeScope')+card(scope?'正式検証対象外 · 仮データ':'探索研究',metrics('対象レース数 対象頭数 勝率 複勝率 回収率',a)+join(['総合力順位別','能力評価別','条件評価別','回顧評価別','市場評価別','本命信頼度の精度','波乱度の精度','予想印別','評価方式・バージョン別比較'],k=>fold(k,metrics('対象レース数 対象頭数 勝率 複勝率 回収率',a[k]))))
}
function courses(){
if(!loaded){loaded=true;const script=document.createElement('script');script.src='courses.js';script.onload=()=>{if(page===4)draw()};script.onerror=()=>{$('main').textContent='コース資料を開けません。ファイル一式を展開してください。'};document.head.append(script);return '読込中'}
if(typeof archive==='undefined')return '読込中'
const c=archive.courses[ci],s=c.stats
const feat=(c.straight==null||c.elevDiff==null)?'<p class=course-straight-note>直線コース</p>':'<div class=course-nums><div class=course-num><span class=course-num-l>最後の直線</span><span class=course-num-v>'+c.straight+'<span class=course-num-u>m</span></span></div><div class=course-num><span class=course-num-l>高低差</span><span class=course-num-v>'+c.elevDiff+'<span class=course-num-u>m</span></span></div></div>'
const kw=c.keywords?'<div class=course-kwchips>'+String(c.keywords).split('・').map(k=>'<span class=ckw>'+k.trim()+'</span>').join('')+'</div>':''
return select(archive.courses.map(t=>t.course),ci,'course')+'<p class=course-count>全'+archive.courses.length+'コース</p>'+card(c.course,'<div class=course-sub>'+[c.venue,c.surface+c.distance+'m',c.direction+'回り',c.turn,'坂 '+val(c.hill)].join('　')+'</div><h4 class=course-sec-h>コースの特徴</h4>'+feat+(kw?'<h4 class=course-sec-h>攻略ポイント</h4>'+kw:'')+'<p class=course-text>'+c.text+'</p>')+card('掲載成績 · 参考値',s?.groups?'<small>'+s.note+'</small>'+join([{title:'脚質別',rows:s.styles},...s.groups],g=>fold(g.title,join(g.rows,t=>row(t.name,t.missing||[t.starts+'走','勝 '+(t.win??'―')+'%','複 '+(t.place??'―')+'%'].join('　')))))+'<p>'+s.source+'</p>':val(s?.status)) +archive.source
}
function draw(){
races=pre.filter(r=>r.venue===meetings[v].venue)
$('#mode').textContent='試験版 / '+(page===4?'既存公開資料':'仮データ')
$('nav').innerHTML=buttons(tabs,page,'tabTo')
$('main').innerHTML=(page<3?'<div class=flex><h2>12/12 土</h2>'+pick(meetings.map(m=>m.venue),v,'venue')+'</div>':'<h2>'+tabs[page]+'</h2>')+[
()=>{let {venue,天候,芝,ダート,クッション値,芝含水率,ダート含水率,...rest}=meetings[v];return '<div class=grid>'+card(venue+'競馬場　'+天候,rows({芝,ダート,クッション値,芝含水率,ダート含水率}))+card('馬場傾向・変更情報',rows(rest))+'</div>'},
()=>'<section>'+join(races,listing)+'</section><small>― 未判定・欠損　／　星・点数・印は表示例</small>',bets,research,courses][page]()
}
draw()

