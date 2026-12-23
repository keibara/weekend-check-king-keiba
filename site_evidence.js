// Evidence display only. Saved scores, rankings and official masters are unchanged.
function reviewLinkInfo(r,h){
 const eligible=[],outside=[],wrong=[];
 for(const t of h.runs||[]){
  const v=reviews[t.runId];if(!v)continue;
  if(!String(t.runId||'').startsWith(h.horseId+'-')){wrong.push(t);continue}
  const date=String(t.date||'').match(/^\d{4}-\d{2}-\d{2}/)?.[0];
  const created=String(v.created||'').match(/^\d{4}-\d{2}-\d{2}/)?.[0];
  if(Number.isInteger(t.actualOrder)&&t.actualOrder>=1&&t.actualOrder<=3&&date&&date<r.date&&created&&created<r.date)eligible.push({t,v});
  else outside.push(t);
 }
 eligible.sort((a,b)=>a.t.actualOrder-b.t.actualOrder);
 return {eligible,outside,wrong};
}
function conditionSnapshot(r,h){
 const d=typeof SCORE_DETAIL==='undefined'?null:SCORE_DETAIL;
 const x=d?.conditions?.[r.id+'|'+h.horseId];
 return {detail:d,items:new Map((x?.[1]||[]).map(q=>[d.fields[q[0]],q])),saved:x?.[0]};
}
const evidenceFields=['芝ダート','距離','コース','展開','馬場','騎手','調教','斤量','出走間隔','枠順','血統','クラス'];
const evidenceState=['未確認','旧候補','対象外候補','対象外・確認済み','能力側で扱う'];
function evidenceSummary(r){
 if(isDebut(r))return '';
 const hs=r.horses.filter(h=>!h.status),infos=hs.map(h=>reviewLinkInfo(r,h));
 const linked=infos.filter(x=>x.eligible.length).length;
 const counts=evidenceFields.map(f=>{
  const a=hs.map(h=>conditionSnapshot(r,h).items.get(f)?.[1]??0);
  return [f,a.filter(x=>x===1).length,a.filter(x=>x===0).length,a.filter(x=>x>=2).length]
 });
 return '<details class="evidence-summary"><summary>条件12項目・回顧の接続状況</summary>'+
 '<p>対象日前の回顧を馬ID・過去レースID・作成日で照合。旧等級は新8段階へ換算していません。</p>'+
 '<p><b>回顧根拠あり '+linked+' / '+hs.length+'頭</b>　時点・実走順の確認待ち '+infos.filter(x=>x.outside.length).length+'頭</p>'+
 '<p>条件は保存済み旧候補の状態です。正式C1の判定は未接続です。</p>'+
 '<div class="evidence-grid evidence-label"><span>項目</span><span>旧候補</span><span>未確認</span><span>対象外等</span></div>'+
 counts.map(([f,a,b,c])=>'<div class="evidence-grid"><b>'+esc(f)+'</b><span>'+a+'</span><span>'+b+'</span><span>'+c+'</span></div>').join('')+'</details>';
}
sdCondition=function(r,h){
 const {detail,items,saved}=conditionSnapshot(r,h);
 const facts=CR_COUNTS[r.id+'|'+h.horseId];
 const observed=facts?{'芝ダート':facts[1]+'走・3着内'+facts[2]+'走','距離':facts[3]+'走・3着内'+facts[4]+'走','コース':facts[5]+'走・3着内'+facts[6]+'走（同場・芝ダ・距離）'}:{};
 const rows=evidenceFields.map(f=>{
  const q=items.get(f),state=q?evidenceState[q[1]]:'未確認';
  const why=q?detail.reasons[q[3]]:'保存内訳なし';
  const point=q&&q[1]===1&&Number.isFinite(q[2])?'／旧候補 '+sdSigned(q[2]):'';
  return sdRow(f,esc(state||'未確認'),(why||'根拠未確認')+point+(observed[f]?'／事後集計 '+observed[f]:''));
 }).join('');
 return '<div class="sd-sub">条件12項目｜保存済み旧候補の根拠</div>'+rows+
 sdNote('保存済み条件値 '+sdRaw(saved)+'。旧候補と事後集計を表示。正式C1の新判定は未接続。未確認は中立0点にしません。');
};
sdReview=function(h){
 const r=pre.find(x=>x.horses.includes(h));if(!r)return sdNote('馬ID照合待ち');
 const x=reviewLinkInfo(r,h),used=h.basic?.reviewUsed;
 let s=sdRow('対象日前の回顧',esc(x.eligible.length)+'走','馬ID・過去レースID・実走順・作成日を照合');
 s+=sdRow('保存済み旧投入値',sdNum(Number.isFinite(used)?used:null),'新8段階への換算・正式加算は未確認');
 for(const {t,v} of x.eligible){
  s+=sdRow(t.actualOrder+'走前 '+String(t.date).slice(0,10),esc(v.grade||'―'),'旧等級／'+String(v.created||'').slice(0,10));
  if(v.note)s+='<p class="sd-note">'+esc(v.note)+'</p>';
 }
 if(x.outside.length)s+=sdNote('時点・実走順の確認待ち '+x.outside.length+'走。内容は評価に使用しません。');
 if(x.wrong.length)s+=sdNote('馬ID不一致 '+x.wrong.length+'走を除外しました。');
 return s+sdNote('回顧の保存記録と正式な新8段階評価は別管理です。');
};
const savedAbilityDetail=sdAbility;
sdAbility=function(h){
 const r=pre.find(x=>x.horses.includes(h)),v=r&&typeof ABILITY_PREVIEW_DATA!=='undefined'?ABILITY_PREVIEW_DATA[r.id]?.[h.horseId]:null;
 return (v?sdRow('能力参考試算',esc(sdRaw(v.score)),Number.isFinite(v.score)?v.n+'走／基準 '+v.base+'／加重平均 '+sdRaw(v.mean)+'／転向 '+(v.transfer||0):v.hold||'保留')+
 sdNote('仮計算。正式能力・総合順位への反映なし。'):'')+savedAbilityDetail(h);
};
