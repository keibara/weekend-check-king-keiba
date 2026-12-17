const $=s=>document.querySelector(s), tabs=['開催情報','レース','買い目・結果','分析','コース解説'],heads=['能力','条件','回顧','市場','総合力'],colors=['#dc583c','#dfac32','#259983','#367ec8','#8563bd']
let page=1,v=0,race=0,plan=1,scope=0,ci=0,loaded,cv='東京',cs='all'
const join=(a,f)=>a.map(f).join(''), val=x=>x==null?'未取得':typeof x!=='object'?x:x.state==='確定値'?x.value:x.state==='暫定値'?'暫定 '+x.value:x.state,row=(k,x)=>'<div class=row><span>'+k+'</span><b>'+val(x)+'</b></div>',rows=o=>join(Object.entries(o),([k,x])=>row(k,x)),fold=(k,x)=>'<details><summary>'+k+'</summary>'+x+'</details>',card=(k,x)=>'<section><h3>'+k+'</h3>'+x+'</section>'
const buttons=(a,n,fn)=>join(a,(x,i)=>'<button class="'+(i===n?'on':'')+'" aria-pressed="'+(i===n)+'" onclick="'+fn+'('+i+')">'+x+'</button>')
const pick=(...args)=>'<div class=pick>'+buttons(...args)+'</div>'
const select=(a,n,fn)=>'<select aria-label="表示対象" onchange="'+fn+'(this.selectedIndex)">'+join(a,(x,i)=>'<option '+(i===n?'selected':'')+'>'+x+'</option>')+'</select>'
const venue=i=>{v=i;race=0;draw()},tabTo=i=>{page=i;draw()},choose=i=>{race=i;draw()},changePlan=i=>{plan=i;draw()},changeScope=i=>{scope=i;draw()},course=i=>{ci=i;draw()},cvenue=x=>{cv=x;draw()},csurf=x=>{cs=x;draw()}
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
dlg.innerHTML='<div class=flex>'+box(h)+'<h2>'+h.name+'</h2><button onclick="this.closest(\'dialog\').close()">閉じる ×</button></div>'+h.rider+'　'+h.weight+'kg'+'　総合力 '+(score(h.scores[4])??'―')+'　'+h.mark+(r.pros?.startsWith(h.no+'番')?row('好材料（表示例）',r.pros):'')+(r.cons?.startsWith(h.no+'番')?row('懸念材料（表示例）',r.cons):'')+'<p>'+join(styles,(s,j)=>s+' '+(h.dist?h.dist[j]+'%':'―')+'　')+'</p><h3>直近3走と回顧</h3>'+join(h.runs,t=>{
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
/* コース解説: 既存サイトのコース解説タブ構成を再現（競馬場チップ＋芝/ダート切替＋件数＋一覧＋解説展開）。
   データは courses.js（既存公開資料）のみ。コース図は素材がないためデータ項目に基づく自作模式図SVG */
const VENUE_MAJOR=['東京','中山','中京','京都','阪神'],VENUE_LOCAL=['札幌','函館','福島','新潟','小倉']
const esc=s=>String(s??'').replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]))
function subLine(c){
 const parts=[]
 if(c.band==='直線'||c.turn==='直線')parts.push('直線コース')
 else if(c.direction)parts.push(c.direction+'回り')
 if(c.surface&&c.distance!=null)parts.push(c.surface+c.distance+'m')
 if(c.band&&c.band!=='直線')parts.push('直線バンド'+c.band)
 if(c.turn==='内')parts.push('内回り')
 else if(c.turn==='外')parts.push('外回り')
 else if(c.turn==='外→内')parts.push('外→内回り')
 return parts.join('・')
}
function courseMap(venue,all){
 const cs=all.filter(c=>c.venue===venue),dir=cs[0]?.direction||'',hill=cs[0]?.hill||''
 const turns=[...new Set(cs.map(c=>c.turn))],hasInOut=turns.includes('内')&&turns.includes('外')
 const turfStraight=cs.filter(c=>c.surface==='芝'&&c.straight).map(c=>c.straight)
 const straight=turfStraight.length?Math.max(...turfStraight):null
 const hasDirt=cs.some(c=>c.surface==='ダート'),hasStraightCourse=turns.includes('直線')
 /* 模式図: 芝=外側の緑、ダート=内側の茶。内/外回りがある場は芝を2重に描く。矢印は回り方向（左回り=反時計回り） */
 const oval=(rx,ry,color,w,dash)=>'<ellipse cx="160" cy="78" rx="'+rx+'" ry="'+ry+'" fill="none" stroke="'+color+'" stroke-width="'+w+'"'+(dash?' stroke-dasharray="5 4"':'')+'/>'
 const arrow=dir==='左'
  ?'<path d="M196 22 L172 14 L180 34 Z" fill="#1f4fc4"/>'
  :'<path d="M124 22 L148 14 L140 34 Z" fill="#1f4fc4"/>'
 return '<figure class=course-map><svg viewBox="0 0 320 170" role="img" aria-label="'+venue+'競馬場 コース模式図（'+dir+'回り）">'
  +(hasInOut?oval(138,58,'#16a34a',9)+oval(122,46,'#4ade80',7):oval(132,54,'#16a34a',11))
  +(hasDirt?oval(hasInOut?104:112,hasInOut?34:38,'#b45309',8):'')
  +(hasStraightCourse?'<line x1="30" y1="152" x2="290" y2="152" stroke="#16a34a" stroke-width="7"/><text x="160" y="166" text-anchor="middle" class=cm-t>芝直線コースあり</text>':'')
  +arrow
  +'<line x1="205" y1="'+(hasInOut?128:124)+'" x2="205" y2="'+(hasInOut?146:142)+'" stroke="#dc2626" stroke-width="3"/><text x="212" y="'+(hasInOut?142:138)+'" class=cm-g>ゴール</text>'
  +'<text x="160" y="74" text-anchor="middle" class=cm-v>'+venue+'</text>'
  +'<text x="160" y="92" text-anchor="middle" class=cm-t>'+dir+'回り'+(straight?'・最後の直線 最大'+straight+'m':'')+'</text>'
  +'<text x="160" y="106" text-anchor="middle" class=cm-t>坂 '+esc(hill)+(hasInOut?'・内回り/外回り':'')+'</text>'
  +'<text x="26" y="30" class=cm-l fill="#16a34a">芝</text>'
  +(hasDirt?'<text x="26" y="48" class=cm-l fill="#b45309">ダート</text>':'')
  +'</svg><figcaption>'+venue+'競馬場 コース模式図（形状は模式・直線長/回り/坂はコース資料の値）</figcaption></figure>'
}
function statsTable(title,rows){
 let h='<table class=cstats-table><tr><th>'+esc(title)+'</th><th>勝率</th><th>複勝率</th><th>出走</th></tr>'
 ;(rows||[]).forEach(r=>{
  if(r.missing)h+='<tr><td>'+esc(r.name)+'</td><td colspan="3">'+esc(r.missing)+'</td></tr>'
  else if(!r.starts)h+='<tr><td>'+esc(r.name)+'</td><td colspan="3">実績なし</td></tr>'
  else h+='<tr><td>'+esc(r.name)+(r.starts<20?'<span class=cstats-few>少数</span>':'')+'</td><td>'+esc(r.win)+'%</td><td>'+esc(r.place)+'%</td><td>'+esc(r.starts)+'</td></tr>'
 })
 return h+'</table>'
}
function statsHtml(c){
 if(!c.stats)return ''
 const st=c.stats
 if(st.status)return '<p class=cstats-note>過去3年の成績：'+esc(st.status)+'</p>'
 let h='<h4 class=course-sec-h>過去3年の成績</h4><p class=cstats-note>'+esc(st.note)+'</p>'+statsTable('脚質',st.styles)
 ;(st.groups||[]).forEach(g=>{h+=fold(g.label,statsTable(g.title,g.rows))})
 if(st.source)h+='<p class=cstats-src>'+esc(st.source)+'</p>'
 return h
}
function toggleCourse(btn){
 const body=btn.parentNode.querySelector('.course-body'),open=body.hidden
 body.hidden=!open;btn.setAttribute('aria-expanded',open)
 btn.querySelector('.course-toggle').textContent=open?'閉じる －':'解説 ＋'
}
function courses(){
if(!loaded){loaded=true;const script=document.createElement('script');script.src='courses.js';script.onload=()=>{if(page===4)draw()};script.onerror=()=>{$('main').textContent='コース資料を開けません。ファイル一式を展開してください。'};document.head.append(script);return '読込中'}
if(typeof archive==='undefined')return '読込中'
const all=archive.courses
const fbtn=(label,on,fn)=>'<button class=fbtn type=button aria-pressed="'+on+'" onclick="'+fn+'">'+label+'</button>'
let html='<p class=course-src>出典: 馬券EVラボ 全133コース統合マスター v1（地形数値はJRA公式）。解説はコース形状に基づく観察点で、実測統計ではありません</p>'
html+='<div class=cvenue-rows role=group aria-label="競馬場で絞り込み"><div class=cvenue-row>'+join(VENUE_MAJOR,x=>fbtn(x,cv===x,"cvenue('"+x+"')"))+'</div><div class=cvenue-row>'+join(VENUE_LOCAL,x=>fbtn(x,cv===x,"cvenue('"+x+"')"))+'</div></div>'
html+='<div class=filters role=group aria-label="芝とダートの切り替え">'+fbtn('芝・ダート',cs==='all',"csurf('all')")+fbtn('芝',cs==='芝',"csurf('芝')")+fbtn('ダート',cs==='ダート',"csurf('ダート')")+'</div>'
const shown=all.filter(c=>c.venue===cv&&(cs==='all'||c.surface===cs))
 .sort((a,b)=>a.surface!==b.surface?(a.surface==='芝'?-1:1):a.distance-b.distance)
html+='<p class=course-count>'+shown.length+'コース表示（全'+all.length+'コース）</p>'
html+='<div class=course-group><h3>'+esc(cv)+'</h3>'+courseMap(cv,all)
html+=join(shown,c=>{
 const feat=(c.straight==null||c.elevDiff==null)?'<p class=course-straight-note>直線コース</p>':'<div class=course-nums><div class=course-num><span class=course-num-l>最後の直線</span><span class=course-num-v>'+esc(c.straight)+'<span class=course-num-u>m</span></span></div><div class=course-num><span class=course-num-l>高低差</span><span class=course-num-v>'+esc(c.elevDiff)+'<span class=course-num-u>m</span></span></div></div>'
 const kw=c.keywords?'<div class=course-kwchips>'+String(c.keywords).split('・').map(k=>'<span class=ckw>'+esc(k.trim())+'</span>').join('')+'</div>':''
 return '<div class=course-row><button class=course-head type=button aria-expanded="false" onclick="toggleCourse(this)"><span class=course-main><span class=course-name>'+esc(c.course)+'</span><span class=course-sub>'+esc(subLine(c))+'</span></span><span class=course-toggle>解説 ＋</span></button>'
 +'<div class=course-body hidden><h4 class=course-sec-h>コースの特徴</h4>'+feat+(kw?'<h4 class=course-sec-h>攻略ポイント</h4>'+kw:'')+'<p class=course-text>'+esc(c.text)+'</p>'+statsHtml(c)+'</div></div>'
})
return html+'</div>'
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

