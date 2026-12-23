// 12/19・20 承認配点の画面表示。確定人気のため事後専用。
function kfCondition(r,h){
 const label=itData(r,h)?.[2]||'';
 if(h.status)return null;
 if(label.includes('競合'))return 0;
 if(label.includes('減点候補'))return -0.5;
 if(label.includes('参考強'))return 0.5;
 if(label.includes('参考中'))return 0.25;
 if(label.includes('強加点候補'))return 1;
 if(label.includes('中加点候補'))return 0.5;
 if(label==='中立（両方式中立）')return 0;
 return null;
}
function kfMarket(r,h){
 if(h.status||isDebut(r)||typeof FINAL_POP_TRIAL==='undefined')return null;
 const n=r.horses.filter(t=>!t.status).length,p=FINAL_POP_TRIAL[r.date+'|'+r.venue+'|'+r.no]?.pop?.[h.no];
 return n>1&&Number.isInteger(p)&&p>=1&&p<=n?0.5*(n-p)/(n-1):null;
}
// 旧回顧は新回顧に変換しない。新方式で確定済みの値だけを使う。
function kfReview(r,h){
 const v=h.basic?.newReviewPoints;
 return !h.status&&h.basic?.newReviewConfirmed===true&&Number.isFinite(v)&&v>=-1.125&&v<=1.875?v:null;
}
function kfTotal(r,h){
 const a=itAbility(r,h);
 return h.status||!Number.isFinite(a)?null:a+(kfCondition(r,h)??0)*0.25+(kfReview(r,h)??0)+(kfMarket(r,h)??0);
}
function kfSigned(n){return Number.isFinite(n)?(n>0?'+':'')+Number(n.toFixed(3)):'―'}
function kfPoint(r,h){const c=kfCondition(r,h);return c==null?null:c*0.25}
const kfOldRow=integratedRow;
integratedRow=function(h,action,r){
 const a=itAbility(r,h),c=kfPoint(r,h),v=itTotal(r,h),m=itMarket(r,h),rv=kfReview(r,h),mark=itMark(r,h);
 const count=reviewLinkInfo(r,h).eligible.length;
 return '<button class="horse'+(h.status?' scratched':'')+'" onclick="'+action+'">'+box(h)+
 '<strong><span class=hname>'+esc(h.name)+'</span><span class=wj><span class=rider>'+esc(riderShort(h))+'</span><b>'+fmtW(h.weight)+'</b></span></strong>'+
 '<em title="総合力">'+(v==null?'―':v.toFixed(1))+'</em><i class="'+markClass(mark)+'">'+esc(h.status||mark)+'</i>'+
 '<small class=rev>'+count+'走</small><span class=bar>'+join(h.dist||[],(x,j)=>'<span style="width:'+x+'%;background:'+colors[j]+'"></span>')+'</span>'+
 '<span class=ab>'+(Number.isFinite(a)?a.toFixed(1):'―')+'</span><span>'+kfSigned(c)+'</span><span>'+kfSigned(rv)+'</span><span>'+kfSigned(m)+'</span></button>';
};
integratedSummary=function(r){
 if(!itHas(r))return '';
 return '<p class=sub>総合力＝能力＋条件＋回顧＋市場。12/19・20は確定人気を使用した事後表示です。未確定項目は合算していません。</p>'+
 integratedCourse(r)+integratedResults(r);
};
scoreDetailTable=function(r,h){
 if(!itHas(r))return itPriorTable(h,r);
 const vals=[itAbility(r,h),kfPoint(r,h),kfReview(r,h),itMarket(r,h),itTotal(r,h)];
 const keys=['ability','condition','review','market','total','mark'],labels=['能力','条件','回顧','市場','総合力','印'];
 return '<table class="dt-eval sd-table"><tr>'+labels.map((l,i)=>'<th>'+sdButton(keys[i],esc(l),l)+'</th>').join('')+'</tr><tr>'+
 [...vals.map((v,i)=>i===0||i===4?(Number.isFinite(v)?v.toFixed(1):'―'):kfSigned(v)),itMark(r,h)].map((v,i)=>'<td>'+sdButton(keys[i],esc(v),labels[i])+'</td>').join('')+
 '</tr></table>'+sdOddsStrip(r,h)+'<div class=sd-panel id=score-detail-panel hidden></div>';
};
const kfOldTotalPanel=sdTotal,kfOldCondPanel=sdCondition,kfOldReviewPanel=sdReview,kfOldMarketPanel=sdMarket;
sdTotal=function(r,h){
 if(!itHas(r))return kfOldTotalPanel(r,h);
 return sdRow('能力',esc(kfSigned(itAbility(r,h))))+sdRow('条件',esc(kfSigned(kfPoint(r,h))))+
 sdRow('回顧',esc(kfSigned(kfReview(r,h))))+sdRow('市場',esc(kfSigned(itMarket(r,h))))+
 sdFormula('総合力 '+(itTotal(r,h)==null?'―':itTotal(r,h).toFixed(1)))+
 sdNote('未確定項目は合算しません。確定人気による事後表示です。');
};
sdCondition=function(r,h){
 if(!itHas(r))return kfOldCondPanel(r,h);
 const x=itData(r,h);
 return sdRow('条件',esc(kfSigned(kfPoint(r,h))),x?.[2]||'―')+
 sdRow('採用項目',esc(x?.[1]||'―'))+sdRow('根拠',esc(x?.[4]||'―'))+
 sdNote('条件原点 × 0.25。競合は0、未確認は合算しません。');
};
sdReview=function(h){
 const r=pre.find(x=>x.horses.includes(h));
 return r&&itHas(r)?sdRow('回顧',esc(kfSigned(kfReview(r,h))))+sdNote('新方式の確定点を使用します。未確定は合算しません。'):kfOldReviewPanel(h);
};
sdMarket=function(r,h){
 return itHas(r)?sdRow('市場',esc(kfSigned(itMarket(r,h))),'確定単勝人気')+
 sdNote('0.5 ×（頭数 − 人気順位）÷（頭数 − 1）。事後表示です。'):kfOldMarketPanel(r,h);
};
// 事後試算の重複パネルを出馬表へ置き換える。
const kfSort=sortRows;
sortRows=function(i,k,d){kfSort(i,k,d);document.getElementById('post-trial-'+i)?.remove()};
heads[4]='総合力';
draw();
const kfResults=integratedResults;
integratedResults=function(r){
 return kfResults(r).replace(/部分参考/g,'総合力').replace(/新馬参考/g,'新馬評価');
};
const kfMarkPanel=sdMark;
sdMark=function(r,h){return itHas(r)?sdRow('印',esc(itMark(r,h)),'総合力順位'):kfMarkPanel(r,h)};
const kfScreenDraw=draw;
draw=function(){
 kfScreenDraw();
 document.querySelectorAll('.ref-label').forEach(e=>{
  if(e.textContent==='JRA確定結果・統合参考表示')e.textContent='JRA確定結果';
 });
 const mode=document.getElementById('mode');if(mode)mode.textContent='12月19・20日';
 document.querySelectorAll('.entry-notice').forEach(e=>{
  const s=e.querySelector('summary');if(s)s.textContent='評価について';
  const p=e.querySelector('p');if(p)p.textContent='総合力は能力・条件・回顧・市場の合計です。12/19・20の市場には確定人気を使用しています。未確定項目は加算しません。新馬は専用評価です。';
 });
};
draw();
