const paceCache=new WeakMap(),paceStage=new Map();
function paceHold(r,reason){return{code:'HOLD',reason:reason||'展開データ未接続のため保留',e:null,f:null,possible:[],coverage:0,k:0,n:r.horses.length,horses:r.horses.map(h=>({id:h.horseId,slot:h.slot,pos:[{mean:null,samples:0},{mean:null,samples:0},{mean:null,samples:0}],stretch:null,stretchSamples:0,arrows:0}))}}
function paceFor(r){
 // 通常戦（今週）は検証済み新paceDataを正とする。欠測時は明示HOLDとし、旧計算へ黙って戻さない。
 if(r.paceData&&Array.isArray(r.paceData.horses))return r.paceData;
 if(r.currentWeek||r.raceType==='regular'||r.raceType==='newcomer'||r.raceType==='obstacle')return paceHold(r);
 if(!paceCache.has(r))paceCache.set(r,PACE_TRIAL.analyze(r,isDebut(r)));return paceCache.get(r)}
function paceRange(a,scale=1,unit=''){if(!a)return '―';const f=v=>(v*scale).toFixed(1)+unit;return a.length<2||Math.abs(a[1]-a[0])<1e-8?f(a[0]):f(a[0])+'–'+f(a[1])}
function paceCourse(r){
 const m=String(r.track||'').match(/(芝|ダート)\s*(\d+)\s*m/);
 if(!m||typeof PACE_COURSES==='undefined')return '<p class=pace-note>コース情報：未接続</p>';
 const list=PACE_COURSES.filter(c=>c.venue===r.venue&&c.surface===m[1]&&c.distance===+m[2]);
 if(list.length!==1)return '<p class=pace-note>コース情報：'+(list.length?'内外回り未特定':'未接続')+'</p>';
 const c=list[0],ss=c.styles.filter(x=>x.starts>0&&Number.isFinite(x.win));
 return '<div class=pace-course><b>'+esc(c.course)+'</b><span>直線 '+esc(c.straight??'―')+'m</span><p>'+esc(c.keywords??'')+'</p>'+
 (ss.length?'<div class=pace-course-grid>'+join(ss,x=>'<div>'+esc(x.name)+' <b>'+esc(x.win)+'%</b><small>'+x.starts+'走</small></div>')+'</div><small>過去3年の勝率（掲載分）・脚質定義は本試験と別</small>':'<small>コース脚質成績：未掲載</small>')+
 '<p class=pace-note>当日馬場・バイアス：未反映</p></div>';
}
function paceHorseSvg(){return '<svg class=pace-svg viewBox="0 0 64 40" aria-hidden=true><path d="M8 22 Q6 12 14 10 L26 8 Q34 2 40 4 L44 0 L46 6 Q52 8 54 14 L58 22 L54 24 L48 18 Q46 26 48 34 L44 34 L40 26 L24 26 L20 34 L16 34 L18 24 Q12 26 8 22Z" fill="#8a5a33"/><path d="M54 14 Q62 18 60 30 L56 28 Q56 20 52 16Z" fill="#5b3a1e"/><circle cx="42" cy="7" r="1.6" fill="#111"/></svg>'}
function pacePanel(r,i){
 const a=paceFor(r),stage=paceStage.get(r.id)||0,by=new Map(r.horses.map(h=>[h.horseId,h])),valid=(a.horses||[]).filter(h=>!by.get(h.id)?.status),N=valid.length||r.horses.length;
 const known=valid.filter(h=>h.pos[stage].mean!=null).sort((x,y)=>x.pos[stage].mean-y.pos[stage].mean||x.slot-y.slot);
 const unknown=valid.filter(h=>h.pos[stage].mean==null);
 // rows: greedy collision avoidance, x from normalized position
 const rows=[];const placed=known.map(q=>{const x=11+q.pos[stage].mean*80;let row=rows.findIndex(last=>x-last>15);if(row<0){rows.push(x);row=rows.length-1}else rows[row]=x;return{q,x,row}});
 const height=Math.max(120,rows.length*66+16);
 const tile=({q,x,row})=>{const h=by.get(q.id);const arrows=stage===2&&q.arrows?'<span class="pace-arrows'+(q.stretchSamples===1?' pace-arrows-thin':'')+'" aria-label="直線伸び'+q.arrows+'">'+'‹'.repeat(q.arrows)+'</span>':'';
  return '<button type=button class=pace-unit style="left:'+x+'%;top:'+(8+row*66)+'px" onclick="horse('+i+','+h.slot+')" aria-label="'+esc(h.name)+' 詳細">'+arrows+'<span class=pace-token>'+paceHorseSvg()+'<span class=pace-number style="'+frameStyle(h)+'">'+esc(h.no??'―')+'</span></span><span class=pace-hname>'+esc(h.name.slice(0,4))+'</span></button>'};
 const unknownTile=q=>{const h=by.get(q.id);return '<button type=button class="pace-unit pace-unit-static" onclick="horse('+i+','+h.slot+')"><span class=pace-token>'+paceHorseSvg()+'<span class=pace-number style="'+frameStyle(h)+'">'+esc(h.no??'―')+'</span></span><span class=pace-hname>'+esc(h.name.slice(0,4))+'</span></button>'};
 const hypothesis={H:'差し・追込に展開が向く可能性。逃げ・先行は消耗に注意。',MH:'中団・差しに展開が向く可能性。前方は競り合いに注意。',M:'脚質による一律の有利不利は設定しない。',SM:'逃げ・先行に展開が向く可能性。後方は届かないリスク。',S:'逃げ・先行に展開が向く可能性。差し・追込は届かないリスク。',HOLD:'展開有利・不利は保留。'};
 const paceLabel=a.code==='HOLD'?'保留':(PACE_TRIAL.labels[a.code]||'保留');
 return '<div class=pace-panel><div class=pace-header><b>展開予想</b><span class="pace-badge pace-'+a.code+'">参考ペース '+esc(paceLabel)+'</span></div>'+
 '<div class=pace-metrics><span>逃げ換算 <b>'+paceRange(a.e,1,'頭')+'</b></span><span>先行割合 <b>'+paceRange(a.f,100,'%')+'</b></span>'+(a.k!=null?'<span>観測 <b>'+a.k+'/'+a.n+'頭</b></span>':'')+'</div>'+
 (a.reason?'<p class=pace-note>'+esc(a.reason)+(a.possible&&a.possible.length?'（可能範囲 '+a.possible.map(k=>PACE_TRIAL.labels[k]).join('／')+'）':'')+'</p>':'')+
 '<div class=pace-tabs role=group aria-label="通過区間">'+join(['序盤','3コーナー','4コーナー'],(n,j)=>'<button type=button aria-pressed="'+(stage===j)+'" onclick="setPaceStage('+i+','+j+')">'+n+'</button>')+'</div>'+
 '<div class="pace-track '+(String(r.track).startsWith('芝')?'pace-turf':'pace-dirt')+'"><div class=pace-direction>← 進行方向・先頭<span style="float:right">後方</span></div><div class=pace-field style="height:'+height+'px">'+placed.map(tile).join('')+'</div></div>'+
 '<div class=pace-caption>位置根拠 '+known.length+'/'+N+'頭 ・ '+(stage===0?'序盤は最初の観測地点の参考値（スタート直後ではない）':'通過順位の正規化平均')+'。横＝推定順、上下は重なり回避のみで内外・馬間距離を示しません。</div>'+
 (stage===2?'<div class=pace-caption><b>直線伸び</b> <span class=pace-arrows>‹‹‹</span>強い <span class=pace-arrows>‹‹</span>期待 <span class=pace-arrows>‹</span>やや　薄色＝根拠1走、印なし＝基準未達／未確認。矢印は総合点に加算しません。</div>':'')+
 (unknown.length?'<div class=pace-unknown><b>位置保留 '+unknown.length+'頭</b><div>'+unknown.map(unknownTile).join('')+'</div></div>':'')+
 '<div class=pace-hyp><b>展開仮説</b><p>'+(hypothesis[a.code]||hypothesis.HOLD)+'</p></div>'+paceCourse(r)+
 '<p class=pace-note>直近3実走の同芝ダ通過順位を頭数で正規化し3:2:1で合成。参考表示のみで総合力・印・買い目には加減点しません。</p></div>';
}
function setPaceStage(i,j){const r=races[i],el=document.getElementById('pace'+i);if(!r||!el||j<0||j>2)return;paceStage.set(r.id,j);el.innerHTML=pacePanel(r,i);el.querySelector('[aria-pressed="true"]')?.focus({preventScroll:true})}
function paceBlock(r,i){return '<details class=pace-fold><summary>展開予想・隊列図 <span class=pace-summary>'+(paceFor(r).code==='HOLD'?'保留':PACE_TRIAL.labels[paceFor(r).code])+'（参考）</span></summary><div id="pace'+i+'">'+pacePanel(r,i)+'</div></details>'}
function betFold(x){return '<details class=pace-fold><summary>買い目候補（参考）</summary><div class=pace-panel>'+x+'</div></details>'}
