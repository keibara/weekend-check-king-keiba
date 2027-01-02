/* Current meeting display inside the existing production navigation. Historical results and analysis stay on the original handlers. */
(function(){
'use strict';
const axes=['能力','舞台','相手','展開','仕上げ','回顧','市場'];
const sorts=['馬番','馬名','印','総合力',...axes];
const qs=s=>document.querySelector(s);
const e=x=>String(x??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const N=x=>x==null||String(x).trim()===''?null:Number.isFinite(Number(x))?Number(x):null;
const val=(r,a)=>/HOLD|競合|未取得|未判定|欠測|対象外/.test(r[a+'状態']||'')?null:N(r[a]);
const fmt=(x,sign=false)=>x==null?'—':(sign&&x>0?'+':'')+String(Number(Number(x).toFixed(1)));
const approved=s=>['確定','確定値','正式','承認済','承認済み'].includes(String(s||''));
const cancelled=r=>[r['出走状態'],r['取消状態'],r.status,r.prestart_eligibility].some(x=>/取消|除外/.test(String(x||'')));
const totalOf=r=>approved(r['総合力状態'])?N(r['総合力']):r['総合参考状態']==='参考'?N(r['総合参考']):null;
const markOf=r=>cancelled(r)||!approved(r['印状態'])?'':(['◎','○','▲','△','穴','消','消し'].includes(r['印'])?r['印']:'');
const rankMark=r=>({'◎':0,'○':1,'▲':2,'△':3,'穴':4,'消':6,'消し':6}[markOf(r)]??5);
const horseNo=r=>{const n=N(r['馬番']);return n!==null&&Number.isInteger(n)&&n>0?n:null};
const numAsc=(a,b)=>a==null?(b==null?0:1):b==null?-1:a-b;
const numDesc=(a,b)=>a==null?(b==null?0:1):b==null?-1:b-a;
const nameCmp=(a,b)=>String(a['馬名']).localeCompare(String(b['馬名']),'ja');
const stableCmp=(a,b)=>numAsc(horseNo(a),horseNo(b))||nameCmp(a,b)||String(a.entry_key||'').localeCompare(String(b.entry_key||''));
function defaultSort(rs){return rs.length&&rs.filter(r=>!cancelled(r)).every(r=>horseNo(r)!==null)?'馬番':'馬名'}
function sortHorses(rs,k){return [...rs].sort((a,b)=>{
 const status=Number(cancelled(a))-Number(cancelled(b));if(status)return status;
 if(k==='馬番')return stableCmp(a,b);
 if(k==='馬名')return nameCmp(a,b)||stableCmp(a,b);
 if(k==='印')return rankMark(a)-rankMark(b)||numDesc(totalOf(a),totalOf(b))||stableCmp(a,b);
 if(k==='総合力')return numDesc(totalOf(a),totalOf(b))||stableCmp(a,b);
 return numDesc(val(a,k),val(b,k))||stableCmp(a,b);
})}
function parse(s){
 const a=[];let row=[],cell='',q=false;for(let i=0;i<s.length;i++){const c=s[i];if(q){if(c==='"'){if(s[i+1]==='"'){cell+='"';i++}else q=false}else cell+=c}else if(c==='"'&&cell==='')q=true;else if(c===','){row.push(cell);cell=''}else if(c==='\n'||c==='\r'){if(c==='\r'&&s[i+1]==='\n')i++;row.push(cell);if(row.some(Boolean))a.push(row);row=[];cell=''}else cell+=c}
 row.push(cell);if(row.some(Boolean))a.push(row);const h=a.shift()||[];if(q||!['entry_key','race_rx','日付','馬名','区分'].every(x=>h.includes(x)))throw Error('出馬表の形式が不正です');return a.map(r=>{if(r.length!==h.length)throw Error('列数不一致');return Object.fromEntries(h.map((k,i)=>[k,r[i]]))});
}
let rows=[],error='';try{rows=parse(window.HQ51_CURRENT_WEEK?.csv||'');if(new Set(rows.map(x=>x.entry_key)).size!==rows.length)throw Error('出走キー重複')}catch(err){rows=[];error='出馬表データを取得できません。再読み込みしてください。'}
let selected='2027-01-04',track='中山',order=new Map();
const daysNow=['2027-01-04','2027-01-05'];
const labels=['1/4 月','1/5 火'];
function grouped(){const m=new Map();for(const r of rows.filter(x=>x['日付']===selected&&x['場']===track)){if(!m.has(r.race_rx))m.set(r.race_rx,[]);m.get(r.race_rx).push(r)}return [...m].sort((a,b)=>N(a[1][0]['R'])-N(b[1][0]['R']))}
function tags(r){const t=[];for(const a of axes.slice(1,5)){let n=val(r,a);if(n)t.push('<span class="hq7-tag '+(n>0?'hq7-good':'hq7-bad')+'">'+(n>0?'＋':'−')+a+(a==='展開'?'参考':'候補')+'</span>')}if(N(r['先行比率'])!==null)t.push('<span class="hq7-tag">先行 '+Math.round(N(r['先行比率'])*100)+'%</span>');if(N(r['調教日数'])>0)t.push('<span class="hq7-tag">調教 '+N(r['調教日数'])+'日</span>');return t.slice(0,4).join('')}
function horseRow(r){
 const total=cancelled(r)?null:totalOf(r), mark=markOf(r);
 const scores=axes.map((a,i)=>{const v=val(r,a),s=fmt(v,i!==0),c=v===null?'hq7-miss':i===0?'':v>0?'hq7-pos':v<0?'hq7-neg':'hq7-zero';return '<div class="hq7-score" title="'+e(r[a+'状態']||'未確認')+'"><span>'+a+'</span><b class="'+c+(s.length>=5?' hq7-long':'')+'">'+s+'</b></div>'}).join('');
 const details=axes.map(a=>'<dt>'+a+'</dt><dd>'+e(r[a+'状態']||'未確認')+'　'+e(r[a+'強度']||'')+'</dd>').join('');
 return '<details class="hq7-horse"><summary><div class="hq7-id"><span class="hq7-no">'+(horseNo(r)===null?'—':e(r['馬番']))+'</span><strong class="hq7-name">'+e(r['馬名'])+'</strong><span class="hq7-rider">'+e(r['騎手']||'—')+' <b>'+e(r['斤量']||'—')+'</b></span><span class="hq7-total"><small>総合力'+(total!==null&&!approved(r['総合力状態'])?'（参）':'')+'</small>'+fmt(total)+'</span><span class="hq7-mark '+({'◎':'mk1','○':'mk2','▲':'mk-ippatsu','△':'mk3'}[mark]||'')+'">'+(cancelled(r)?'<span title="取消・除外">消</span>':e(mark||'—'))+'</span></div><div class="hq7-scores">'+scores+'</div><div class="hq7-tags">'+tags(r)+'<span class="hq7-more">⌄</span></div></summary><div class="hq7-detail"><dl>'+details+'</dl><p class="sub">展開は位置・上がりの参考。仕上げは時計比較の候補。</p></div></details>';
}
function renderRoster(id,rs){
 const sort=order.get(id)||defaultSort(rs),arr=sortHorses(rs,sort);
 if(rs[0]['区分']!=='通常')return '<p class="sub">専用評価未接続</p><div class="hq7-roster">'+arr.map(r=>'<div class="hq7-dedicated"><span class="hq7-miss">—</span>　<b>'+e(r['馬名'])+'</b></div>').join('')+'</div>';
 const cov=axes.map(a=>'<div><span>'+a+'</span><b>'+rs.filter(x=>val(x,a)!==null).length+'/'+rs.length+'</b></div>').join('');
 return '<div class="flex"><h3>出馬表</h3><label class="hq7-sort">並び順 <select data-hq-sort="'+e(id)+'" aria-label="出馬表の並び順">'+sorts.map(a=>'<option value="'+a+'" '+(a===sort?'selected':'')+'>'+a+'順</option>').join('')+'</select></label></div><div class="hq7-coverage">'+cov+'</div><p class="sub hq7-note">参考評価｜— 保留・未接続 ／ 0 確認済中立</p><div class="hq7-roster">'+arr.map(horseRow).join('')+'</div>';
}
function card([id,rs],i){
 const r=rs[0],show=typeof query!=='undefined'&&query?rs.some(x=>x['馬名'].includes(query))||[r['級'],r['R']+'R',r['場']].some(x=>String(x).includes(query)):true;if(!show)return '';
 const review=rs.filter(x=>val(x,'回顧')!==null).length;
 return '<details class="hq7-race" data-hq-race="'+e(id)+'" '+(i===0?'open':'')+'><summary class="head"><div class="flex"><span class="num">'+e(r['R'])+'R</span><strong>'+e(r['級'])+'</strong><time>'+e(r['発走']||'')+'</time><span class="hq7-arrow">⌄</span></div><div class="sub hq7-race-meta"><b class="'+(String(r['距離']).startsWith('芝')?'grass':'sand')+'">'+e(r['距離']||'')+'</b> <span>'+rs.length+'頭</span> <span>'+(r['区分']==='通常'?'回顧 '+review+'/'+rs.length:'専用評価')+'</span> <span>'+(r['想定']&&r['想定']!=='HOLD'?'想定 '+e(r['想定']):'')+'</span></div></summary><div class="hq7-race-body" data-hq-body="'+e(id)+'">'+renderRoster(id,rs)+'</div></details>';
}
function selections(){return '<div class="date-select"><div class="pick">'+daysNow.map((d,i)=>'<button data-hq-day="'+d+'" class="'+(selected===d?'on':'')+'" aria-pressed="'+(selected===d)+'">'+labels[i]+'</button>').join('')+'</div></div><div class="flex"><h2>'+e(track)+'</h2><div class="pick">'+['中山','京都'].map(v=>'<button data-hq-venue="'+v+'" class="'+(track===v?'on':'')+'" aria-pressed="'+(track===v)+'">'+v+'</button>').join('')+'</div></div>'}
const historicalDraw=draw;
function current(){
 qs('nav').innerHTML=buttons(tabs,page,'tabTo');
 const m=qs('#mode');if(m)m.textContent='1/4・5';
 const main=qs('main'),rs=grouped(),dayRows=rows.filter(x=>x['日付']===selected),notice=error||(!dayRows.length?'出馬表は原票受領後に掲載します。':'仮登録・参考評価（馬番・枠順・総合力・印は未確定）');
 let body='';
 if(page===0){body='<section><h3>'+e(track)+'競馬場</h3><div class="row"><span>登録レース</span><b>'+rs.length+'R</b></div><div class="row"><span>登録頭数</span><b>'+rs.reduce((n,x)=>n+x[1].length,0)+'頭</b></div><div class="row"><span>馬場状態・変更情報</span><b>未確定</b></div></section>'}
 else if(page===2){body='<section><h3>WIN5</h3><p class="sub">対象レースと評価が確定後に接続します。</p></section>'}
 else{body=rs.length?'<section class="hq7-list">'+rs.map(card).join('')+'</section>':'<section><p class="sub">'+e(notice)+'</p></section>'}
 main.innerHTML=selections()+'<p class="entry-notice">'+e(notice)+'</p>'+body;
 main.querySelectorAll('[data-hq-day]').forEach(b=>b.onclick=()=>{selected=b.dataset.hqDay;current()});
 main.querySelectorAll('[data-hq-venue]').forEach(b=>b.onclick=()=>{track=b.dataset.hqVenue;current()});
 bindSort(main,rs);
 // Opening another race collapses the previous one, as in the existing site.
 main.querySelectorAll('.hq7-race').forEach(x=>x.addEventListener('toggle',()=>{if(x.open&&x.isConnected)main.querySelectorAll('.hq7-race[open]').forEach(y=>{if(y!==x)y.open=false})}));
}
function bindSort(root,rs){root.querySelectorAll('[data-hq-sort]').forEach(s=>s.onchange=()=>{const id=s.dataset.hqSort;order.set(id,s.value);const a=rs.find(x=>x[0]===id);const b=[...qs('main').querySelectorAll('[data-hq-body]')].find(x=>x.dataset.hqBody===id);if(a&&b){b.innerHTML=renderRoster(id,a[1]);bindSort(b,rs)}})}
draw=function(){if(page<=2)current();else{historicalDraw();const m=qs('#mode');if(m)m.textContent=page===3||page===4?'過去開催':'コース解説'}};
draw();
})();
