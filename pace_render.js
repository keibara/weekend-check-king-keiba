const paceCache=new WeakMap(),paceStage=new Map();
function paceFor(r){if(!paceCache.has(r))paceCache.set(r,PACE_TRIAL.analyze(r,isDebut(r)));return paceCache.get(r)}
function paceRange(a,scale=1,unit=''){if(!a)return '―';const f=v=>(v*scale).toFixed(1)+unit;return Math.abs(a[1]-a[0])<1e-8?f(a[0]):f(a[0])+'–'+f(a[1])}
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
function pacePanel(r,i){
 const a=paceFor(r),stage=paceStage.get(r.id)||0,by=new Map(r.horses.map(h=>[h.horseId,h])),valid=a.horses.filter(h=>!by.get(h.id)?.status),N=valid.length;
 const known=valid.filter(h=>h.pos[stage].mean!=null),unknown=valid.filter(h=>h.pos[stage].mean==null);
 const tile=q=>{const h=by.get(q.id),p=q.pos[stage];return '<button type=button class=pace-horse onclick="horse('+i+','+h.slot+')" aria-label="'+esc(h.name)+' 詳細"><span class=pace-token><span class=pace-horse-icon aria-hidden=true>🐎</span><span class=pace-number style="'+frameStyle(h)+'">'+esc(h.no??'―')+'</span></span><span class=pace-hname>'+esc(h.name)+'</span><small>'+p.samples+'走</small></button>'};
 const bins=PACE_TRIAL.names.map((n,j)=>known.filter(h=>PACE_TRIAL.band(h.pos[stage].mean)===j).sort((a,b)=>a.pos[stage].mean-b.pos[stage].mean||a.slot-b.slot));
 const hypothesis={H:'差し・追込に展開が向く可能性。逃げ・先行は消耗に注意。',MH:'中団・差しに展開が向く可能性。前方は競り合いに注意。',M:'脚質による一律の有利不利は設定しない。',SM:'逃げ・先行に展開が向く可能性。後方は届かないリスク。',S:'逃げ・先行に展開が向く可能性。差し・追込は届かないリスク。',HOLD:'展開有利・不利は保留。'};
 return '<div class=pace-panel><div class=pace-header><b>展開予想</b><span class="pace-badge pace-'+a.code+'">'+esc(PACE_TRIAL.labels[a.code])+' <small>参考</small></span></div>'+
 '<div class=pace-metrics><span>逃げ換算 <b>'+paceRange(a.e,1,'頭')+'</b></span><span>前方割合 <b>'+paceRange(a.f,100,'%')+'</b></span></div>'+
 (a.reason?'<p class=pace-note>'+esc(a.reason)+(a.possible.length?'（'+a.possible.map(k=>PACE_TRIAL.labels[k]).join('／')+'）':'')+'</p>':'')+
 '<div class=pace-tabs role=group aria-label="通過区間">'+join(['序盤','3コーナー','4コーナー'],(n,j)=>'<button type=button aria-pressed="'+(stage===j)+'" onclick="setPaceStage('+i+','+j+')">'+n+'</button>')+'</div>'+
 '<div class="pace-track '+(String(r.track).startsWith('芝')?'pace-turf':'pace-dirt')+'"><div class=pace-direction>← 進行方向　・　前方から後方へ</div><div class=pace-grid>'+join(bins,(b,j)=>'<div class=pace-lane><b style="color:'+colors[j]+'">'+PACE_TRIAL.names[j]+'</b>'+join(b,tile)+'</div>')+'</div></div>'+
 '<div class=pace-caption>位置参考 '+known.length+'/'+N+'頭 ・ '+(stage===0?'最初の通過順位（発馬直後ではない）':'4区間の通過記録のみ使用')+'。馬間距離・実際の隊列ではありません。</div>'+
 (unknown.length?'<div class=pace-unknown><b>位置保留 '+unknown.length+'頭</b><div>'+join(unknown,tile)+'</div></div>':'')+
 '<div class=pace-hyp><b>展開仮説</b><p>'+hypothesis[a.code]+'</p></div>'+paceCourse(r)+
 '<p class=pace-note>過去走を頭数で正規化。枠順・距離変更・馬場の補正、推定時計と3Fは未検証のため未使用。総合力・印・買い目には加減点しません。</p></div>';
}
function setPaceStage(i,j){const r=races[i],el=document.getElementById('pace'+i);if(!r||!el||j<0||j>2)return;paceStage.set(r.id,j);el.innerHTML=pacePanel(r,i);el.querySelector('[aria-pressed="true"]')?.focus({preventScroll:true})}
function paceBlock(r,i){return '<details class=pace-fold><summary>展開予想・隊列図 <span class=pace-summary>'+PACE_TRIAL.labels[paceFor(r).code]+'（参考）</span></summary><div id="pace'+i+'">'+pacePanel(r,i)+'</div></details>'}
