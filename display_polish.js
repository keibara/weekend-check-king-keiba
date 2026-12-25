// Display only. No score, ranking or source objects are modified.
(function(){
 const tone=(el,n)=>{if(n>=1&&n<=3)el.classList.add('rank-tone-'+n)};
 const decimal=(s,fixed=false)=>{
  const m=String(s).trim().match(/^([+−-]?)(\d+(?:\.\d+)?)$/);
  if(!m)return null;
  const n=Math.round((Number(m[2])+Number.EPSILON)*10)/10;
  return (n===0?'':m[1]==='−'?'-':m[1])+(fixed?n.toFixed(1):String(n));
 };
 function numeric(el,fixed=false){
  const t=el.textContent.trim(),legacy=t.match(/^旧\s*[（(]?([+−-]?\d+(?:\.\d+)?)[）)]?$/);
  const v=legacy?'旧（'+decimal(legacy[1])+ '）':decimal(t,fixed);
  if(v!==null&&v!==t&&el.childElementCount===0)el.textContent=v;
 }
 function featureList(h){
  const source=h?.featureBadges??h?.badges??h?.basic?.featureBadges;
  const existing=Array.isArray(source)?source:[];
  const provisional=Array.isArray(h?.provisionalBadges)?h.provisionalBadges:[];
  const seen=new Set(existing.map(x=>typeof x==='string'?x:x?.label??x?.name));
  const provChips=provisional.filter(b=>b&&!seen.has(b.badge)).slice(0,Math.max(0,3-existing.length)).map(b=>{
   const e=document.createElement('span');e.className='feature-chip feature-provisional';
   e.textContent=Array.from(b.badge||b.label||'').slice(0,4).join('');
   e.title='暫定バッジ（薄色・無配点・方向未確認） '+(b.label||b.badge)+' 支持'+b.hit_count+'/'+b.sample_count+'走';
   e.setAttribute('aria-label',e.title);return e;
  });
  return [...existing.slice(0,3).flatMap(x=>{
   const label=typeof x==='string'?x:x?.label??x?.name;
   if(typeof label!=='string'||!label.trim())return [];
   const kind=typeof x==='object'?(x.type??x.kind??label):label;
   const up=String(kind).includes('好転')||label.includes('好転'),down=String(kind).includes('悪転')||label.includes('悪転');
   const e=document.createElement('span');e.className='feature-chip'+(up?' feature-up':down?' feature-down':'');
   e.textContent=up?'▲':down?'▼':Array.from(label).slice(0,4).join('');
   e.title=h?.op?'特徴候補（無配点） '+label:label;e.setAttribute('aria-label',e.title);return [e];
  }),...provChips].slice(0,3);
 }
 function refresh(){
  document.querySelectorAll('.horse:not([data-polished])').forEach(el=>{
   el.dataset.polished='1';
   const box=el.querySelector(':scope > .box');
   let rev=el.querySelector(':scope > .rev');
   if(!rev&&box){rev=document.createElement('small');rev.className='rev';rev.style.cssText=box.style.cssText;rev.textContent='―';el.append(rev)}
   const cells=Array.from(el.children).filter(x=>x.matches('span')&&!x.matches('.box,.bar,.debut-parts'));
   cells.slice(0,4).forEach((x,i)=>{x.classList.add('score-cell','score-'+['ability','condition','review','market'][i]);if(!el.dataset.currentWeek)numeric(x,i===0)});
   const total=el.querySelector(':scope > em');if(total&&!el.dataset.currentWeek)numeric(total,true);
   if(!box)return;
   const tail=document.createElement('span');tail.className='frame-tail';tail.style.cssText=(rev||box).style.cssText;tail.setAttribute('aria-label','特徴行');
   const line=document.createElement('span');line.className='feature-line';
   const action=el.getAttribute('onclick')||'',m=action.match(/horse\((\d+),(\d+)\)/);
   const h=m&&typeof races!=='undefined'?races[+m[1]]?.horses.find(t=>t.slot===+m[2]):null;
   featureList(h).forEach(x=>line.append(x));
   el.append(tail,line);
  });
  document.querySelectorAll('.result-score-table:not([data-polished])').forEach(table=>{
   table.dataset.polished='1';
   const list=table.closest('[id^="list"]'),i=list?.id.match(/^list(\d+)$/)?.[1],r=i!=null&&typeof races!=='undefined'?races[+i]:null;
   table.querySelectorAll('tbody tr').forEach(row=>{
    const c=row.cells;if(c.length<5)return;
    tone(c[0],Number(c[0].textContent));numeric(c[3],true);
    const h=r?.horses.find(x=>Number(x.no)===Number(c[1].textContent));
    if(h&&h.frame!=null){c[1].classList.add('result-frame');c[1].style.cssText=frameStyle(h)}
   });
  });
  document.querySelectorAll('.dt-fin,.dt-rank').forEach(el=>{
   const n=el.textContent.match(/\d+/);if(n)tone(el,+n[0]);
  });
  document.querySelectorAll('.sd-table td button, .sd-row > span').forEach(el=>{
   if(window.kingCurrentWeekActive)return;
   for(const n of el.childNodes){
    if(n.nodeType!==3)continue;
    const t=n.textContent.trim(),m=t.match(/^旧\s*[（(]?([+−-]?\d+(?:\.\d+)?)[）)]?$/);
    const v=m?'旧（'+decimal(m[1])+'）':decimal(t);
    if(v!==null&&v!==t)n.textContent=v;
   }
  });
  document.querySelectorAll('.market-trial-table tbody td:first-child').forEach(el=>{
   if(el.querySelector('.rank-tone-1,.rank-tone-2,.rank-tone-3'))return;
   const n=el.firstChild,m=n?.nodeType===3?n.textContent.match(/^\s*([123])\b/):null;
   if(m){const e=document.createElement('span');e.textContent=m[1];tone(e,+m[1]);n.textContent=n.textContent.replace(m[1],'');el.prepend(e)}
  });
  document.querySelectorAll('.sd-table td .pos,.sd-table td .neg,.sd-table td .zero,.sd-row > span > b.pos,.sd-row > span > b.neg,.sd-row > span > b.zero').forEach(el=>numeric(el));
 }
 let pending=false;
 const schedule=()=>{if(!pending){pending=true;setTimeout(()=>{pending=false;refresh()},0)}};
 new MutationObserver(schedule).observe(document.body,{childList:true,subtree:true});
 refresh();
})();
