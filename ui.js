const $=s=>document.querySelector(s), tabs=['開催情報','レース','WIN5','買い目・結果','分析','コース解説'],heads=['能力','条件','回顧','市場','総合（部分）'],colors=['#dc583c','#dfac32','#259983','#367ec8','#8563bd']
let page=1,day=(()=>{const t=new Date().toLocaleDateString('sv-SE',{timeZone:'Asia/Tokyo'});const i=days.indexOf(t);return i>=0?i:(t>days[days.length-1]?days.length-1:0)})(),v=0,race=0,plan=1,scope=0,ci=0,loaded,cv='東京',cs='all',query='',courseTarget=null
const toggleSearch=()=>{const r=$('#searchRow'),open=r.classList.toggle('open');$('#searchBtn').setAttribute('aria-expanded',open);if(open)$('#searchInput').focus();else if(query){query='';$('#searchInput').value='';draw()}}
const setQuery=q=>{query=q.trim();if(page!==1)page=1;draw()}
const join=(a,f)=>a.map(f).join(''), val=x=>x==null||x===''||['未取得','未判定','未接続','未設定'].includes(x)?'―':typeof x!=='object'?x:x.state==='確定値'?x.value:x.state==='暫定値'?'暫定 '+x.value:'―',row=(k,x)=>'<div class=row><span>'+k+'</span><b>'+val(x)+'</b></div>',rows=o=>join(Object.entries(o),([k,x])=>row(k,x)),fold=(k,x)=>'<details><summary>'+k+'</summary>'+x+'</details>',card=(k,x)=>'<section><h3>'+k+'</h3>'+x+'</section>'
/* 買い目変換表示器（たかし指定）: 券種を見出しに、馬番は丸数字（10以上はそのまま数字）。
   軸-相手をハイフンで分け、相手は続けて並べる。例: 馬連／①-②③⑤、三連複／①-②12-13。
   構造化データ（axis/opponents/groups）があれば優先し、なければ line 文字列を解釈する。捏造しない。 */
const circled=n=>n>=1&&n<=9?'①②③④⑤⑥⑦⑧⑨'[n-1]:String(n)
const betGroups=b=>{
 if(Array.isArray(b.groups)&&b.groups.length)return b.groups.map(g=>[].concat(g).map(Number).filter(Number.isFinite))
 if(b.axis!=null||Array.isArray(b.opponents))return [[].concat(b.axis??[]),[].concat(b.opponents??[])].filter(g=>g.length).map(g=>g.map(Number).filter(Number.isFinite))
 return String(b.line??'').split(/[-–−―]/).map(g=>{
  g=g.trim();if(!g)return[]
  if(/[,、・\/\s]/.test(g))return (g.match(/\d+/g)||[]).map(Number)
  const n=Number(g);if(!Number.isFinite(n))return[]
  return n>18&&g.length>1?[...g].map(Number):[n]
 }).filter(g=>g.length)}
const betLine=b=>{const g=betGroups(b);return g.length?g.map(x=>x.map(circled).join('')).join('-'):'―'}
/* IPAT風表示: 券種＋買い方見出し、軸/相手（3連系は馬1/馬2/馬3）ラベル行、馬番は枠色チップ、右に点数。
   枠色は出馬表の馬番→枠対応（r.horses）がある場合のみ色付けし、対応がなければ推測せず無色チップ。
   オッズは現時点では分からないため表示しない（実オッズが確認できる場合のみ将来表示）。点数は買い目データの count のみ */
const betMethod=(b,g)=>b.method||b['買い方']||(g.length>=3?'フォーメーション':g.length===2?'ながし':'')
const frameStyle=h=>h.frame==null?'background:#f1f5f9;color:#64748b':'background:'+['#ffffff','#1f2937','#dc2626','#1d4ed8','#facc15','#16a34a','#f97316','#f9a8d4'][h.frame-1]+';color:'+([2,3,4,6,7].includes(h.frame)?'#fff':'#111827')
const box=h=>'<span class=box style="'+frameStyle(h)+'">'+(h.no??'―')+'</span>'
const betChip=(n,r)=>{const h=r?.horses?.find(x=>x.no===n);return '<span class=betchip'+(h?' style="'+frameStyle(h)+'"':'')+'>'+n+'</span>'}
const betRec=b=>[b.recommended,b.recommend,b['推奨'],b.isRecommended].some(x=>x===true||x===1||x==='true'||x==='推奨')
const betSummary=(b,r)=>{const g=betGroups(b),rec=betRec(b);return '<span class="betitem'+(rec?' rec':'')+'">'+(rec?'<span class=betrec>推奨</span>':'')+'<span class=bettype>'+esc(b.type??'―')+'</span>'+(g.length?g.map(x=>join(x,n=>betChip(n,r))).join('<span class=betdiv>-</span>'):'―')+(b.count!=null?'<span class=betsub>'+b.count+'点</span>':'')+'</span>'}
const betItem=(b,sub,r)=>{const g=betGroups(b),labels=g.length>=3?g.map((_,i)=>'馬'+(i+1)):['軸','相手'],method=betMethod(b,g),rec=betRec(b);const groups=g.length?join(g,(x,i)=>(g.length>1?'<span class=betglabel>'+labels[i]+'</span>':'')+join(x,n=>betChip(n,r))):'―';const tail=[b.role,b.count!=null?b.count+'点':null,sub].filter(Boolean).join(' ');return '<span class="betitem'+(rec?' rec':'')+'">'+(rec?'<span class=betrec>推奨</span>':'')+'<span class=bettype>'+esc(b.type??'―')+(method?'<span class=betmethod>'+esc(method)+'</span>':'')+'</span>'+groups+'<span class=betmaru>'+esc(betLine(b))+'</span>'+(tail?'<span class=betsub>'+esc(tail)+'</span>':'')+'</span>'}
const betRow=(p,bets,subFn,r)=>bets?.length?'<details class=betfold><summary><span class=blabel>'+esc(p)+'</span>'+bets.map(b=>betSummary(b,r)).join('<span class=betdiv>／</span>')+'<span class=betopen>詳細</span></summary><div class=betdetail>'+bets.map(b=>betItem(b,subFn?subFn(b):null,r)).join('<span class=betdiv>／</span>')+'</div></details>':'<div class=betrow><span class=blabel>'+esc(p)+'</span><span class=betsub>―</span></div>'
const buttons=(a,n,fn)=>join(a,(x,i)=>'<button class="'+(i===n?'on':'')+'" aria-pressed="'+(i===n)+'" onclick="'+fn+'('+i+')">'+x+'</button>')
const pick=(...args)=>'<div class=pick>'+buttons(...args)+'</div>'
const select=(a,n,fn)=>'<select aria-label="表示対象" onchange="'+fn+'(this.selectedIndex)">'+join(a,(x,i)=>'<option '+(i===n?'selected':'')+'>'+x+'</option>')+'</select>'
const setDay=i=>{day=i;race=0;draw()},venue=i=>{v=i;race=0;draw()},tabTo=i=>{page=i;draw()},choose=i=>{race=i;draw()},changePlan=i=>{plan=i;draw()},changeScope=i=>{scope=i;draw()},course=i=>{ci=i;draw()},cvenue=x=>{cv=x;draw()},csurf=x=>{cs=x;draw()}
const fmtW=w=>{const n=parseFloat(w);return Number.isFinite(n)?String(n):(w??'―')}
const riderShort=h=>String(h.rider||'―').split(/[\s　]/)[0]
const riderFull=h=>h.riderFull||h.rider||'―'
const stars=(n,c)=>n==null?'<span class=off>―</span>':'<b class='+c+' aria-label="'+n+' / 5">'+'★'.repeat(n)+'☆'.repeat(5-n)+'</b>'
const referenceFor=r=>{if(r?.currentWeek)return r.opReference?.order?r.opReference:null;if(typeof marketHold==='function'&&marketHold(r))return null;const q=typeof REF_TRIAL!=='undefined'?REF_TRIAL[r?.id]:null;if(!q)return null;const ids=r.horses.map(h=>h.horseId).sort();if(ids.length!==q.roster.length||ids.some((id,i)=>id!==q.roster[i]))return null;if(!q.new&&r.horses.some(h=>!h.status&&score(h.scores[4])!==q.sourceScores[h.horseId]))return null;return q}
const staleScratch=r=>!!referenceFor(r)?.order?.some(id=>r.horses.some(h=>h.horseId===id&&h.status))
const marketApplied=r=>!isDebut(r)&&r.horses.some(h=>!h.status)&&r.horses.filter(h=>!h.status).every(h=>score(h.scores[3])!=null)
const status=r=>{if(typeof itResult==='function'&&itResult(r))return '<div class=stats><span class=ref-label>JRA確定結果・統合参考表示</span></div>';if(typeof marketHold==='function'&&marketHold(r))return '<div class=stats>信頼 ―（保留）　波乱 ―（保留）　<span class=ref-label>市場評価HOLD・市場前参考</span></div>';const q=referenceFor(r);if(staleScratch(r))return '<div class=stats>信頼 ―　波乱 ―　<span class=ref-label>取消後再計算保留</span></div>';return q?'<div class=stats title="参考：保存済み点差・分布・取得率。勝率ではありません"><span>信頼 '+stars(q.stars,'gold')+' <small>'+q.trust+'</small></span><span title="固定暫定境界：55未満 / 55〜65未満 / 65〜75未満 / 75〜85未満 / 85以上（確率ではない）">波乱 '+(q.absoluteFlames==null?'―':'🔥'.repeat(q.absoluteFlames))+' <small>'+(q.upset==null?'―':q.upset)+'</small></span><span class=ref-label>'+ (isDebut(r)?'新馬参考':marketApplied(r)?'市場反映済':'市場前参考')+'</span></div>':'<div class=stats><span>信頼 '+stars(r.trust,'gold')+'</span><span>波乱 '+stars(r.upset,'red')+'</span></div>'}
/* レース名の直後にクラス。データ側のクラス項目（class/クラス/raceClass等）がある場合のみ表示し、なければ捏造しない。
   レース名自体がクラス名（例「3歳以上2勝クラス」）の場合は重複表示しない */
const raceClass=r=>{let c=r.class??r['クラス']??r.raceClass??r.race_class??r.gradeClass??r['条件']??null
 if(c&&typeof c==='object')c=c.value??c.name??null
 c=c==null?'':String(c).trim()
 if(!c||['未取得','未判定','未接続','未設定','―'].includes(c))return ''
 if(/^[123]勝$/.test(c))c+='クラス'
 if(String(r.name||'').includes(c))return ''
 return ' <span class=rclass>（'+esc(c)+'）</span>'}
const raceTitle=r=>esc(r.name)+raceClass(r)
/* 一覧専用の略記。原レース名・クラスは保持し、検索・詳細・印刷には原名を使用。 */
const compactRaceName=r=>String(r.name||'').replace(/^第\d+回(?=ターコイズステークス)/,'').replace(/ターコイズステークス/,'ターコイズS ').replace(/GIII/g,'GⅢ').replace(/2026ヤングジョッキーズシリーズファイナルラウンド中京第([12])戦/,'YJSファイナル中京 第$1戦').replace(/\s+/g,' ').trim()
const compactRaceClass=r=>{
 let c=r.class??r['クラス']??r.raceClass??r.race_class??r.gradeClass??r['条件']??''
 if(c&&typeof c==='object')c=c.value??c.name??''
 c=String(c).trim()
 if(!c||['未取得','未判定','未接続','未設定','―'].includes(c))return ''
 const name=String(r.name||'')
 if(c.startsWith(name)&&name)c=c.slice(name.length)
 c=c.replace(/オープン/g,'OP').replace(/[（(［\[]([^）)］\]]+)[）)］\]]/g,'・$1・').replace(/\s+/g,'・').replace(/・+/g,'・').replace(/^・|・$/g,'')
 // 牝・若手騎手など、括弧外の条件にも区切りを付ける。
 return c.replace(/(クラス|未勝利|新馬|OP)(牝|牡|若手騎手)/g,'$1・$2')
}
const compactTrack=x=>String(x??'―').replace('ダート','ダ').replace(/\s+/g,'')
const reviewGradeClass=g=>/^(?:S|[ABCD][+−-]?)$/.test(String(g??''))?'grade-'+String(g)[0]:'grade-none' 
/* レース見出しから該当コース解説へ。競馬場・芝ダ・距離で対象を特定し、解説タブで該当行を開いてスクロール */
const courseLink=(r,i)=>'<button type=button class=courselink aria-label="'+esc(r.venue)+' '+esc(r.track)+' のコース解説を開く" onclick="event.preventDefault();event.stopPropagation();openCourse('+i+')">コース解説 ›</button>'
function openCourse(i){const r=races[i];if(!r)return
 const m=String((typeof itTrack==='function'?itTrack(r):r.track)||'').match(/(芝|ダート)\s*(\d+)\s*m/)
 cv=r.venue;cs=m?m[1]:'all';courseTarget=m?{venue:r.venue,surface:m[1],distance:+m[2]}:null
 page=5;draw();window.scrollTo(0,0)}
function scheduledPassed(r,now=Date.now()){const t=Date.parse(r.date+'T'+String(r.time||'').padStart(5,'0')+':00+09:00');return Number.isFinite(t)&&now>=t}
function listing(r,i){
 const count=r.horses.filter(h=>!h.status).length,reviewed=r.horses.filter(h=>!h.status&&reviewLinkInfo(r,h).eligible.length>0).length,condition=compactRaceClass(r),done=!!results[r.id]||!!postRace(r)||(typeof itResult==='function'&&!!itResult(r)),passed=!done&&scheduledPassed(r)
 return '<details class=racefold ontoggle="expand(this,'+i+')"><summary class="head compact-head"><div class=rhead><span class=rleft><b class=num>'+r.no+'R</b><time>'+esc(r.time)+'</time></span><span class=rmain><strong title="'+esc(r.name)+'">'+esc(compactRaceName(r))+'</strong>'+(condition?'<span class=rcondition title="'+esc(r.class??'')+'">'+esc(condition)+'</span>':'')+'<span class=rdata><b class='+(r.track.startsWith('芝')?'grass':'sand')+'>'+esc(compactTrack(typeof itTrack==='function'?itTrack(r):r.track))+'</b><span>'+count+'頭</span>'+(isDebut(r)?'':'<span title="対象日前に確認できる回顧がある頭数">回顧 '+reviewed+'/'+count+'</span>')+'</span><span class=rbottom>'+status(r)+'</span></span><span class=rmeta><span class="rchip'+(done?' done':passed?' elapsed':'')+'" aria-label="'+(done?'結果済':passed?'発走予定時刻経過・結果未接続':'発走前')+'">'+(done?'結果済':passed?'時刻経過':'')+'</span></span></div></summary><div></div></details>'
}
let races
function marketReferencePanel(r){
  const a=marketReferenceTrial(r);if(!a)return '';
  const f=x=>x==null?'―':Number(x.toFixed(2)).toString();
  return '<details class=market-trial><summary><b>市場加算後の参考試算</b> <small>'+a.capture+'取得分・証跡HOLD</small></summary><p class=sub>固定評価とは別の試算。最大＋1、取消・除外を除外。発走済みの予想記録は変更しません。</p><table class=market-trial-table><thead><tr><th>順位・印</th><th>馬名</th><th>単勝／人気</th><th>市場</th><th>参考総合</th></tr></thead><tbody>'+join(a.rows,q=>'<tr><td>'+esc(q.rank??'―')+' <b class="'+markClass(q.mark)+'">'+esc(q.mark)+'</b></td><td><b>'+esc(q.no)+'</b> '+esc(q.name)+'</td><td>'+esc(q.odds)+'倍<br><small>'+esc(q.pop)+'人気</small></td><td>'+ (q.point>0?'+':'')+f(q.point)+'</td><td><b>'+f(q.total)+'</b></td></tr>')+'</tbody></table></details>';
}

function expand(el,i){
if(!el.open||!el.isConnected)return
document.querySelectorAll('details.racefold[open]').forEach(d=>{if(d!==el)d.open=false})
race=i; if(el.lastElementChild.childElementCount)return
const r=races[i];if(isDebut(r)){el.lastElementChild.innerHTML='<div class=flex><h3>出馬表</h3><span class=flex>'+courseLink(r,i)+'<button class=printbtn onclick="printRace('+i+')">印刷</button></span></div><div id="list'+i+'"></div>'+(typeof integratedCourse==='function'?integratedCourse(r)+integratedResults(r):'')+paceBlock(r,i)+fold('買い目候補（参考）',refPlan(r));sortRows(i,-1,1);return}
el.lastElementChild.innerHTML='<div class=flex><h3>出馬表</h3><span class=flex>'+courseLink(r,i)+'<button class=printbtn onclick="printRace('+i+')">印刷</button></span></div><div class=legend><span>脚質 '+join(styles,(s,j)=>'<span class=sw style="background:'+colors[j]+'"></span>'+s+'　')+'</span><span>回顧数＝接続過去走中</span><span>未判定は「―」</span></div><div id="list'+i+'"></div>'+(typeof itHas==='function'&&itHas(r)?'<button class=printbtn onclick="choose('+i+');tabTo(3)">結果を開く</button>':marketReferencePanel(r)+paceBlock(r,i)+fold('買い目候補（参考）',refPlan(r)+'<button onclick="choose('+i+');tabTo(3)">買い目・結果を開く</button>'))
sortRows(i,-1,1)
}
function printRace(i){
const r=races[i];let area=$('#print-area')
if(!area){area=document.createElement('div');area.id='print-area';document.body.append(area)}
const clone=$('#list'+i).cloneNode(true)
clone.querySelectorAll('button').forEach(b=>{const d=document.createElement(b.className==='horse'?'div':'span');d.className=b.className;d.innerHTML=b.innerHTML;b.replaceWith(d)})
area.innerHTML='<div class=print-head><span class=print-guide>出馬表（全頭）の印刷プレビューです。「印刷・PDF保存」からこの表だけを印刷できます。</span><button class=printbtn onclick="window.print()">印刷・PDF保存</button><button class=printbtn onclick="closePrint()">閉じる</button></div><div class=print-body><div class=print-title>'+r.date+' '+r.venue+' '+r.no+'R '+r.name+(raceClass(r)?'（'+String(r.class??r['クラス']??r.raceClass??'').replace(/^([123]勝)$/,'$1クラス')+'）':'')+'　'+r.time+'　'+r.track+'　'+r.horses.length+'頭</div><div class=print-sub>週末チェック きんぐ競馬（試験版）／'+(r.currentWeek?(r.entryConfirmed?'金曜確定枠順':'木曜取得・枠順未発表'):(r.entryConfirmed?'金曜確定枠順（14:11〜14:16取得）':'木曜取得・枠順未発表'))+'・正式採点未実施</div>'+clone.innerHTML+'</div>'
area.classList.add('show');area.scrollTop=0;document.body.style.overflow='hidden'
}
function closePrint(){const a=$('#print-area');if(a){a.classList.remove('show');a.innerHTML=''}document.body.style.overflow=''}
function score(x){
 if(Number.isFinite(x))return x
 return ['確定値','暫定値'].includes(x?.state)&&Number.isFinite(x.value)?x.value:null
}
function compare(k,d){return(a,b)=>{
if(k>=0&&!!a.status!==!!b.status)return a.status?1:-1
let x=k<0?(a.no??a.slot):score(a.scores[k]),y=k<0?(b.no??b.slot):score(b.scores[k])
return (x==null||y==null?Number(x==null)-Number(y==null):d*(x-y))||a.slot-b.slot
}}
/* ランク色: データ側に等級（rank/grade等）があればそちらを優先する。
   等級がない場合は仮データ用暫定閾値で色付けする（表示のみ・採点には影響しない）。
   暫定閾値は仮データ分布（能力68〜82・総合力72〜85）から S>=82 / A78-81 / B74-77 / C70-73 / D<=69。
   実データ接続時は等級優先へ移行し、この暫定閾値は使わない */
const provRank=v=>v==null?'':v>=82?'S':v>=78?'A':v>=74?'B':v>=70?'C':'D'
const rankOf=(x,r)=>{const g=(x&&typeof x==='object'&&(x.rank||x.grade))||r;return /^[SABCD]$/.test(g||'')?g:''}
/* 条件・回顧・市場: プラス緑・マイナス赤・0灰、表記は +1 / -2 / 0、欠測は ― */
const fmtScore=v=>!Number.isFinite(v)?'―':(Math.round(v*10)/10).toFixed(1).replace(/\.0$/,'')
const signed=x=>{const v=score(x);return v==null?'<span class=miss>―</span>':'<span class='+(v>0?'pos':v<0?'neg':'zero')+'>'+(v>0?'+':'')+fmtScore(v)+'</span>'}
/* UI only: 新馬の採点結果は未承認・未接続。旧 scores を転用しない。
   Codex の承認済み新馬 v1.1 出力を接続する際はこの表示境界だけを更新する。 */
const isDebut=r=>[r.name,r.class,r.raceClass,r.race_class,r['クラス']].some(x=>String(typeof x==='object'?x?.value??x?.name??'':x??'').includes('新馬'))
const debutHeads=['調教','血統','厩舎','騎手']
const debutView=(r,h)=>(r.currentWeek?h.op.newcomer:referenceFor(r)?.newHorses?.[h.horseId])||({parts:[null,null,null,null],total:null,mark:'―',coverage:0})
const displayMark=(r,h)=>h.status||staleScratch(r)?'―':isDebut(r)?debutView(r,h).mark:([ '◎','○','▲','△','消','消し'].includes(h.mark)?h.mark:'―')
const markClass=m=>({'◎':'mk1','○':'mk2','△':'mk3','▲':'mk-ippatsu'}[m]||'')
const hasAbilityReference=r=>typeof ABILITY_PREVIEW_DATA!=='undefined'&&!!ABILITY_PREVIEW_DATA[r.id]
const referenceAbility=(r,h)=>ABILITY_PREVIEW_DATA[r.id]?.[h.horseId]?.score
const normalHorseRow=(h,action,r)=>{
 if(typeof itHas==='function'&&itHas(r))return integratedRow(h,action,r);
 const ref=hasAbilityReference(r),ability=ref?referenceAbility(r,h):score(h.scores[0]);
 return '<button '+(r.currentWeek?'data-current-week="1" ':'')+'class="horse'+(h.status?' scratched':'')+'"'+(h.status?' style="opacity:.45;filter:grayscale(1)"':'')+' onclick="'+action+'">'+box(h)+'<strong><span class=hname>'+esc(h.name)+'</span><span class=wj><span class=rider>'+esc(riderShort(h))+'</span><b>'+fmtW(h.weight)+'</b></span></strong><em class="rk'+(ref?'':rankOf(h.scores[4],h.totalRank||h.overallRank))+'">'+(ref?'―':fmtScore(score(h.scores[4])))+'</em><i class="'+(ref?'':({'◎':'mk1','○':'mk2','△':'mk3','▲':'mk-ippatsu'}[h.mark]||''))+'">'+(h.status?'<span style="font-size:.72em">'+h.status+'</span>':ref?'―':h.mark)+'</i><small class=rev title="回顧掲載数（接続過去走中）" style="'+frameStyle(h)+'">'+(h.runs.length?reviewLinkInfo(r,h).eligible.length+'/'+h.runs.length:'―')+'</small><span class=bar>'+join(h.dist||[],(x,j)=>'<span style="width:'+x+'%;background:'+colors[j]+'"></span>')+'</span><span class="ab" title="'+(ref?'I1a参考試算':'保存値')+'">'+fmtScore(ability)+(ref&&Number.isFinite(ability)?'<small style="display:block;font-size:.65em">参考</small>':'')+'</span>'+(ref?'<span class=miss title="新条件未確定">―</span>':r.currentWeek?cwSigned(h.scores[1]):signed(h.scores[1]))+(ref?'<span class=miss title="新回顧点未確定">―</span>':(r.currentWeek?cwSigned(h.scores[2]):signed(reviewLinkInfo(r,h).eligible.length&&Number.isFinite(h.basic?.reviewUsed)?h.basic.reviewUsed:null)))+(r.currentWeek?cwSigned(h.scores[3]):signed(h.scores[3]))+'</button>'
}
const debutHorseRow=(r,h,action)=>{
 const d=debutView(r,h)
 return '<button class="horse debut-horse'+(h.status?' scratched':'')+'"'+(h.status?' style="opacity:.45;filter:grayscale(1)"':'')+' onclick="'+action+'">'+box(h)+'<strong><span class=hname>'+esc(h.name)+'</span><span class=wj><span class=rider>'+esc(riderShort(h))+'</span><b>'+esc(fmtW(h.weight))+'</b></span></strong><em>'+ fmtScore(h.status?null:d.total)+'</em><i class="'+markClass(d.mark)+'">'+(h.status?'<span style="font-size:.72em">'+h.status+'</span>':esc(displayMark(r,h)))+'</i><span class=debut-parts>'+join(d.parts,x=>'<span>'+ fmtScore(x)+'</span>')+'</span></button>'
}
const sharedHorseRow=(r,h,action)=>isDebut(r)?debutHorseRow(r,h,action):normalHorseRow(h,action,r)
const detailOrders=new Map()
function sortRows(i,k,d){
 const r=races[i],debut=isDebut(r)
 const label=(x,j)=>'<button class="'+(j===k?'on':'')+'" onclick="sortRows('+i+','+j+','+(j===k?-d:-1)+')">'+x+(j===k?(d===1?'↑':'↓'):'')+'</button>'
 const head=debut?'<div class="sort debut-sort">'+label(r.entryConfirmed?'馬番':'馬名',-1)+'<div class=debut-parts>'+join(debutHeads,x=>'<span>'+x+'</span>')+'</div>'+label('総合力',4)+'<span>印</span></div>':'<div class=sort>'+label(r.entryConfirmed?'馬番':'馬名',-1)+'<small>脚質</small>'+join(heads,label)+'<span>印</span></div>'
 const ordered=(typeof itHas==='function'&&itHas(r)?itOrder(r,k,d):[...r.horses].sort(debut?(a,b)=>k<0?compare(-1,d)(a,b):((debutView(r,a).total==null?1:0)-(debutView(r,b).total==null?1:0))||d*((debutView(r,a).total??0)-(debutView(r,b).total??0))||a.slot-b.slot:(!debut&&hasAbilityReference(r)&&k>=0?(a,b)=>{
  if(!!a.status!==!!b.status)return a.status?1:-1
  const x=k===0?referenceAbility(r,a):k===3?score(a.scores[3]):null,y=k===0?referenceAbility(r,b):k===3?score(b.scores[3]):null
  return (!Number.isFinite(x)||!Number.isFinite(y)?Number(!Number.isFinite(x))-Number(!Number.isFinite(y)):d*(x-y))||a.slot-b.slot
 }:compare(k,d))))
 detailOrders.set(r.id,ordered.map(h=>h.slot))
 $('#list'+i).innerHTML=(debut?'<p class=sub>新馬戦：参考指数（正式評価は保留）</p>':'')+'<div class=table>'+head+join(ordered,h=>sharedHorseRow(r,h,'horse('+i+','+h.slot+')'))+'</div>'+''+(typeof itHas==='function'&&itHas(r)?integratedSummary(r):evidenceSummary(r)+(!debut&&typeof abilityPreview==='function'?abilityPreview(r):''))
}
/* 個別馬詳細: 読みやすさ重視・表形式・情報漏れなし。基本は成績（競馬新聞の戦績欄イメージ）。
   欠測・未判定は「―」に統一し、データにない項目は推測で埋めず「―」で器だけ示す */
const dtMiss='<span class=miss>―</span>'
const dtVal=x=>x==null||x===''||['未取得','未判定','未接続','未確認','未設定'].includes(x)?'―':esc(x)
const dtMark=h=>'<span class="dt-mark '+({'◎':'mk1','○':'mk2','△':'mk3','▲':'mk-ippatsu'}[h.mark]||'')+'">'+esc(h.mark||'―')+'</span>'
/* 脚質バー: 既存サイト風の淡い地色＋濃い文字でバー内に「逃15」のように表示。0%はバーの下に小さく */
const stylePale=[['#f3d9d3','#c2410c'],['#f7e8c8','#b45309'],['#d3ece8','#0f766e'],['#dbeafe','#1d4ed8'],['#ede9fe','#6d28d9']]
function styleBar(h){
if(!h.dist)return '<p class=dt-nodata>脚質データなし</p>'
const zeros=styles.filter((s,j)=>!h.dist[j]).map(s=>s+' 0%').join('　')
return '<div class=dt-stylebar role=img aria-label="脚質割合 '+join(styles,(s,j)=>s+(h.dist[j]??0)+'%　')+'">'
+join(h.dist,(x,j)=>x?'<span style="width:'+x+'%;background:'+stylePale[j][0]+';color:'+stylePale[j][1]+'" title="'+styles[j]+' '+x+'%">'+styles[j][0]+x+'</span>':'')
+'</div>'+(zeros?'<div class=dt-stylezero>'+zeros+'</div>':'')
}
/* 馬詳細・戦績カード。表示専用：入力・配点・原本は変更しない。 */
const dtShortDate=x=>String(x??'―').replace(/^(20\d{2})-(\d{2})-(\d{2})/,(_,y,m,d)=>y.slice(2)+'/'+m+'/'+d)
const dtDecimal=x=>{const v=dtVal(x);if(v==='―'||v==='未確認')return '―';const raw=String(x).replace(/秒|kg$/g,'').trim();return /^-?\d+$/.test(raw)?esc(raw+'.0'):esc(raw)}
function dtRaceLabel(t){
 const n=String(t.レース名??'').trim(),c=String(t.クラス??'').trim()
 const norm=x=>x.replace(/\s/g,'').replace(/(?:3歳以上|4歳以上|2歳|3歳)/g,'')
 return n&&c?(norm(n)===norm(c)||n.includes(c)?n:c.includes(n)?c:n+'・'+c):(n||c)
}
function dtReviewParts(a){
 const raw=String(a?.note??'').trim()
 const m=raw.match(/(?:^|(?<=[。\n])\s*)(次走(?:での扱い|仮説|評価|条件|の評価|注目|見解))[：:]\s*/);
 const pos=m?m.index:raw.length
 let body=raw.slice(0,pos).trim(),next=m?raw.slice(pos+m[0].length).trim():'',facts=''
 const f=body.match(/^((?:公式記録|JRA公式)[：:]\s*[^。\n]+[。\n]+)\s*([\s\S]+)$/)
 if(f){facts=f[1].trim();body=f[2].trim()}
 return {raw,body,next,nextLabel:m?.[1]||'',facts}
}
function agariCell(t,a){
 const raw=String(t.上がり??'').trim()
 const m=raw.match(/^(\d+(?:\.\d+)?)(?:秒)?(?:\s*[（(](\d+)位(タイ)?[）)])?$/)
 if(!m||Number(m[1])<25||Number(m[1])>70)return {html:'―',reference:false}
 let rank=t.上がり順位??t.上がり位??t.後3F順位??t.agariRank??t.last3fRank??(m[2]?m[2]+(m[3]||''):null)
 let ref=false
 const valid=x=>/^\d+(?:位)?(?:タイ)?$/.test(String(x??''))&&Number.parseInt(x)>0&&(!Number(t.頭数)||Number.parseInt(x)<=Number(t.頭数))
 if(!valid(rank)){
  rank=null
  // 明示された公式記録の先頭文のみ。上がり値が戦績欄と一致した場合に原票記載を参考表示。
  const fact=String(a?.note??'').match(/^(?:公式記録|JRA公式)[：:]\s*([^。\n]+)/)?.[1]||''
  const q=t.rankAudit?null:fact.match(/(?:上[がり]*り?|後3F)\s*(\d+(?:\.\d+)?)\s*(?:秒)?\s*[（(](\d+)位(タイ)?[）)]/)
  if(q&&Number(q[1])===Number(m[1])&&valid(q[2])){rank=q[2]+(q[3]||'');ref=true}
 }
 const label=rank==null?'―':String(rank).replace(/(\d+)(?:位)?(タイ)?$/,'$1位$2')+(ref?'※':'')
 return {html:'<span class=dt-agari>'+dtDecimal(m[1])+'</span><span class=dt-rank>（'+esc(label)+'）</span>',reference:ref}
}
function runBlock(t){
 const a=(typeof INTEGRATED_REVIEW_HOLD!=='undefined'&&INTEGRATED_REVIEW_HOLD.has(t.runId))?null:reviews[t.runId],parts=dtReviewParts(a),ag=agariCell(t,a),fin=t.着順
 const grade=a?String(a.grade??'―'):(t.reviewStatus||'未回顧')
 const gradeClass=a?reviewGradeClass(grade):'grade-none'
 const label=[t.actualOrder?'実走 '+t.actualOrder+'走前':'実走順 保留・枠外',dtRaceLabel(t),t.馬場?'馬場 '+t.馬場:'馬場 ―'].filter(Boolean).join('・')
 const finHtml=fin==null?dtMiss:'<b class="dt-fin '+(fin===1?'f1':fin===2?'f2':fin===3?'f3':'')+'">'+esc(fin)+'</b><small>着</small>'
 const cells=[['人気',dtVal(t.人気)],['頭数',dtVal(t.頭数)],['着差',dtDecimal(t.着差)==='―'?'―':dtDecimal(t.着差)+'秒'],['上がり',ag.html],['タイム',dtVal(t.タイム)],['通過',dtVal(t.通過)],['ペース',dtVal(t.ペース)],['騎手',dtVal(t.騎手)],['斤量',dtDecimal(t.斤量)]]
 const field=([k,v])=>'<div class=dt-stat><span class=dt-stat-label>'+esc(k)+'</span><b class=dt-stat-value>'+v+'</b></div>'
 return '<article class=dt-run><div class=dt-run-head><div class=dt-run-title><b>'+esc(dtShortDate(t.date).replace(/ダート\s*/,'ダ').replace(/芝\s+(?=\d)/,'芝'))+'</b>'+(label?'<div class=dt-run-label>'+esc(label)+'</div>':'')+'</div><span class=dt-finwrap>'+finHtml+'</span></div>'
 +'<div class=dt-run-body><div class=dt-grid>'+join(cells,field)+'</div>'
 +'<div class=dt-rating><span>指数 <b>'+dtVal((typeof RUN_INFO!=='undefined'?RUN_INFO[t.runId]?.[0]:null)??t.能力指数??t.index)+'</b></span><span>'+(()=>{const lv=(typeof RACE_LV!=='undefined')?RACE_LV[(t.runId||'').split('-')[1]]:null;return lv&&lv[0]!=null?'レースLV <b>'+dtVal(lv[0])+'</b>'+(lv[1]!=null?'（勝'+dtVal(lv[1])+'）':'')+(lv[2]?'　'+esc(lv[2]):''):'レースLV 未確認'})()+'</span><span>回顧 <b class="'+gradeClass+'">'+esc(grade)+'</b>'+(a?' <small>'+(a.basis||'旧')+'</small>':'')+'</span></div>'
 +(a?'<div class=dt-review><b class=dt-review-label>レース回顧</b><p>'+esc(parts.body||'―')+'</p>'+(parts.next?'<div class=dt-next-block><b>'+esc(parts.nextLabel)+'（当時の既存回顧）</b><p>'+esc(parts.next)+'</p></div>':'')+(parts.facts?'<details class=dt-facts><summary>公式記録（回顧原票の記載）</summary><p>'+esc(parts.facts)+'</p></details>':'')+((parts.next||parts.facts)?'<details class=dt-original><summary>回顧原文</summary><p>'+esc(a.note??'')+'</p></details>':'')+'</div>':'')
 +'<div class=dt-source>戦績：'+esc(t.source||'未確認')+(t.agariHold?'／上がり：出典間不一致・保留':'')+(t.agariSource?'／上がり：'+esc(t.agariSource):'')+(ag.reference?'／※順位：既存回顧原票記載（参考）':'')+(a?'／'+(a.basis||'旧')+'回顧 '+esc(a.created):'')+'</div></div></article>'
}
let detailNav=null
function swipeDirection(dx,dy){return Math.abs(dx)>=55&&Math.abs(dx)>Math.abs(dy)*1.5?(dx<0?1:-1):0}
function horseStep(delta){
 const state=detailNav;if(!state)return
 const next=state.order[state.order.indexOf(state.n)+delta]
 if(next!=null)horse(state.i,next,state.explicitRace)
}
function openHorseDetail(dlg){
 const {order,n}=detailNav,pos=order.indexOf(n),head=dlg.querySelector('.dt-head')
 const nav=document.createElement('div');nav.className='dt-nav'
 nav.innerHTML='<button type=button aria-label="前の馬" onclick="horseStep(-1)" '+(pos<=0?'disabled':'')+'>‹ 前の馬</button><span aria-live=polite>'+(pos+1)+' / '+order.length+'</span><button type=button aria-label="次の馬" onclick="horseStep(1)" '+(pos>=order.length-1?'disabled':'')+'>次の馬 ›</button>'
 head.append(nav)
 initScoreDetail(dlg)
 if(!dlg.dataset.horseNav){
  dlg.dataset.horseNav='1';let start=null
  dlg.addEventListener('touchstart',e=>{start=e.touches.length===1&&!e.target.closest('button,a,summary,input,select,textarea')?{x:e.touches[0].clientX,y:e.touches[0].clientY}:null},{passive:true})
  dlg.addEventListener('touchcancel',()=>{start=null},{passive:true})
  dlg.addEventListener('touchend',e=>{if(!start)return;const t=e.changedTouches[0],direction=swipeDirection(t.clientX-start.x,t.clientY-start.y);start=null;if(direction)horseStep(direction)},{passive:true})
  dlg.addEventListener('keydown',e=>{if(e.key==='ArrowLeft'||e.key==='ArrowRight'){e.preventDefault();horseStep(e.key==='ArrowRight'?1:-1)}})
 }
 dlg.tabIndex=-1;if(!dlg.open)dlg.showModal();dlg.focus({preventScroll:true});dlg.scrollTop=0
}
function debutDetail(r,h,dlg){
 const d=debutView(r,h)
 dlg.innerHTML='<div class="flex dt-head">'+box(h)+'<h2 class=dt-name>'+esc(h.name)+'</h2><button class=dt-close aria-label="閉じる" onclick="this.closest(\'dialog\').close()">×</button></div><div class=dt-body><h3 class=dt-sec>今回<span>'+esc(r.date)+' '+esc(r.venue)+' '+r.no+'R '+esc(r.name)+'</span></h3>'+scoreDetailTable(r,h)+(h.basic?'<div class=dt-memo><p>血統：父 '+esc(h.basic.sire||'―')+'／母 '+esc(h.basic.dam||'―')+'（母父 '+esc(h.basic.damsire||'―')+'）</p>'+(h.basic.training?'<p>調教評価（土曜取得・部分情報）：'+esc(h.basic.training)+'</p>':'')+'</div>':'')+'<div class=dt-memo><p>'+esc(h.age)+'／'+esc(h.trainer)+'</p></div>'+fold('データ出典',rows({レース:r.id,馬:h.horseId,取得:r.entryAt??r.at,版:r.entryVersion??r.version}))+'</div>'
 openHorseDetail(dlg)
}
function horse(i,n,explicitRace){
const r=explicitRace||races[i],h=r?.horses.find(t=>t.slot===n),dlg=$('dialog');if(!h)return
const order=explicitRace?w5Ordered(r).map(t=>t.slot):(detailOrders.get(r.id)||r.horses.map(t=>t.slot));detailNav={i,r,explicitRace,order,n}
if(isDebut(r)){debutDetail(r,h,dlg);return}
const total=score(h.scores[4]),totalCls='rk'+rankOf(h.scores[4],h.totalRank||h.overallRank)
const pros=r.pros?.startsWith(h.no+'番')?r.pros:null,cons=r.cons?.startsWith(h.no+'番')?r.cons:null
if(!h)return;const reviewed=reviewLinkInfo(r,h).eligible.length
dlg.innerHTML='<div class="flex dt-head">'+box(h)+'<h2 class=dt-name>'+esc(h.name)+'</h2><button class=dt-close aria-label="閉じる" onclick="this.closest(\'dialog\').close()">×</button></div><div class=dt-body>'

+'<h3 class=dt-sec>今回<span>'+esc(r.date)+' '+esc(r.venue)+' '+r.no+'R '+esc(r.name)+(compactRaceClass(r)?'（'+esc(compactRaceClass(r))+'）':'')+'・'+esc(compactTrack(typeof itTrack==='function'?itTrack(r):r.track))+'</span></h3>'
+scoreDetailTable(r,h)+(typeof integratedHorseResult==='function'?integratedHorseResult(r,h):'')
+'<h3 class=dt-h>脚質（接続過去走）'+(h.style!=null?'<span class=dt-mainstyle>主：'+styles[h.style]+'</span>':'')+'</h3>'+styleBar(h)
+((!pros&&!cons&&!(h.basis||[]).some(b=>b&&b!=='未判定'))?'<table class=dt-materials><tr><td class="dt-lab lab-basis">好材料・懸念・根拠</td><td>未登録</td></tr></table>':'<table class=dt-materials>'
+'<tr><td class="dt-lab lab-pros">好材料</td><td>'+(pros?esc(pros):dtMiss)+'</td></tr>'
+'<tr><td class="dt-lab lab-cons">懸念材料</td><td>'+(cons?esc(cons):dtMiss)+'</td></tr>'
+'<tr><td class="dt-lab lab-basis">評価根拠</td><td>'+(h.basis?.some(b=>b&&b!=='未判定')?h.basis.map((b,j)=>(heads[j]?heads[j]+'：':'')+esc(b==='未判定'?'―':b)).join('／'):dtMiss)+'</td></tr>'
+'</table>')
+'<div class=dt-memo><b>'+esc(h.status)+'</b><p>'+esc(h.age)+'／'+esc(h.trainer)+'</p>'+(h.statusNote?'<p>'+esc(h.statusNote)+'</p>':'')+'</div>'+(h.nextMemo?'<div class=dt-memo><b>今回の回顧更新メモ（参考・'+(r.entryConfirmed?'位置条件再確認済':'枠順確定前')+'）</b><p>'+esc(h.nextMemo.category)+'／'+esc(h.nextMemo.status)+'</p><p>'+esc(h.nextMemo.note)+'</p><small>'+esc(h.nextMemo.caution)+'</small></div>':'')+'<h3 class=dt-sec>近走<span>掲載用の過去走（実走順とは別）</span></h3><div class=dt-count>'+(h.runs.length?'接続 '+h.runs.length+'走のうち <b>回顧掲載 '+reviewed+'走</b>／その他 '+(h.runs.length-reviewed)+'走':'過去走の掲載なし')+'</div>'
+'<p class=dt-count>直近実出走枠 '+(h.actualHistoryCount??0)+'／ID保留 '+(h.actualHoldCount??0)+'。掲載順は維持し、各走に実走順を併記。</p>'+join(h.runs,runBlock)
+fold('データ出典',rows({レース:r.id,馬:h.horseId,取得:r.entryAt??r.at,版:r.entryVersion??r.version})+(r.source?'<p><a href="'+esc(r.source)+'" target="_blank" rel="noopener">JRA出馬表</a></p>':''))+'</div>'
openHorseDetail(dlg);requestAnimationFrame(()=>{if(dlg.open)dlg.scrollTop=0})
}
const metrics=(keys,data={})=>join(keys.split(' '),k=>row(k,data[k]))
// HQ22: HQ08 fixed four-ticket recipe and approved reference matrix. No actual purchase.
const BET_PATTERN_VERSION='HQ27-variable-v1';
const BET_CAP={'的中重視':3,'バランス':8,'高配当':20,'一撃':60};
const BET_MATRIX={
 5:['的中重視','的中重視','バランス','バランス','高配当'],
 4:['的中重視','的中重視','バランス','高配当','高配当'],
 3:['バランス','バランス','バランス','高配当','高配当'],
 2:['見送り','見送り','高配当','高配当','一撃'],
 1:['見送り','見送り','見送り','一撃','一撃']
};
function betProduct(...sets){let a=[[]];for(const set of sets)a=a.flatMap(row=>set.filter(id=>!row.includes(id)).map(id=>[...row,id]));return a}
function betCombinations(a,n){if(n===0)return [[]];return a.flatMap((id,i)=>betCombinations(a.slice(i+1),n-1).map(rest=>[id,...rest]))}
function betGroup(type,method,combos,extra={}){const ordered=['馬単','三連単'].includes(type),seen=new Set(),out=[];for(const c of combos){if(new Set(c).size!==c.length)continue;const key=(ordered?c:[...c].sort()).join('|');if(!seen.has(key)){seen.add(key);out.push(c)}}return {type,method,ordered,combos:out,...extra}}
function betTier(q){return q.stars>=4&&q.absoluteFlames<=2?'絞り':q.absoluteFlames>=4?'混戦':'標準'}
function shotVariants(h,t){
 const [a,b]=h,one=h.slice(0,1),two=h.slice(0,2),three=h.slice(0,3),four=h.slice(0,4),five=h.slice(0,5),six=h.slice(0,6),n=({'絞り':3,'標準':4,'混戦':5})[t];
 const fixedOpp=h.slice(1,({'絞り':3,'標準':4,'混戦':5})[t]),opp=h.slice(1,n+1),opp2=h.slice(2,n+1),box=h.slice(0,t==='絞り'?3:4);
 const make=(method,combos,extra={})=>betGroup('三連単',method,combos,extra);
 return [
 make('1着固定ながし',betProduct(one,fixedOpp,fixedOpp)),
 make('1頭軸マルチ',betCombinations(opp,2).flatMap(x=>betProduct([a,...x],[a,...x],[a,...x])),{multiAxes:[a],opponents:opp}),
 make('2頭軸マルチ',opp2.flatMap(x=>betProduct([a,b,x],[a,b,x],[a,b,x])),{multiAxes:[a,b],opponents:opp2}),
 make('BOX',betProduct(box,box,box),{boxHorses:box}),
 make('フォーメーション',t==='絞り'?betProduct(one,h.slice(1,3),h.slice(1,4)):t==='標準'?betProduct(two,four,five):betProduct(three,five,six))
 ];
}
function makeBetPatterns(q){
 if(!q||!Number.isInteger(q.stars)||!Number.isInteger(q.absoluteFlames))return null;
 const h=q.order.filter(id=>!['消','消し'].includes(q.newHorses?.[id]?.mark));if(h.length<4||new Set(h).size!==h.length)return null;
 const t=betTier(q),[a,b,c,d]=h,one=h.slice(0,1),two=h.slice(0,2),three=h.slice(0,3),four=h.slice(0,4),six=h.slice(0,6);
 const g=betGroup;let hit,bal,high;
 if(t==='絞り'){
 hit=[g('複勝','通常',[[a]]),g('ワイド','通常',[[a,b]])];
 bal=[g('単勝','通常',[[a]]),g('馬連','1頭軸ながし',[[a,b],[a,c]])];
 high=[g('馬単','1着固定ながし',[[a,b],[a,c]]),g('三連複','2頭軸ながし',betProduct(one,[b],h.slice(2,5)))];
 }else if(t==='標準'){
 hit=[g('複勝','通常',[[a]]),g('ワイド','1頭軸ながし',[[a,b],[a,c]])];
 bal=[g('単勝','通常',[[a],[b]]),g('馬連','1頭軸ながし',[[a,b],[a,c],[a,d]]),g('馬連','通常',[[b,c]])];
 high=[g('馬単','フォーメーション',betProduct(two,three)),g('三連複','1頭軸ながし',betCombinations(h.slice(1,5),2).map(x=>[a,...x]))];
 }else{
 hit=[g('複勝','通常',[[a],[b]]),g('ワイド','通常',[[a,b]])];
 bal=[g('単勝','通常',[[a],[b]]),g('馬連','BOX',betCombinations(four,2),{boxHorses:four})];
 high=[g('馬単','フォーメーション',betProduct(two,three)),g('三連複','フォーメーション',betProduct(two,six,six))];
 }
 const variants=shotVariants(h,t),plans=[hit,bal,high,[variants[4]]].map((groups,i)=>{const name=Object.keys(BET_CAP)[i],keys=groups.flatMap(x=>x.combos.map(c=>x.type+'|'+(x.ordered?c:[...c].sort()).join('|')));return {name,cap:BET_CAP[name],groups,points:keys.length,valid:keys.length<=BET_CAP[name]&&new Set(keys).size===keys.length}});
 if(plans.some(p=>!p.valid)||variants.some(g=>g.combos.length>BET_CAP['一撃']))return null;
 const candidate=BET_MATRIX[q.stars]?.[q.absoluteFlames-1]??'保留';
 return {version:BET_PATTERN_VERSION,tier:t,plans,variants,candidate,display:q.new?'保留':candidate,final:'HOLD',holdReason:q.new?'NEWBORN_FORMAL_GRADE_MISSING':'ODDS_AND_RACE_CHANGE_UNVERIFIED'};
}
// Formation projection: only use a compact grid when its Cartesian expansion
// (excluding duplicate horses, deduplicating unordered tickets) is identical.
function compactBetRows(g){
 if(!g.combos.length)return null;
 const arity=g.combos[0].length;
 if(!g.combos.every(c=>c.length===arity))return null;
 const rows=Array.from({length:arity},(_,i)=>[...new Set(g.combos.map(c=>c[i]))]);
 const key=c=>(g.ordered?c:c.slice().sort()).join('|');
 const original=new Set(g.combos.map(key)),computed=new Set();
 function walk(i,c){if(i===rows.length){computed.add(key(c));return}for(const id of rows[i])if(!c.includes(id))walk(i+1,[...c,id]);}
 walk(0,[]);
 if(original.size!==g.combos.length||computed.size!==original.size||[...computed].some(k=>!original.has(k)))return null;
 const labels=arity===1?['対象馬']:g.ordered?['1着','2着','3着'].slice(0,arity):arity===2?['軸','相手']:g.method==='2頭軸ながし'?['軸1','軸2','相手']:['馬1','馬2','馬3'];
 // If a future plan has a multi-horse first column and is not a one-head axis, label as formation.
 if(!g.ordered&&arity===2&&rows[0].length>1)return rows.map((horses,i)=>({label:'馬'+(i+1),horses}));
 return rows.map((horses,i)=>({label:labels[i],horses}));
}
function renderBetGroup(r,g){
 const byId=new Map(r.horses.map(h=>[h.horseId,h]));
 if(g.combos.some(c=>c.some(id=>!byId.has(id))))return '<p class=sub>出走馬照合不一致のため保留</p>';
 const chip=id=>{const h=byId.get(id),m=displayMark(r,h),label=h.no==null?h.name:h.no;return '<span class="bp-chip" style="'+frameStyle(h)+'" title="'+esc(h.name)+'"><small>'+esc(m)+'</small>'+esc(label)+'</span>'};
 const combo=(ids,ordered)=>'<div class="bp-combo">'+ids.map(chip).join('<span class=bp-sep>'+(ordered?'→':'−')+'</span>')+'</div>';
 let rows=null;
 // For non-Cartesian structures verify exact expansion before compact display.
 const key=c=>(g.ordered?c:[...c].sort()).join('|'),eq=cs=>{const a=new Set(cs.map(key)),b=new Set(g.combos.map(key));return a.size===b.size&&[...a].every(k=>b.has(k))};
 if(g.multiAxes?.length===1&&eq(betCombinations(g.opponents,2).flatMap(p=>betProduct([g.multiAxes[0],...p],[g.multiAxes[0],...p],[g.multiAxes[0],...p]))))rows=[{label:'軸1頭',horses:g.multiAxes},{label:'相手',horses:g.opponents}];
 else if(g.multiAxes?.length===2&&eq(g.opponents.flatMap(x=>betProduct([...g.multiAxes,x],[...g.multiAxes,x],[...g.multiAxes,x]))))rows=[{label:'軸2頭',horses:g.multiAxes},{label:'相手',horses:g.opponents}];
 else if(g.boxHorses&&eq(g.ordered?betProduct(g.boxHorses,g.boxHorses,g.boxHorses):betCombinations(g.boxHorses,g.combos[0]?.length??2)))rows=[{label:'BOX',horses:g.boxHorses}];
 else rows=compactBetRows(g);
 return '<div class=bp-group><div class=bp-ghead><b>'+esc(g.type)+'</b><span>'+esc(g.method)+'</span><b>'+g.combos.length+'点</b></div>'+(rows?'<div class=bp-formation>'+rows.map(row=>'<div class=bp-frow><span class=bp-role>'+esc(row.label)+'</span><div class=bp-horses>'+row.horses.map(chip).join('')+'</div></div>').join('')+'</div>':'<div class=bp-combos>'+g.combos.map(c=>combo(c,g.ordered)).join('')+'</div>')+'</div>';
}
function changeShotVariant(el){
 const r=pre.find(x=>x.id===el.dataset.raceId),trial=r&&makeBetPatterns(referenceFor(r)),g=trial?.variants[Number(el.value)],p=el.closest('.bp-plan');
 if(!g||!p)return;
 p.querySelector('.bp-shot-content').innerHTML=renderBetGroup(r,g);
 p.querySelector('.bp-summary').textContent='三連単 '+g.method;
 p.querySelector('.bp-total').textContent=g.combos.length+' / 60点';
}
function refPlan(r){
 if(typeof marketHold==='function'&&marketHold(r))return '<p class=sub>買い目保留（市場評価HOLD・市場前参考順位のみ表示）</p>';
 const q=referenceFor(r),trial=staleScratch(r)?null:makeBetPatterns(q);if(!trial)return '<p class=sub>参考順位不足のため生成保留</p>';
 const ids=new Set(r.horses.filter(h=>!h.status).map(h=>h.horseId));
 if([...trial.plans.flatMap(p=>p.groups),...trial.variants].some(g=>g.combos.some(c=>c.some(id=>!ids.has(id)))))return '<p class=sub>出走馬照合不一致のため保留</p>';
 const plan=p=>{const selected=trial.display===p.name,shot=p.name==='一撃',g=p.groups[0];
 const body=shot?'<label class=bp-method-label>買い方（参考比較）<select class=bp-method-select data-race-id="'+esc(r.id)+'" onchange="changeShotVariant(this)">'+trial.variants.map((v,i)=>'<option value="'+i+'"'+(i===4?' selected':'')+'>'+esc(v.method)+'　'+v.combos.length+'点</option>').join('')+'</select></label><div class=bp-shot-content>'+renderBetGroup(r,g)+'</div>':p.groups.map(g=>renderBetGroup(r,g)).join('');
 return '<details class="bp-plan'+(selected?' bp-picked':'')+'"'+(selected?' open':'')+'><summary><span class=bp-name>'+esc(p.name)+(selected?'<span class=bp-badge>暫定推奨</span>':'')+'</span><span class=bp-summary>'+(shot?'三連単 '+esc(g.method):p.groups.map(g=>esc(g.type)+' '+g.combos.length+'点').join('・'))+'</span><b class=bp-total>'+p.points+' / '+p.cap+'点</b></summary><div class=bp-body>'+body+'</div></details>'};
 const reason=q.new?'新馬戦：正式等級未確定のため推奨保留（マトリクス候補：'+trial.candidate+'）':trial.display==='見送り'?'見送り候補（全パターンの仮想検証は継続）':'参考推奨：'+trial.display;
 return '<div class=bp-status><b>'+esc(reason)+'</b><small>参考構造：'+trial.tier+'型｜最終推奨：保留（オッズ・当日変更未確認）</small></div><div class=bp-list>'+trial.plans.map(plan).join('')+'</div><p class=bp-note>点数 / 上限点数。'+(marketApplied(r)?'市場反映後':'市場前')+'参考順位による可変試案。一撃は比較用に1方式だけ切替表示（正式選定は保留）。購入機能なし。馬番未確定は馬名表示。</p>';
}

function bets(){
 const r=races[race];return postSummary(r.date)+select(races.map(t=>t.no+'R '+esc(t.name)),race,'choose')+(postRace(r)?postRacePanel(r):card('買い目候補（参考）',status(r)+refPlan(r)))
}
function research(){
return postSummary(days[day])+card('分析','<p class=entry-notice>正式採点・独立検証の結果は掲載していません。参考買い目収支は上記の事後再現です。</p>')
}
/* コース解説: 既存サイトのコース解説タブ構成を再現（競馬場チップ＋芝/ダート切替＋件数＋一覧＋解説展開）。
   データは courses.js（既存公開資料）のみ。コース図はJRA公式コース紹介ページのコース平面図を公式URL参照（出典・リンク付き） */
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
/* JRA公式「コース紹介」各競馬場ページのコース平面図。画像URLは2026-12-17に各公式ページ実物で確認したもの（福島のみversion付き）。
   画像は公式URLをそのまま参照し、再配布しない。平面図は芝・ダート両コースを含む1枚のため芝/ダート切替でも同じ図 */
const JRA_COURSE={
 '札幌':['sapporo','pic_course_heimenzu.gif'],
 '函館':['hakodate','pic_course_heimenzu.gif'],
 '福島':['fukushima','pic_course_heimenzu.gif?version=202407'],
 '新潟':['niigata','pic_course_heimenzu.gif'],
 '東京':['tokyo','pic_course_heimenzu.gif'],
 '中山':['nakayama','pic_course_heimenzu.gif'],
 '中京':['chukyo','pic_course_heimenzu.gif'],
 '京都':['kyoto','pic_course_heimenzu.gif'],
 '阪神':['hanshin','pic_course_heimenzu.gif'],
 '小倉':['kokura','pic_course_heimenzu.gif']
}
function courseMap(venue){
 const j=JRA_COURSE[venue]
 if(!j)return ''
 const page='https://www.jra.go.jp/facilities/race/'+j[0]+'/course/'
 const img=page+'img/'+j[1]
 return '<figure class=course-map><img src="'+img+'" alt="'+venue+'競馬場 コース平面図（JRA公式）" loading="lazy" onerror="this.hidden=true;this.nextElementSibling.hidden=false">'
  +'<p class=course-map-fallback hidden>コース平面図を読み込めませんでした。<a href="'+page+'" target="_blank" rel="noopener">JRA公式 コース紹介（'+venue+'競馬場）</a>で確認してください。</p>'
  +'<figcaption>出典: <a href="'+page+'" target="_blank" rel="noopener">JRA公式 コース紹介（'+venue+'競馬場）</a></figcaption></figure>'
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
if(!loaded){loaded=true;const script=document.createElement('script');script.src='courses.js';script.onload=()=>{if(page===5)draw()};script.onerror=()=>{$('main').textContent='コース資料を開けません。ファイル一式を展開してください。'};document.head.append(script);return '読込中'}
if(typeof archive==='undefined')return '読込中'
const all=archive.courses
const fbtn=(label,on,fn)=>'<button class=fbtn type=button aria-pressed="'+on+'" onclick="'+fn+'">'+label+'</button>'
let html='<p class=course-src>出典: 馬券EVラボ 全133コース統合マスター v1（地形数値はJRA公式）。解説はコース形状に基づく観察点で、実測統計ではありません</p>'
html+='<div class=cvenue-rows role=group aria-label="競馬場で絞り込み"><div class=cvenue-row>'+join(VENUE_MAJOR,x=>fbtn(x,cv===x,"cvenue('"+x+"')"))+'</div><div class=cvenue-row>'+join(VENUE_LOCAL,x=>fbtn(x,cv===x,"cvenue('"+x+"')"))+'</div></div>'
html+='<div class=filters role=group aria-label="芝とダートの切り替え">'+fbtn('芝・ダート',cs==='all',"csurf('all')")+fbtn('芝',cs==='芝',"csurf('芝')")+fbtn('ダート',cs==='ダート',"csurf('ダート')")+'</div>'
const shown=all.filter(c=>c.venue===cv&&(cs==='all'||c.surface===cs))
 .sort((a,b)=>a.surface!==b.surface?(a.surface==='芝'?-1:1):a.distance-b.distance)
html+='<p class=course-count>'+shown.length+'コース表示（全'+all.length+'コース）</p>'
html+='<div class=course-group><h3>'+esc(cv)+'</h3>'+courseMap(cv)
html+=join(shown,c=>{
 const feat=(c.straight==null||c.elevDiff==null)?'<p class=course-straight-note>直線コース</p>':'<div class=course-nums><div class=course-num><span class=course-num-l>最後の直線</span><span class=course-num-v>'+esc(c.straight)+'<span class=course-num-u>m</span></span></div><div class=course-num><span class=course-num-l>高低差</span><span class=course-num-v>'+esc(c.elevDiff)+'<span class=course-num-u>m</span></span></div></div>'
 const kw=c.keywords?'<div class=course-kwchips>'+String(c.keywords).split('・').map(k=>'<span class=ckw>'+esc(k.trim())+'</span>').join('')+'</div>':''
 const hit=courseTarget&&c.venue===courseTarget.venue&&c.surface===courseTarget.surface&&+c.distance===courseTarget.distance
 return '<div class="course-row'+(hit?' course-hit':'')+'"'+(hit?' id=course-target':'')+'><button class=course-head type=button aria-expanded="false" onclick="toggleCourse(this)"><span class=course-main><span class=course-name>'+esc(c.course)+'</span><span class=course-sub>'+esc(subLine(c))+'</span></span><span class=course-toggle>解説 ＋</span></button>'
 +'<div class=course-body hidden><h4 class=course-sec-h>コースの特徴</h4>'+feat+(kw?'<h4 class=course-sec-h>攻略ポイント</h4>'+kw:'')+'<p class=course-text>'+esc(c.text)+'</p>'+statsHtml(c)+'</div></div>'
})
return html+'</div>'
}
// JRA発売レース一覧で土日とも対象順を確認（12/19・12/20）。
const win5Sets=[
{date:'2026-12-19',label:'12/19（土）',source:'https://www.jra.go.jp/kouza/yoko/2026/1219.pdf',ids:['202609050510','202606050510','202607040511','202609050511','202606050511'],notice:'12/19（土）対象5競走・JRA発売予定表確認済。枠順確定。選択は試算のみ。'},
{date:'2026-12-20',label:'12/20（日）',source:'https://www.jra.go.jp/kouza/yoko/2026/1220.pdf',ids:['202606050610','202609050610','202607040611','202606050611','202609050611'],notice:'12/20（日）対象5競走・JRA発売予定表確認済。朝日杯FSのみ金曜確定枠順。残る4競走は木曜取得・枠順未発表。選択は試算のみ。'}]
const win5Selected=new Map()
// v5.3: WIN5選択状態をlocalStorageへ保存し再読込後に復元する。
// 取消・除外馬の選択も保持し、要再選択表示を維持する（自動代替なし）。
const W5_STORE_KEY='win5Selected_v1'
function w5Save(){try{localStorage.setItem(W5_STORE_KEY,JSON.stringify(Object.fromEntries([...win5Selected].map(([k,v])=>[k,[...v]]))))}catch(e){}}
function w5Restore(){
 try{
  const raw=localStorage.getItem(W5_STORE_KEY);if(!raw)return
  const obj=JSON.parse(raw),valid=new Set(win5Sets.flatMap(x=>x.ids))
  for(const [rid,ids] of Object.entries(obj||{}))
   if(valid.has(rid)&&Array.isArray(ids))win5Selected.set(rid,new Set(ids.filter(x=>typeof x==='string')))
 }catch(e){}
}
w5Restore()
const win5Set=()=>win5Sets[day]
const win5Races=()=>win5Set().ids.map(id=>pre.find(r=>r.id===id&&r.date===win5Set().date))
const w5Priority=m=>({'◎':0,'○':1,'▲':2,'△':3,'―':4,'消':5,'消し':5}[m]??4)
const w5Ordered=r=>r.horses.filter(h=>!h.status).sort((a,b)=>w5Priority(displayMark(r,a))-w5Priority(displayMark(r,b))||(isDebut(r)?((debutView(r,b).total??-1)-(debutView(r,a).total??-1)):compare(4,-1)(a,b)))
const w5Picked=(r,h)=>!!win5Selected.get(r.id)?.has(h.horseId)
function win5Totals(){
 const counts=win5Races().map(r=>r?r.horses.filter(h=>!h.status&&w5Picked(r,h)).length:0)
 return {counts,points:counts.reduce((a,b)=>a*b,1)}
}
// v5.2隔離接続: 既選択馬が全頭取消・除外の競走は「要再選択・0頭」と表示し、
// 別馬を自動選択しない。他競走の選択は維持する（組み合わせ0点・0円）。
function w5NeedsReselect(r){
 const sel=win5Selected.get(r.id)
 if(!sel||!sel.size)return false
 return r.horses.filter(h=>!h.status&&sel.has(h.horseId)).length===0
}
function win5Chips(r,leg){
 const ordered=w5Ordered(r)
 // 選択馬を先頭に保持し、その他も省略しない。馬番未発表時は馬名で識別。
 const sorted=[...ordered.filter(h=>w5Picked(r,h)),...ordered.filter(h=>!w5Picked(r,h))].slice(0,8)
 return join(sorted,h=>'<button type=button class="w5chip'+(w5Picked(r,h)?' selected':'')+'" data-slot="'+h.slot+'" aria-pressed="'+w5Picked(r,h)+'" aria-label="'+esc(h.name)+' '+(w5Picked(r,h)?'選択済み':'未選択')+'" onclick="win5Toggle('+leg+','+h.slot+')"><small>'+esc(displayMark(r,h))+' '+(h.no??'―')+'</small><b>'+esc([...h.name].slice(0,4).join(''))+'</b></button>')
}
function win5Toggle(leg,slot){
 const r=win5Races()[leg],h=r?.horses.find(h=>h.slot===slot);if(h)win5Change(leg,slot,!w5Picked(r,h))
}
function win5Change(leg,slot,on){
 const r=win5Races()[leg],h=r?.horses.find(h=>h.slot===slot);if(!h||h.status)return
 if(!win5Selected.has(r.id))win5Selected.set(r.id,new Set())
 const set=win5Selected.get(r.id);on?set.add(h.horseId):set.delete(h.horseId)
 w5Save()
 const {counts,points}=win5Totals()
 $('#w5points').textContent=points.toLocaleString('ja-JP')+'点'
 $('#w5cost').textContent=(points*100).toLocaleString('ja-JP')+'円'
 $('#w5progress').textContent=counts.filter(Boolean).length+'/5'
 const el=document.getElementById('w5count'+leg);if(el)el.textContent=counts[leg]+'頭'
 const rs=document.getElementById('w5reselect'+leg);if(rs)rs.textContent=w5NeedsReselect(r)?'要再選択':''
 const chips=document.getElementById('w5chips'+leg)
 if(chips){const focused=chips.contains(document.activeElement);chips.innerHTML=win5Chips(r,leg);if(focused)chips.querySelector('[data-slot="'+slot+'"]')?.focus({preventScroll:true})}
 const check=document.getElementById('w5check'+leg+'-'+slot);if(check)check.checked=on
}
function win5Horse(leg,slot){const r=win5Races()[leg];if(r)horse(0,slot,r)}
function win5Expand(leg){
 const panel=document.getElementById('w5panel'+leg),button=document.getElementById('w5open'+leg)
 if(!panel||!button)return
 panel.hidden=!panel.hidden;button.setAttribute('aria-expanded',String(!panel.hidden))
}
function win5Clear(){
 win5Races().forEach((r,leg)=>{if(r)r.horses.filter(h=>w5Picked(r,h)).forEach(h=>win5Change(leg,h.slot,false))})
 win5Selected.clear();w5Save();win5Races().forEach((r,leg)=>{const rs=document.getElementById('w5reselect'+leg);if(rs)rs.textContent=''})
}
function win5Preset(mode){
 const rr=win5Races();if(rr.some(r=>!r||!referenceFor(r)||staleScratch(r))){return}
 const priority=rr.map((r,i)=>({i,gap:referenceFor(r)?.gap??0})).sort((a,b)=>b.gap-a.gap)
 // Standard: narrow only the widest leading margin. Small: one per leg.
 const narrow=priority[0]?.i
 win5Clear()
 rr.forEach((r,i)=>{if(!r)return;const q=referenceFor(r);const n=mode==='small'||i===narrow?1:2; q?.order.slice(0,n).forEach(id=>{const h=r.horses.find(x=>x.horseId===id);if(h)win5Change(i,h.slot,true)})})
}
function win5(){
 const rr=win5Races(),{counts,points}=win5Totals()
 return '<p class=entry-notice>'+win5Set().notice+'</p>'+(rr.some(r=>r&&typeof marketHold==='function'&&marketHold(r))?'<p class=sub>市場評価HOLDを含むため一括候補は保留。手動選択のみ可能です。</p>':'')+'<p class=sub>参考候補：各競走の市場前順位。少点数1点、標準16点（最大1,600円/100円単位）。当日オッズ未評価。自動購入しません。</p><div class=pick><button '+(rr.some(r=>!r||!referenceFor(r)||staleScratch(r)||typeof marketHold==='function'&&marketHold(r))?'disabled':'')+' onclick="win5Preset(\'small\')">少点数候補</button><button '+(rr.some(r=>!r||!referenceFor(r)||staleScratch(r)||typeof marketHold==='function'&&marketHold(r))?'disabled':'')+' onclick="win5Preset(\'standard\')">標準候補</button></div>'
 +'<div class=w5total><div><small>選択済み</small><strong id=w5progress>'+counts.filter(Boolean).length+'/5</strong></div><div><small>組み合わせ</small><strong id=w5points>'+points.toLocaleString('ja-JP')+'点</strong></div><div><small>購入想定額</small><strong id=w5cost>'+(points*100).toLocaleString('ja-JP')+'円</strong></div></div>'
 +'<section class=w5list>'+join(rr,(r,leg)=>r?'<div class=w5leg><div class=w5head><button class=w5open id=w5open'+leg+' aria-controls=w5panel'+leg+' aria-expanded=false onclick="win5Expand('+leg+')"><small>第'+(leg+1)+'競走</small><strong>'+esc(r.venue)+r.no+'R</strong><small>'+esc(r.time)+'　<span class=w5arrow></span></small></button><div class=w5chips id=w5chips'+leg+' aria-label="馬の選択（上位8頭）">'+win5Chips(r,leg)+'</div><b class=w5count id=w5count'+leg+'>'+counts[leg]+'頭</b><b class=w5reselect id=w5reselect'+leg+'>'+(w5NeedsReselect(r)?'要再選択':'')+'</b></div><div class=w5meta>'+status(r)+'</div><div class=w5panel id=w5panel'+leg+' hidden><p class=sub>'+esc(r.name)+'／'+esc(compactTrack(typeof itTrack==='function'?itTrack(r):r.track))+'／'+(r.entryConfirmed?'枠順確定':'枠順未発表')+'　印順・同印は総合力順</p><div class=table>'+join(w5Ordered(r),h=>'<div class=w5detailrow><input id="w5check'+leg+'-'+h.slot+'" type=checkbox aria-label="'+esc(h.name)+'を選択" onchange="win5Change('+leg+','+h.slot+',this.checked)" '+(w5Picked(r,h)?'checked':'')+'>'+sharedHorseRow(r,h,'win5Horse('+leg+','+h.slot+')')+'</div>')+'</div></div></div>':'<div class=w5leg>第'+(leg+1)+'競走：未接続</div>')+'</section>'
 +'<button type=button class=w5clear onclick="win5Clear()">全選択解除</button><p class=sub><a href="'+win5Set().source+'" target="_blank" rel="noopener">JRA対象レース出典</a>　実投票機能なし</p>'
}

function draw(){
const m=meetings.find(x=>x.date===days[day]&&x.venue===venues[v])
races=pre.filter(r=>r.date===days[day]&&r.venue===venues[v])
if(race>=races.length)race=0
$('#mode').textContent='公開確認版 / 12月19・20日'
$('nav').innerHTML=buttons(tabs,page,'tabTo')
const banner='<details class=entry-notice><summary>統合参考版の表示について</summary><p>12/19・20の能力I1a参考、条件v5実比較の試験点、市場参考を表示します。総合・印は確認済み項目による部分参考です。新回顧点・代替・競合・減点は保留。コース判定に事後情報を含みます。結果は評価入力に使用しません。新馬は専用評価です。正式採点・予測成績は未確定です。</p></details>'
$('main').innerHTML=((page<=3)?'<div class=date-select>'+pick(days.map(x=>x.slice(5).replace('-','/')+' '+['日','月','火','水','木','金','土'][new Date(x+'T12:00:00+09:00').getUTCDay()]),day,'setDay')+'</div>'+(page===2?'<h2>WIN5</h2>':'<div class=flex><h2>'+esc(venues[v])+'</h2>'+pick(venues,v,'venue')+'</div>'+banner):'<h2>'+tabs[page]+'</h2>')+[
()=>{let {venue,date,天候,芝,ダート,クッション値,芝含水率,ダート含水率,...rest}=m;if(races.length && races.every(r=>r.entryConfirmed)&&!races[0].currentWeek){rest={...rest,出走取消:races.flatMap(r=>r.horses.filter(h=>h.status).map(h=>r.no+'R '+(h.no??'―')+'番 '+h.status)).join('／')||'表示なし（取得時点）',騎手変更:'表示なし（取得時点）',更新時刻:'12/18 14:11〜14:16 JST'}}const tb=date==='2026-12-20'&&typeof TRACK_BIAS_SUNDAY!=='undefined'?TRACK_BIAS_SUNDAY:typeof TRACK_BIAS!=='undefined'?TRACK_BIAS:null;const bias=(tb&&tb.date===date&&tb.venues[venue])?card('馬場傾向（当日確定分・'+tb.asOf+'時点）',rows(Object.fromEntries(Object.entries(tb.venues[venue]).map(([k,x])=>[k,date==='2026-12-19'&&venue==='中京'&&k==='芝'?'集計内訳不足・確認待ち':x])))+(date==='2026-12-20'?'<p class=sub>出典：netkeiba（14:51〜14:53取得）。平地27R・障害1R除外。中山7Rは3着同着。内＝1〜4枠、外＝5〜8枠。4角前＝1〜4番手、中＝5〜8、後＝9以降。中山10R・阪神10R・各場11/12Rは未確定・対象外。出走母数で補正していない参考集計で、市場前点には加算しません。</p>':'<p class=sub>当日結果の参考表示。集計対象数は原票照合待ち。市場前点には加算しません。</p>')):'';return card(venue+'競馬場',rows({平地レース数:races.filter(r=>r.raceType!=='obstacle').length,出走頭数:races.reduce((n,r)=>n+r.horses.length,0),天候,芝,ダート,クッション値,芝含水率,ダート含水率}))+bias+card('馬場傾向・変更情報',rows(rest))},
()=>{const shown=races.map((r,i)=>[r,i]).filter(([r])=>!query||r.name.includes(query)||r.horses.some(h=>h.name.includes(query)));return '<section>'+(shown.length?join(shown,([r,i])=>listing(r,i)):'<p class=sub>「'+esc(query)+'」に一致するレース・馬はありません</p>')+'</section><small>確定レースは馬番順・未確定レースは馬名順／一覧の回顧＝前走回顧済み頭数／出馬表の回顧数＝接続過去走中の回顧掲載数</small>'},win5,bets,research,courses][page]()
if(page===5&&courseTarget){const el=document.getElementById('course-target')
 if(el){const btn=el.querySelector('.course-head');if(btn&&btn.getAttribute('aria-expanded')!=='true')toggleCourse(btn)
  requestAnimationFrame(()=>el.scrollIntoView({block:'start'}))}}
}
draw()



