// Shared CURRENT adapter. No old score lookup, no post-event inputs to forecast.
const historicalPre=pre;
const CW=CURRENT_WEEK;window.kingCurrentWeekActive=true;
const cwSigned=x=>Number.isFinite(x)?'<span class='+ (x>0?'pos':x<0?'neg':'zero')+'>'+(x>0?'+':'')+Number(x.toFixed(2))+'</span>':'<span class=miss>―</span>';
const cwHold0='<span class="zero hold0" title="保留のため保（0）表示・計算は0（確認済み0と区別、理由は内訳）">保（0）</span>';
const cwScoreCell=(h,i)=>h.op&&((i===1&&h.op.conditionHoldZero)||(i===2&&h.op.reviewHoldZero))?cwHold0:cwSigned(h.scores[i]);
// 地方参考能力（2026-12-26 中山8R限定・今週限り）：正式能力NULL・HOLD維持、別フィールド保存。
// 参考総合＝参考能力＋条件（C1原点×0.75）＋回顧＋市場。参考順位にのみ接続し、
// 印・信頼度・波乱度・買い目の自動推奨には使わない（実走充足率維持、自動推奨HOLD）。
const cwRefAbility=h=>h.op?.referenceAbility?.value??null;
const cwRefTotal=h=>Number.isFinite(h.op?.referenceTotal)?h.op.referenceTotal:h.scores[4];
function cwUpdateReference(r){
 const hs=r.horses.filter(h=>Number.isFinite(cwRefAbility(h)));
 if(!hs.length)return;
 hs.forEach(h=>{h.op.referenceTotal=Math.round((cwRefAbility(h)+(h.scores[1]||0)+(h.scores[2]||0)+(h.scores[3]||0))*10000)/10000});
 const ranked=[...r.horses].filter(h=>!h.status&&Number.isFinite(cwRefTotal(h)))
  .sort((a,b)=>cwRefTotal(b)-cwRefTotal(a)||a.slot-b.slot);
 ranked.forEach((h,i)=>{h.op.referenceRank=i+1;h.op.referenceKind=Number.isFinite(cwRefAbility(h))?'地方参考':'実走算出'});
}
pre=CW.races;
days.splice(0,days.length,...CW.days);venues.splice(0,venues.length,...CW.venues);
meetings.splice(0,meetings.length,...days.flatMap(date=>venues.map(venue=>({date,venue,天候:null,芝:null,ダート:null,クッション値:null,芝含水率:null,ダート含水率:null,時計傾向:null,脚質傾向:null,内外の有利不利:null,出走取消:'取得時点変更なし（以後未確認）',騎手変更:'取得時点変更なし（以後未確認）',更新時刻:CW.version}))));
for(const q of CW.meetingUpdates||[]){const m=meetings.find(m=>m.date===q.date&&m.venue===q.venue);if(m)Object.assign(m,q.values,{更新時刻:q.observedAt});}
win5Sets.splice(0,win5Sets.length,...days.map(date=>CW.win5.find(x=>x.date===date)||({date,ids:[null,null,null,null,null],notice:'WIN5対象5競走の公式登録待ち。未確認の組合せを生成しません。',source:'https://www.jra.go.jp/keiba/'})));
win5Selected.clear();w5Restore();
// 初期表示は当日の開催日（更新時に日曜なら日曜分）。開催日前は初日、終了後は最終日。
day=(()=>{const t=new Date().toLocaleDateString('sv-SE',{timeZone:'Asia/Tokyo'});const i=days.indexOf(t);return i>=0?i:(t>days[days.length-1]?days.length-1:0)})();v=0;race=0;heads[4]='部分総合';
// Use exact current week source records only.
const cwReviewLink=reviewLinkInfo;
reviewLinkInfo=function(r,h){
 if(!r.currentWeek)return cwReviewLink(r,h);
 const t=h.runs.find(x=>x.runId===h.op.reviewRun);
 return {eligible:Number.isFinite(h.op.previousReview)&&t?[{t,v:{created:null,grade:null}}]:[],outside:[],wrong:[]};
};
// paceFor は pace_render.js が r.paceData を正として参照する（欠測時HOLD・旧計算へ戻さない）
const cwCourse=paceCourse;
paceCourse=function(r){
 if(!r.currentWeek)return cwCourse(r);
 return '<div class=pace-course><b>'+esc(r.courseData.state||'コース未接続')+'</b>'+r.courseData.shape.map(x=>'<p>'+esc(x['回り区分'])+'｜直線 '+esc(x['公式直線距離_A(m)']||'―')+'m（A値）｜高低差 '+esc(x['公式高低差(m)']||'―')+'m<br>'+esc(x['坂・起伏公式']||'')+'<br>'+esc(x['使用コース(開催日接続)']||'')+'</p>').join('')+'</div>';
};
const cwPaceBlock=paceBlock;
paceBlock=function(r,i){return r.currentWeek&&r.raceType==='obstacle'?'<p class=sub>障害：展開評価対象外</p>':cwPaceBlock(r,i)};
const cwEvidence=evidenceSummary;
evidenceSummary=function(r){if(!r.currentWeek)return cwEvidence(r);return '<p class=sub>'+(r.approvedOutput?'承認済み運用評価。正式認定値とは別。':'運用点は取得済み項目の部分合計。回顧は監査済み部分点＋保留は保（0）で0計算、条件保留も保（0）、市場は保留（順位・印は市場前運用総合）。')+' 特徴バッジは無配点・方向未認定。調教のみ参考点を条件内に含みます。'+(r.referenceAbilityNote?' '+esc(r.referenceAbilityNote):'')+'</p>'};
const cwSDTable=scoreDetailTable;
scoreDetailTable=function(r,h){
 if(!r.currentWeek)return cwSDTable(r,h);
 const debut=isDebut(r),keys=debut?['d0','d1','d2','d3','market','total','mark']:['ability','condition','review','market','total','mark'];
 const labels=debut?[...debutHeads,'市場','総合力','印']:[...heads,'印'];
 const d=debutView(r,h);const vals=debut?[...d.parts,d.market??null,d.grandTotal??d.total,cwDisplayMark(h)]:[...h.scores,cwDisplayMark(h)];
 if(!debut&&Number.isFinite(cwRefAbility(h))){vals[0]=cwRefAbility(h);vals[4]=h.op.referenceTotal}
 const cell=(x,i)=>!debut&&((i===1&&h.op.conditionHoldZero)||(i===2&&h.op.reviewHoldZero))?'保（0）':debut&&i===4&&x==null?'保留':debut&&i===6?x:!debut&&i===5?x:i===0||(!debut&&i===4)||(debut&&i===5)?sdRaw(x):sdSigned(x);
 const blood=debut&&d.items?(()=>{const g=k=>{const it=d.items[k];return it?(it[0]==='保留'?'保留':it[0]):'―'};return '<div class=sd-odds-strip>血統特徴：父産駒 芝ダ '+g('血統_父産駒の芝ダ')+'／距離 '+g('血統_父産駒の距離')+'／新馬 '+g('血統_父産駒の新馬')+'、母・兄姉 '+g('血統_母・兄姉')+'、母父条件 '+g('血統_母父条件')+'（血統30点内訳、詳細は血統タップ）</div>'})():'';
 return '<table class="dt-eval sd-table"><tr>'+labels.map((l,i)=>'<th>'+sdButton(keys[i],esc(l),l)+'</th>').join('')+'</tr><tr>'+vals.map((x,i)=>'<td>'+sdButton(keys[i],esc(cell(x,i)),labels[i])+'</td>').join('')+'</tr></table>'+blood+(h.op.marketEvidence?'<div class=sd-odds-strip>単勝 '+esc(h.op.marketEvidence.odds)+'倍／'+esc(h.op.marketEvidence.popularity)+'人気｜'+esc(h.op.marketEvidence.observedAt)+'</div>':'')+'<div class=sd-panel id=score-detail-panel hidden></div>';
};
const cwA=sdAbility,cwC=sdCondition,cwR=sdReview,cwM=sdMarket,cwT=sdTotal,cwMark=sdMark,cwN=sdNewGroup;
sdAbility=function(h){if(!h.op)return cwA(h);const ra=h.op.referenceAbility;
 const refRows=ra?sdRow('正式能力','HOLD（NULL）',h.op.abilityReason||'未算出')
  +sdRow('地方参考能力',esc(sdRaw(ra.value)),'地方参考（'+esc(ra.localVenue||'')+'前走場別中央値）。'+esc(ra.basis||'')+' 根拠: '+esc(ra.source||'')+'（SHA256 '+(ra.sourceSha256||'未記録')+'）。参考総合・参考順位にのみ接続。'):'';
 return (ra?refRows:sdRow('能力点',esc(sdRaw(h.scores[0])),h.op.abilityReason||'未算出'))
  +sdRow('採用走',esc(h.op.abilityRuns??'―'))+h.runs.map(t=>sdRow(t.actualOrder+'走前',esc(sdRaw(t.index)),t.indexState)).join('')};
sdCondition=function(r,h){if(!r.currentWeek)return cwC(r,h);const hz=h.op.conditionHoldZero;return sdRow('C1部分原点',esc(hz?'保（0）':sdSigned(h.op.conditionRaw)),hz?'条件保留のため保（0）表示・計算は0（確認済み0と区別）':'')+sdRow('運用条件',esc(hz?'保（0）':sdSigned(h.scores[1])),'原点×0.75（今週限り、旧×0.25撤廃）'+(hz?'／保（0）は0で計算':''))+h.op.conditionItems.map(x=>{const ih=x.raw==null&&String(x.state).startsWith('HOLD');return sdRow(x.item+(x.item==='調教'?'（参考）':''),esc(ih?'保（0）':sdSigned(x.raw==null?null:Number(x.raw))),x.state+'｜'+(x.evidence||'')+(ih?'｜保留のため保（0）・計算0':''))}).join('')+sdNote('調教参考点は条件内に一度のみ加算。条件保留は保（0）表示・計算0（対象外・無配点・参考のみ非選択は保（0）にしない）。展開は無配点、コースは既存配点。')};
sdReview=function(h){if(!h.op)return cwR(h);const hz=h.op.reviewHoldZero,un=h.scores[2]==null&&!hz;return sdRow(hz?'回顧保（0）':un?'回顧（未回顧）':h.op.reviewPartial?'回顧部分点':'回顧合成',esc(hz?'保（0）':sdSigned(h.scores[2])),h.op.reviewSynthesisState||'合成根拠未登録')+sdRow(hz?'前走回顧（保留）':'前走回顧（監査済み）',esc(hz?'保（0）':sdSigned(h.op.previousReview)),h.op.reviewState||'未登録')+sdNote('合成は前走のみ100%、前走＋2走前66.67:33.33、3走60:30:10（追加倍率なし、旧×0.375撤廃）。未確認走はHOLD、繰り上げ・0点補完なし。回顧保留は保（0）表示・計算0（確認済み0と区別）。未回顧は保留と区別し点なし。')};
sdMarket=function(r,h){if(r.currentWeek&&isDebut(r)){const nc=h.op.newcomer||{};return sdRow('市場点（新馬・最大+1.5）',esc(nc.market==null?'保留':sdSigned(nc.market)),h.op.marketEvidence?'単勝 '+h.op.marketEvidence.odds+'倍／'+h.op.marketEvidence.popularity+'人気｜原票取得 '+h.op.marketEvidence.observedAt+'｜出典 '+(h.op.marketEvidence.source||'―')+'｜原票SHA '+(h.op.marketEvidence.sha256||'未記録'):'朝の市場登録待ち（同時点全頭オッズで算出、欠測補完なし）')+sdRow('新馬総合（専用評価＋市場）',esc(sdRaw(nc.grandTotal??nc.total)),'専用評価100点（調教45・血統30・厩舎15・騎手10）と市場点0〜+1.5を別々に表示・保存。総合最大101.5。人気・オッズの重複評価なし。')}return r.currentWeek?sdRow('市場',esc(sdSigned(h.scores[3])),h.op.marketEvidence?'原票取得 '+h.op.marketEvidence.observedAt:'発走前市場登録待ち'):cwM(r,h)};
sdTotal=function(r,h){if(!r.currentWeek)return cwT(r,h);
 if(Number.isFinite(cwRefAbility(h)))return sdRow('参考総合（地方参考）',esc(sdRaw(h.op.referenceTotal)),
   '地方参考能力 '+sdRaw(cwRefAbility(h))+'＋条件（C1原点×0.75）'+sdSigned(h.scores[1])+'＋回顧 '+sdSigned(h.scores[2])+'＋市場 '+(h.scores[3]==null?'保留（登録後に反映）':sdSigned(h.scores[3])))
  +sdRow('参考順位',esc((h.op.referenceRank??'―')+'位／'+r.horses.length+'頭中'),'実走算出12頭は運用総合、地方参考4頭は参考総合で並べた参考順位。印・信頼度・波乱度・買い目の自動推奨には使わない（実走充足率12/16=75%維持、自動推奨HOLD）。')
  +sdNote('正式能力・正式総合はNULL・HOLD維持。今週限りの参考運用で、他クラス・障害・海外へ一律適用しません。');
 return sdRow('運用総合（市場前）',esc(sdRaw(h.scores[4])),'能力I1a＋条件C1原点×0.75（今週限り）＋回顧（前走のみ100%）＋市場（最大+1）の単純加算')
  +(h.op.referenceRank?sdRow('参考順位',esc(h.op.referenceRank+'位／'+r.horses.length+'頭中'),'実走算出（運用総合）。地方参考4頭を含む参考順位で、印・自動推奨の根拠にはしない。'):'')
  +sdNote('正式総合・順位・印未認定。保（0）は確認済み0と表示区別し、保留理由は内訳に明記。未回顧・市場は点なし。')};
sdMark=function(r,h){if(!r.currentWeek)return cwMark(r,h);
 const mp=r.markPattern;
 return sdNote('運用印 '+cwDisplayMark(h)+'（正式認定とは別）'
  +(mp?'｜印パターン '+mp.pattern+'（信頼度★'+mp.stars+'・波乱度🔥'+mp.flames+'、印'+mp.markCount+'頭／出走'+mp.activeField+'頭・有効評価'+mp.effective+'頭）':'')
  +(h.attentionMark?'｜注は貴史の注目馬（本人指定、通常印と独立、評価点・順位・買い目に影響なし）':'')
  +'。取消・除外、能力HOLD、地方参考のみは自動予想印の対象外。');};
sdNewGroup=function(r,h,j){if(!r.currentWeek)return cwN(r,h,j);const nc=h.op.newcomer;if(!nc)return sdNote(h.op.newcomerState||'新馬専用評価の登録待ち。通常戦の点数を使用しません。');const axes=[['調教','時計・ラップ','動き・反応','中間調教・負荷・本数','併せ馬・相手関係'],['血統','父産駒の芝ダ','父産駒の距離','父産駒の新馬','母・兄姉','母父条件'],['厩舎','新馬','今回条件','初戦調整方針'],['騎手','新馬','今回条件','厩舎コンビ']][j];return sdRow(debutHeads[j],esc(sdRaw(nc.parts[j])),'新馬専用評価v1.1（試験境界）')+axes.slice(1).map(name=>{const it=nc.items?nc.items[axes[0]+'_'+name]:null;return it?sdRow(name,esc(it[0]==='保留'?'保留':it[0]+' '+sdRaw(it[1])),it[2]):''}).join('')+(j===0?sdNote('総合はQ13補正P（情報充足率'+Math.round((nc.coverage||0)*100)+'%）。動き・併せ・初戦調整方針は根拠不足で保留、確認済D=0とは区別。市場点は騎手の右の別枠（0〜+1.5、未登録時は保留）。正式認定値ではない。'):'')};
const cwHorseResult=integratedHorseResult;
integratedHorseResult=function(r,h){if(!r.currentWeek)return cwHorseResult(r,h);const prov=h.provisionalBadges||[];const provText=prov.map(b=>b.label+'（暫定・薄色）支持'+b.hit_count+'/'+b.sample_count+'走｜過去走 '+(b.source_past_rx||[]).join('・')+'｜'+b.rule).join('／');return '<details class=evidence-summary><summary>特徴バッジ・血統</summary>'+sdRow('特徴バッジ',esc(h.op.badges.join('／')||'なし'),'既存候補・無配点・方向未認定')+sdRow('暫定バッジ（薄色）',esc(prov.map(b=>b.badge).join('／')||((h.op.badgeState==='未確認')?'未確認（特徴なしではない）':'なし')),provText||'少数サンプルの事実に基づく暫定候補・無配点・方向未確認。候補なしは未確認で、特徴なしとはしない。')+sdRow('父',esc(h.basic.sire||'―'))+sdRow('母父',esc(h.basic.damsire||'―'))+sdRow('馬ID',esc(h.horseId||'未確認'),h.op.identity+'｜JRA馬ID '+esc(h.jraHorseId||'未確認'))+'</details>'};
const cwSort=sortRows;
sortRows=function(i,k,d){cwSort(i,k,d);const r=races[i],root=document.getElementById('list'+i);if(!r?.currentWeek||!root)return;
 // 貴史の注目馬「注」を通常印と独立に併記（◎注・△注・注のみ）。印セル幅に収める。
 root.querySelectorAll('button.horse').forEach(btn=>{const m=/horse\(\d+,(\d+)\)/.exec(btn.getAttribute('onclick')||'');
  if(!m)return;const h=r.horses.find(x=>x.slot===Number(m[1]));if(!h||!h.attentionMark||h.status)return;
  const cell=btn.querySelector('i');if(!cell||cell.dataset.attention)return;cell.dataset.attention='1';
  cell.style.whiteSpace='nowrap';cell.style.lineHeight='1.05';
  cell.innerHTML=(h.mark&&h.mark!=='―'?esc(h.mark)+'<small style="display:block;font-size:.58em;font-weight:700">注</small>':'注');});
 root.querySelectorAll('.sort > span:last-child,.debut-sort > span:last-child').forEach(x=>x.textContent='印');
 if(isDebut(r)){const p=root.querySelector('p.sub');if(p)p.textContent='新馬専用評価v1.1（調教45・血統30・厩舎15・騎手10、Q13補正P）＋市場点0〜+1.5（別枠）';
  const head=root.querySelector('.debut-sort .debut-parts');if(head&&!head.querySelector('.cw-market-head')){const s=document.createElement('span');s.className='cw-market-head';s.textContent='市場';head.append(s)}
  root.querySelectorAll('button.debut-horse').forEach(btn=>{const m=/horse\(\d+,(\d+)\)/.exec(btn.getAttribute('onclick')||'');if(!m)return;const h=r.horses.find(x=>x.slot===Number(m[1]));if(!h)return;const nc=h.op.newcomer||{};const parts=btn.querySelector('.debut-parts');if(parts&&!parts.querySelector('.cw-market-cell')){const s=document.createElement('span');s.className='cw-market-cell';s.title='市場点（新馬・最大+1.5、専用評価とは別枠）';s.textContent=nc.market==null?'保留':(nc.market>0?'+':'')+Number(nc.market.toFixed(2));parts.append(s)}
   const em=btn.querySelector('em');if(em&&nc.grandTotal!=null)em.textContent=Number(nc.grandTotal.toFixed(2));});}
 else if(r.raceType==='obstacle'){const p=root.querySelector('p.sub');if(p)p.textContent='障害：評価対象外';}
 // 地方参考能力（中山8R限定）：一覧の能力・総合セルに参考値と「地方参考」を明記。
 // 印は変更しない。総合力順・能力順ソートは参考総合・参考能力で並べる。
 if(r.raceType==='regular'&&r.horses.some(h=>Number.isFinite(cwRefAbility(h)))){
  const rows=[...root.querySelectorAll('button.horse')];
  const horseOf=btn=>{const m=/horse\(\d+,(\d+)\)/.exec(btn.getAttribute('onclick')||'');
   return m?r.horses.find(x=>x.slot===Number(m[1])):null};
  rows.forEach(btn=>{const h=horseOf(btn);if(!h||!Number.isFinite(cwRefAbility(h)))return;
   const ab=btn.querySelector('.ab');
   if(ab){ab.style.flexDirection='column';ab.style.lineHeight='1.05';
    ab.innerHTML='<span>'+cwRefAbility(h).toFixed(1)+'</span><small style="display:block;font-size:8px;font-weight:700;letter-spacing:-.05em;white-space:nowrap">地方参考</small>';}
   const em=btn.querySelector('em');
   if(em){em.style.flexDirection='column';em.style.lineHeight='1.05';
    em.innerHTML='<span>'+h.op.referenceTotal.toFixed(1)+'</span><small style="display:block;font-size:8px;font-weight:700;letter-spacing:-.05em;white-space:nowrap">地方参考'+(h.op.referenceRank?'・'+h.op.referenceRank+'位':'')+'</small>';}});
  if(k===0||k===4){
   const val=h=>k===0?(Number.isFinite(cwRefAbility(h))?cwRefAbility(h):h.scores[0]):cwRefTotal(h);
   const sorted=rows.sort((x,y)=>{const a=horseOf(x),b=horseOf(y);if(!a||!b)return 0;
    if(!!a.status!==!!b.status)return a.status?1:-1;
    const vx=val(a),vy=val(b);
    return (vx==null||vy==null?Number(vx==null)-Number(vy==null):d*(vx-vy))||a.slot-b.slot});
   const table=root.querySelector('.table');
   if(table)sorted.forEach(btn=>table.append(btn));
  }
 }
};
const cwResearch=research;
research=function(){return postSummary('2026-12-19')+postSummary('2026-12-20')+card('分析','<p class=entry-notice>前週までの分析を維持。今週の結果取り込み後に累積します。正式採点・独立検証は別管理。</p>')};

// 開催情報の用語ヘルプ（たかし指示 2026-12-26）：小さい「？」を押すと簡潔な説明を表示。公式定義に基づく。
const CW_TERM_HELP={
 '天候':'開催当日の天気です。雨が降り続けると芝の含水率が上がって稍重・重へ変わり、時計がかかる馬場になりやすくなります。ダートは逆に水分で締まって時計が速くなることがあります。発走前に馬場状態の変化と合わせて確認します。',
 '芝':'芝コースの馬場状態です。良は時計が速く、スピードのある馬や前で運ぶ馬が残りやすい傾向です。稍重・重・不良になるほど時計がかかり、スタミナやパワーのある馬、差し馬が届きやすくなります。開催が進んで内側が荒れると、外を通る馬が伸びることもあります。',
 'ダート':'ダートコースの馬場状態です。良は砂が乾いて時計がかかりやすく、稍重・重になると水分で砂が締まって脚抜きが良くなり、時計が速くなって前が残りやすい傾向です。',
 'クッション値':'芝の硬さを示すJRA公表の数値です。目安は12以上＝硬め、10〜12＝やや硬め、8〜10＝標準、7〜8＝やや軟らかめ、7以下＝軟らかめ。硬いと反発が強く時計が速くなり、スピードのある馬や前で運ぶ馬が残りやすくなります。柔らかいと時計がかかり、スタミナやパワーのある馬、差し馬が届きやすくなります。',
 '芝含水率':'芝コースの土に含まれる水分の割合（％）です。目安は競馬場ごとに違い、中山は良13以下・稍重11〜15・重14〜18・不良17以上、阪神は良14以下・稍重12〜16・重14〜18・不良16以上（範囲は重なり、数値だけで馬場状態は決まりません）。高いほど湿って時計がかかり、スタミナやパワーが問われやすくなります。低いほど乾いて硬くなり、時計が速くなりやすい傾向です。クッション値と合わせて芝の状態を判断します。',
 'ダート含水率':'ダートコースの砂に含まれる水分の割合（％）です。全場共通の目安は良9以下・稍重7〜13・重11〜16・不良14以上（範囲は重なり、数値だけで馬場状態は決まりません）。高いほど砂が締まって脚抜きが良くなり、時計が速くなって前が残りやすくなります。低いほど乾いて時計がかかり、前が苦しくなって差しが届きやすくなります。',
 '時計傾向':'当日のレースで出ている走破時計が、標準と比べて速いか遅いかの傾向です。速い日はスピードや先行力が活きやすく、遅い日はスタミナが問われます。過去走の時計を比べるときも、その日の傾向を差し引いて見る必要があります。',
 '脚質傾向':'当日のレースで逃げ・先行・差しなど、どの脚質が好走しているかの傾向です。前が残る日は先行馬が有利になり、差しが決まる日は後ろからでも届きます。次のレースの展開や位置取りを考える材料になります。',
 '内外の有利不利':'コースの内側と外側、どちらを通った馬が好走しているかの傾向です。内が有利なら内枠や内を通れる馬、外が伸びる日なら外枠や外から差す馬の評価が上がります。枠順の評価が変わるため、馬場の荒れ具合と合わせて見ます。',
 '出走取消':'出走を取りやめた馬の情報です。頭数が減ると展開やペースが変わることがあります。買い目やWIN5の候補からは外し、購入済みの場合は返還の対象になります。',
 '騎手変更':'発表後に騎手が替わった馬の情報です。乗り替わりで評価が変わることがあり、減量騎手への変更では負担重量も変わります。印や買い目を決める前に確認します。',
 '更新時刻':'この開催情報を最後に更新した時刻です。古い時刻のままだと、その後の馬場状態の変化や出走取消が反映されていない可能性があります。発走前に最新の情報か確認します。',
 '時計':'当日の走破時計が標準より速いか遅いかの傾向です。時計がかかると（遅め）、スピードだけでは押し切れず、スタミナやパワーのある馬・差し馬が届きやすくなります。時計が速いと、前で運ぶ馬やスピードのある馬が残りやすくなります。過去走の時計を比べるときは、その日の傾向を差し引いて見ます。',
 '脚質':'逃げ・先行・差しなど、どの脚質が好走しているかの傾向です。前残りの日は先行馬が有利で、差し馬は届きにくくなります。差しが届く日は、後ろからでも脚を使える馬の評価が上がります。次のレースの位置取りを考える材料になります。',
 '内・外':'コースの内側と外側、どちらを通った馬が好走しているかの傾向です。内が有利なら内枠や内を通れる馬、外が伸びる日なら外枠や外から差す馬の評価が上がります。',
 '出走取消・除外':'出走を取りやめた馬・除外された馬の情報です。頭数が減ると展開やペースが変わることがあります。買い目やWIN5の候補からは外し、購入済みの場合は返還の対象になります。'
};
// クッション値・含水率の目安バー（たかし指示 2026-12-27）：「？」説明の中で現在値の位置を表示。目安は参考。
const CW_TERM_GAUGE={
 'クッション値':{min:6,max:13,unit:'',zones:[[6,7,'軟らかめ','#7ba7d9'],[7,8,'やや軟','#a8c6e8'],[8,10,'標準','#9fc49f'],[10,12,'やや硬','#e8c48a'],[12,13,'硬め','#e0a458']]},
 '芝含水率':{min:5,max:25,unit:'%',zones:[[5,13,'良の目安','#e0a458'],[13,16,'稍重〜重','#9fc49f'],[16,25,'重〜不良','#7ba7d9']]},
 'ダート含水率':{min:5,max:20,unit:'%',zones:[[5,9,'良の目安','#e0a458'],[9,14,'稍重〜重','#9fc49f'],[14,20,'重〜不良','#7ba7d9']]}
};
function cwGaugeHTML(term,row){
 const g=CW_TERM_GAUGE[term];if(!g)return '';
 const raw=(row.querySelector('b')?.textContent||'').replace(/（[^）]*）/g,'');
 const vals=[...raw.matchAll(/(\d+(?:\.\d+)?)/g)].map(m=>Number(m[1])).filter(x=>x>=g.min&&x<=g.max);
 const pct=x=>Math.min(100,Math.max(0,(x-g.min)/(g.max-g.min)*100));
 const zones=g.zones.map(z=>'<div style="flex:'+(z[1]-z[0])+' 1 0;background:'+z[3]+';opacity:.55"></div>').join('');
 const labels=g.zones.map(z=>'<div style="flex:'+(z[1]-z[0])+' 1 0;text-align:center">'+z[2]+'<br>'+z[0]+'〜'+z[1]+g.unit+'</div>').join('');
 const markers=vals.slice(0,2).map((x,i)=>'<i title="'+x+g.unit+'" style="position:absolute;left:calc('+pct(x)+'% - 1px);top:-3px;width:3px;height:16px;border-radius:2px;background:#22344a"></i><span style="position:absolute;left:'+pct(x)+'%;top:'+(-17-i*11)+'px;transform:translateX(-50%);font-size:10px;font-weight:800;color:#22344a;white-space:nowrap">'+x+g.unit+'</span>').join('');
 const cur=vals.length?'<div style="margin-top:2px">現在値 '+vals.slice(0,2).map(x=>x+g.unit).join('・')+'（目安）</div>':'';
 return '<div class=term-gauge style="margin:'+(vals.length>1?30:18)+'px 2px 2px"><div style="position:relative;display:flex;height:10px;border-radius:5px;overflow:visible">'+zones+markers+'</div><div style="display:flex;font-size:10px;color:#66788d;margin-top:3px;line-height:1.35">'+labels+'</div>'+cur+'</div>';
}
window.cwTermHelp=function(btn){
 const box=btn.closest('.row,.cw-trend-rowlabel,.cw-change-row')?.querySelector('.term-help-text')||btn.parentElement?.nextElementSibling;
 if(box){box.hidden=!box.hidden;btn.setAttribute('aria-expanded',String(!box.hidden));}
};
function cwAddTermHelp(){
 document.querySelectorAll('.row,.cw-trend-rowlabel,.cw-change-row').forEach(r=>{
  const label=r.classList.contains('cw-trend-rowlabel')?r:r.querySelector('span');if(!label||r.dataset.termHelp)return;
  const term=label.textContent.trim();const text=CW_TERM_HELP[term];if(!text)return;
  r.dataset.termHelp='1';
  const btn=document.createElement('button');btn.type='button';btn.className='term-help-btn';
  btn.textContent='？';btn.setAttribute('aria-label',term+'の説明');btn.setAttribute('aria-expanded','false');
  btn.style.cssText='margin-left:5px;width:18px;height:18px;min-width:18px;min-height:18px;flex:none;padding:0;border:1px solid #d3dae3;border-radius:50%;font-size:11px;font-weight:700;line-height:1;vertical-align:middle;cursor:pointer;background:#e8edf2;color:#66788d';
  btn.onclick=()=>cwTermHelp(btn);label.appendChild(btn);
  const box=document.createElement('div');box.className='term-help-text';box.hidden=true;
  box.style.cssText='flex-basis:100%;font-size:12px;color:#52637a;padding:4px 0 2px;line-height:1.5';
  box.innerHTML=esc(text)+cwGaugeHTML(term,r);
  if(r.classList.contains('cw-trend-rowlabel')){box.style.gridColumn='1/-1';r.after(box);}
  else{r.appendChild(box);r.style.flexWrap='wrap';}
 });
}
// 馬場傾向UI（たかし承認モック 2026-12-26）：表示のみ。判定基準・元データ・評価点は変更しない。
function cwTrendParse(text,surface){
 if(!text)return null;
 const m=new RegExp(surface+'は(遅い|速い|前残り|差し|判定なし)(?:（([^）]*?)(\\d+)\\/(\\d+)R）)?').exec(text);
 if(!m)return null;
 return {label:m[1]==='遅い'?'遅め':m[1],basis:m[2]||'',num:m[3]?Number(m[3]):null,den:m[4]?Number(m[4]):null};
}
function cwTrendCell(t){
 if(!t)return '<div class=cw-trend-cell><span class="cw-trend-label cw-trend-grey">未判定</span></div>';
 const cls=t.label==='判定なし'?'cw-trend-grey':t.label==='遅め'||t.label==='差し'?'cw-trend-blue':'cw-trend-orange';
 const bars=t.den?'<div class=cw-trend-bars>'+Array.from({length:t.den},(_,i)=>'<i class='+(i<t.num?'on':'')+'></i>').join('')+'</div>':'';
 const basis=t.den?'<div class=cw-trend-basis>'+esc(t.basis+t.num+'/'+t.den+'R')+'</div>':'';
 return '<div class=cw-trend-cell><span class="cw-trend-label '+cls+'">'+esc(t.label)+'</span>'+basis+bars+'</div>';
}
function cwTrendUI(){
 if(page!==0)return;
 const sec=[...document.querySelectorAll('main section')].find(s=>s.querySelector('h3')?.textContent==='馬場傾向・変更情報');
 if(!sec)return;
 const m=meetings.find(x=>x.date===days[day]&&x.venue===venues[v]);if(!m)return;
 const ups=(CW.meetingUpdates||[]).filter(q=>q.date===m.date&&q.venue===m.venue);
 const trendUp=[...ups].reverse().find(q=>q.values['時計傾向']||q.values['脚質傾向']);
 const changeUp=[...ups].reverse().find(q=>q.values['出走取消']);
 const hhmm=s=>s?s.slice(11,16):'';
 const cell=(kind,surface)=>cwTrendCell(cwTrendParse(m[kind],surface));
 const judged=[];
 for(const surface of ['芝','ダート']){
  const parts=[];
  const time=cwTrendParse(m['時計傾向'],surface),style=cwTrendParse(m['脚質傾向'],surface);
  if(time&&time.label==='遅め')parts.push('時計がかかる');
  if(time&&time.label==='速い')parts.push('時計が速い');
  if(style&&style.label==='前残り')parts.push('前残り');
  if(style&&style.label==='差し')parts.push('差しが届く');
  if(parts.length)judged.push(surface+'は'+parts.join('・')+'傾向');
 }
 const conclusion=judged.length?judged.join('<br>'):'傾向は未判定';
 const detail=trendUp?esc(trendUp.meta?.source||'')+'<br>'+esc(m['時計傾向']||'')+'<br>'+esc(m['脚質傾向']||''):'当日の確定結果による集計待ち。翌日へ持ち越しません。';
 const strip=s=>String(s||'').replace(/^\d{2}:\d{2}取得時点\s*/,'');
 const changeTime=changeUp?(changeUp.meta?.slot||hhmm(changeUp.observedAt))+'取得時点':'未取得';
 const cancel=changeUp?strip(changeUp.values['出走取消']):'未確認（以後未確認）';
 const rider=changeUp?strip(changeUp.values['騎手変更']):'未確認（以後未確認）';
 sec.outerHTML=
 '<section class=cw-trend><div class=cw-trend-head><h3>馬場傾向</h3><span class=cw-trend-chip>参考・無配点</span></div>'
 +'<p class=cw-trend-sub>'+esc(m.venue)+' '+esc(m.date.slice(5).replace('-','/'))+(trendUp?'　確定結果｜'+hhmm(trendUp.observedAt)+'更新':'　未判定（当日結果待ち）')+'</p>'
 +'<div class=cw-trend-conclusion>'+conclusion+'</div>'
 +'<div class=cw-trend-grid><div></div><div class="cw-trend-surface cw-trend-turf">芝</div><div class="cw-trend-surface cw-trend-dirt">ダート</div>'
 +'<div class=cw-trend-rowlabel>時計</div>'+cell('時計傾向','芝')+cell('時計傾向','ダート')
 +'<div class=cw-trend-rowlabel>脚質</div>'+cell('脚質傾向','芝')+cell('脚質傾向','ダート')
 +'<div class=cw-trend-rowlabel>内・外</div>'+cwTrendCell(null)+cwTrendCell(null)
 +'</div>'
 +'<details class=cw-trend-detail><summary>JRA確定結果・参考集計　集計根拠を見る ›</summary><p>'+detail+'</p></details>'
 +'</section>'
 +'<section class=cw-trend><div class=cw-trend-head><h3>変更情報</h3><span class=cw-trend-chip>'+esc(changeTime)+'</span></div>'
 +'<div class=cw-change-row><span>出走取消・除外</span><b>'+esc(cancel)+'</b></div>'
 +'<div class=cw-change-row><span>騎手変更</span><b>'+esc(rider)+'</b></div>'
 +'</section>';
}
const cwDraw=draw;
draw=function(){cwDraw();cwTrendUI();cwAddTermHelp();const m=document.getElementById('mode');if(m)m.textContent=days.map(x=>x.slice(5).replace('-','/')).join('・');
 document.querySelectorAll('details.entry-notice').forEach(e=>{const s=e.querySelector('summary'),p=e.querySelector('p');if(s)s.textContent='今週の運用評価';if(p)p.textContent=days.map(x=>x.slice(5).replace('-','/')).join('・')+' '+CW.version+'。能力・条件・回顧・バッジは運用データ。調教だけ参考点を条件内に含みます。回顧は監査済み119頭（前走のみ100%）＋保留185頭は保（0）表示・計算0、条件は12項目個別判定・C1原点×0.75（今週限り、条件保（0）133頭、馬場は全履歴プロフィール571頭接続・当日公式登録で再集計）、血統コース補助69頭・枠4頭を条件に反映、未回顧267頭は区別して点なし。暫定バッジは薄色表示・無配点。新馬117頭は専用評価v1.1接続済（動き・併せ・初戦調整方針は保留）＋市場点0〜+1.5を騎手の右に別枠表示（未登録時は保留、朝の市場登録で再計算）、馬場は当日登録で更新。予想印は3パターン（軸明確5頭・標準6頭・混戦7頭、出走頭数別上限あり）、貴史の注目馬は「注」を通常印と独立に併記。正式認定値は変更しません。';});
 if(typeof query!=='undefined'&&query){document.querySelectorAll('details.racefold').forEach((el,i)=>{const r=races[i];if(!r)return;const hit=r.horses.filter(h=>h.name.includes(query));if(hit.length){const sm=el.querySelector('summary');if(sm&&!sm.querySelector('.cw-search-hit')){const d=document.createElement('div');d.className='cw-search-hit';d.style.cssText='font-size:12px;color:#52637a;padding:2px 8px';d.textContent='該当馬：'+hit.map(h=>(h.no??'―')+' '+h.name+' '+cwDisplayMark(h)).join('／');sm.append(d);}}});}
};
// 当日更新: 馬場・市場登録後の再計算と発走前固定（承認済み方式のみ）
// 信頼度・波乱度（通常・新馬共通）。点差・分布・充足率から算出、勝率ではない。
const cwTrustUpset=(t,cov)=>{
 const gap=t[0]-t[1],top4=t[0]-t[Math.min(3,t.length-1)],spread=t[0]-t[t.length-1];
 const trust=Math.round(100*cov*(0.25+0.75*gap/(gap+5))*10)/10;
 const upset=Math.round(100*(0.4*5/(5+gap)+0.4*10/(10+top4)+0.2*20/(20+spread))*10)/10;
 const flames=upset<55?1:upset<65?2:upset<75?3:upset<85?4:5;
 return {trust,upset,flames,stars:Math.min(5,Math.max(1,Math.floor(trust/20)+1)),gap:Math.round(gap*10000)/10000,top4spread:Math.round(top4*10000)/10000};
};
// 予想印の新仕様（たかし承認 2026-12-26）：一律5頭の旧処理は廃止。
// 軸明確（信頼度★4以上かつ波乱度🔥2以下）5頭／混戦（★2以下または🔥4以上）7頭／標準6頭。
// 出走頭数別上限（8頭以下5・9〜12頭6・13頭以上7）と有効評価頭数の最小値を実際の印数とする。
// ◎○▲は上位3頭、以降は△。取消・除外、能力HOLD、地方参考のみの馬は自動予想印の対象外
// （rankedは有効評価のみで構成する）。穴・消しは既存承認条件を維持し、自動印で上書きしない。
// 市場前生成と09:00／11:30／14:00の市場・馬場更新で同じ計算を使う（cwRecompute／cwDebutReference）。
function cwMarkPattern(stars,flames){
 if(stars>=4&&flames<=2)return {name:'軸明確',count:5};
 if(stars<=2||flames>=4)return {name:'混戦',count:7};
 return {name:'標準',count:6};
}
function cwFieldCap(activeCount){return activeCount<=8?5:activeCount<=12?6:7}
function cwAssignMarks(r,ranked,stars,flames){
 const pat=cwMarkPattern(stars,flames);
 const active=r.horses.filter(h=>!h.status).length;
 const n=Math.min(pat.count,cwFieldCap(active),ranked.length);
 const marks=['◎','○','▲'];
 ranked.forEach((h,i)=>{h.mark=i<n?(marks[i]||'△'):(['消','消し','穴'].includes(h.mark)?h.mark:'―')});
 r.horses.forEach(h=>{if(!ranked.includes(h))h.mark=['消','消し','穴'].includes(h.mark)?h.mark:'―'});
 r.markPattern={pattern:pat.name,patternCount:pat.count,fieldCap:cwFieldCap(active),
  activeField:active,effective:ranked.length,markCount:n,stars,flames};
 return r.markPattern;
}
// 貴史の注目馬「注」印（たかし承認 2026-12-26）：本人指定馬のみ、出走キー単位で保存。
// 通常印と独立（◎注・△注・注のみ）。評価点・総合順位・自動印上限・買い目に影響させない。
// 本人未指定の馬や翌週へ自動付与しない（CW.attentionMarksに無い出走キーは付与しない）。
function cwApplyAttention(){
 const att=CW.attentionMarks||{};
 pre.forEach(r=>r.horses.forEach(h=>{h.attentionMark=!!att[h.entryKey]}));
}
window.applyAttentionMarks=function(updates){ // [{entryKey,designatedBy,designatedAt,note}] 本人指定のみ
 CW.attentionMarks=CW.attentionMarks||{};
 let n=0;for(const u of updates||[]){if(u&&u.entryKey){CW.attentionMarks[u.entryKey]=
  {designatedBy:u.designatedBy||'貴史',designatedAt:u.designatedAt||null,note:u.note||null};n++}}
 cwApplyAttention();draw();return {ok:true,updated:n};
};
function cwDisplayMark(h){
 const base=h.mark&&h.mark!=='―'?h.mark:'';
 return (base+(h.attentionMark?'注':''))||'―';
}
// 新馬買い目（たかし指示 2026-12-26）：通常戦と同じD/A/B/C方式。
// 専用評価＋市場点の総合（grandTotal、市場未登録時は専用評価）で信頼度・波乱度・点差を算出。
// 市場未登録時は最終推奨HOLD維持、朝の市場登録（applyMarketUpdate）で再生成する。
window.cwDebutReference=function(r){
 const scoreOf=h=>h.op.newcomer?.grandTotal??h.op.newcomer?.total??null;
 const ranked=r.horses.filter(h=>!h.status&&Number.isFinite(scoreOf(h))).sort((a,b)=>scoreOf(b)-scoreOf(a)||a.slot-b.slot);
 const cov=ranked.length/r.horses.length;
 const q=ranked.length>=2?cwTrustUpset(ranked.map(scoreOf),cov):null;
 // 新馬の印も専用評価の順位・信頼度・波乱度で3パターン判定（市場登録後は市場込み総合で再生成）
 cwAssignMarks(r,ranked,q?q.stars:3,q?q.flames:3);
 ranked.forEach((h,i)=>{if(h.op.newcomer){h.op.newcomer.mark=h.mark;h.op.newcomer.rank=i+1}});
 r.horses.forEach(h=>{if(!ranked.includes(h)&&h.op.newcomer)h.op.newcomer.mark=h.mark});
 if(ranked.length<7){r.opReference=null;return null}
 r.opReference={new:true,coverage:Math.round(cov*10000)/10000,ranked:ranked.length,field:r.horses.length,
  trust:q.trust,upset:q.upset,stars:q.stars,flames:q.flames,absoluteFlames:q.flames,gap:q.gap,top4spread:q.top4spread,
  order:ranked.map(h=>h.horseId),roster:r.horses.map(h=>h.horseId).sort(),
  sourceScores:Object.fromEntries(r.horses.map(h=>[h.horseId,scoreOf(h)])),
  newHorses:Object.fromEntries(r.horses.map(h=>[h.horseId,{mark:h.op.newcomer?.mark||'―'}]))};
 return r.opReference;
};
window.cwRecompute=function(r){
 // 有効評価のみ（取消・除外、能力HOLD、地方参考のみはscores[4]が無く対象外）
 const ranked=r.horses.filter(h=>!h.status&&Number.isFinite(h.scores[4])).sort((a,b)=>b.scores[4]-a.scores[4]||(b.scores[0]||0)-(a.scores[0]||0)||a.slot-b.slot);
 ranked.forEach((h,i)=>{h.op.preMarketRank=i+1});
 if(r.raceType==='regular'&&ranked.length>=2){
  const cov=ranked.length/r.horses.length,q=cwTrustUpset(ranked.map(h=>h.scores[4]),cov);
  cwAssignMarks(r,ranked,q.stars,q.flames); // 印3パターン（信頼度・波乱度で頭数決定）
  r.opReference={new:false,coverage:Math.round(cov*10000)/10000,ranked:ranked.length,field:r.horses.length,trust:q.trust,upset:q.upset,
   stars:q.stars,flames:q.flames,absoluteFlames:q.flames,gap:q.gap,
   top4spread:q.top4spread,order:ranked.map(h=>h.horseId),
   roster:r.horses.map(h=>h.horseId).sort(),sourceScores:Object.fromEntries(r.horses.map(h=>[h.horseId,h.scores[4]])),newHorses:{}};
 }
};
window.cwFrozen=function(rx){try{return !!(localStorage.getItem('prestartFreeze_'+rx)||localStorage.getItem('betFreeze_'+rx))}catch(e){return false}};
window.applyMarketUpdate=function(raceRx,oddsByHorseId,observedAt,meta){
 const r=pre.find(x=>x.rx===raceRx);if(!r)return {ok:false,reason:'race not found'};
 if(r.raceType==='obstacle')return {ok:false,reason:'障害は市場補正対象外（別体系）'};
 const debut=r.raceType==='newcomer';
 if(!observedAt||!(meta&&meta.source&&/^[0-9a-f]{64}$/i.test(meta.sha256||'')))return {ok:false,reason:'取得時刻・出典・原票SHA256なしのため市場HOLD'};
 if(meta.date&&meta.date!==r.date)return {ok:false,reason:'開催日不一致のため市場HOLD'};
 if(cwFrozen(r.rx))return {ok:false,reason:'発走前固定済みのため市場更新拒否（上書き禁止）'};
 const start=new Date(r.date+'T'+r.time+':00+09:00'),obs=new Date(observedAt);
 if(!(obs<start))return {ok:false,reason:'発走後・時刻異常のため市場HOLD（遡及反映禁止）'};
 if(meta.cutoffAt&&!(obs<new Date(meta.cutoffAt)))return {ok:false,reason:'締切後のため市場HOLD'};
 const active=r.horses.filter(h=>!h.status);
 const oddsOf=h=>Number.isFinite(oddsByHorseId[h.horseId])?oddsByHorseId[h.horseId]:oddsByHorseId[h.jraHorseId];
 const keys=Object.keys(oddsByHorseId);
 const expected=new Set(active.flatMap(h=>[h.horseId,h.jraHorseId]));
 if(keys.length!==active.length||keys.some(k=>!expected.has(k)))return {ok:false,reason:'出走集合不一致（取消・除外・別レース混入疑い）のため市場HOLD'};
 if(!active.every(h=>Number.isFinite(oddsOf(h))&&oddsOf(h)>0))
  return {ok:false,reason:'同時点全頭オッズ不足のため市場HOLD（欠測補完なし）'};
 const sum=active.reduce((a,h)=>a+1/oddsOf(h),0),n=active.length;
 const pop=[...active].sort((a,b)=>oddsOf(a)-oddsOf(b));
 active.forEach(h=>{
  const o=oddsOf(h),x=n*(1/o)/sum;
  // 通常: Lx0.5・最大+1。新馬: 現行方式を上限1.5に合わせ Lx0.75・最大+1.5（加点のみ）
  const mp=Math.round(Math.min(debut?1.5:1,Math.max(0,(x-1)*(debut?0.75:0.5)))*10000)/10000;
  h.op.marketEvidence={odds:o,popularity:pop.indexOf(h)+1,observedAt,source:meta.source,sha256:meta.sha256||null};
  if(debut){
   h.op.newcomer=h.op.newcomer||{parts:[null,null,null,null],total:null};
   h.op.newcomer.market=mp; // 専用評価100点とは別に保存
   h.op.newcomer.grandTotal=Number.isFinite(h.op.newcomer.total)?Math.round((h.op.newcomer.total+mp)*10000)/10000:null;
   h.scores[3]=mp;
  }else{
   h.scores[3]=mp;
   if(Number.isFinite(h.op.preMarketTotal))h.scores[4]=Math.round((h.op.preMarketTotal+h.scores[3])*10000)/10000;
  }
 });
 if(debut){
  cwDebutReference(r); // 市場込み総合で印3パターン・買い目（D/A/B/C）を再生成
 }else{cwRecompute(r);cwUpdateReference(r)} // 参考総合へ市場点を反映（印・信頼度は実走算出のみ）
 draw();
 return {ok:true,race:r.venue+r.no+'R',observedAt};
};
// 当日馬場→馬場適性点: 事前登録した近走の馬場別実績（同一芝ダ）と当日公式状態で判定。
// 標本不足はHOLD維持（推測補完なし）。配点は既存馬場項目（強±1/中±0.5）。
window.applyTrackUpdate=function(date,venue,values,observedAt,meta){
 const m=meetings.find(m=>m.date===date&&m.venue===venue);if(!m)return {ok:false,reason:'meeting not found'};
 if(!observedAt||!(meta&&meta.source&&/^[0-9a-f]{64}$/i.test(meta.sha256||'')))return {ok:false,reason:'取得時刻・出典・原票SHA256なしのため馬場HOLD'};
 if(meta.date&&meta.date!==date)return {ok:false,reason:'開催日不一致のため馬場HOLD'};
 const norm=v=>({'稍':'稍重','稍重':'稍重','良':'良','重':'重','不良':'不良'})[v]||null;
 const obs=new Date(observedAt);if(isNaN(obs))return {ok:false,reason:'取得時刻異常のため馬場HOLD'};
 Object.assign(m,values,{更新時刻:observedAt,出典:meta.source,原票SHA256:meta.sha256});
 let scored=0,held=0,skippedStarted=0,skippedFrozen=0,releasedHoldZero=0;
 pre.filter(r=>r.date===date&&r.venue===venue&&r.raceType==='regular').forEach(r=>{
  const start=new Date(r.date+'T'+r.time+':00+09:00');
  if(!(obs<start)){skippedStarted++;return} // 発走済レース更新禁止
  if(cwFrozen(r.rx)){skippedFrozen++;return}
  const surf=r.track.startsWith('芝')?'芝':'ダート';
  const cond=norm(values[surf]||values['馬場']||null);
  r.horses.forEach(h=>{
   const it=h.op.conditionItems?.find(x=>x.item==='馬場');if(!it)return;
   const prof=cond?h.op.goingProfile?.[cond]:null; // v1.7全履歴プロフィール（近走3走に限定しない）
   const sameN=prof?Number(prof[0]||0):0,otherN=prof?Number(prof[1]||0):0; // goingProfile=[同完走,他完走,同3着内,他3着内,標本判定]
   const sr=sameN?Number(prof[2]||0)/sameN:null,orr=otherN?Number(prof[3]||0)/otherN:null;
   let raw=null,state='HOLD_馬場標本不足';
   if(cond&&prof&&sameN>=3&&otherN>=2&&sr!==null&&orr!==null){
     const diff=sr-orr;
     if(diff>=0.34){raw=1;state='馬場適性（強）'}else if(diff>=0.17){raw=0.5;state='馬場適性（中）'}
     else if(diff<=-0.34){raw=-1;state='馬場不適（強）'}else if(diff<=-0.17){raw=-0.5;state='馬場不適（中）'}
     else{raw=0;state='中立0_確認済み'}
   }
   it.raw=raw;it.state=cond?state:'HOLD_当日馬場未取得';
   it.evidence='当日'+surf+'馬場「'+(cond||'未取得')+'」('+observedAt+'、出典:'+meta.source+'、原票SHA256:'+meta.sha256+')。全履歴プロフィール同馬場'+sameN+'完走複勝率'+(sr===null?'―':Math.round(sr*100)+'%')+'、他馬場'+otherN+'完走'+(orr===null?'―':Math.round(orr*100)+'%')+'。標本不足（同3走・他2走未満）はHOLD維持、閾値・方向は運用判定で正式認定ではない。';
   if(raw!==null)scored++;else held++;
   // 条件保（0）も含め、C1全12項目原点から再集計（有効根拠のある項目のみ）
   const items=h.op.conditionItems||[];
   const anyRaw=items.some(x=>x.raw!==null&&x.raw!==undefined&&x.raw!=='');
   if(anyRaw){
     const wasHoldZero=!!h.op.conditionHoldZero;
     const sum=items.reduce((a,x)=>a+(Number(x.raw)||0),0);
     h.op.conditionRaw=Math.round(Math.min(5,Math.max(-3,sum))*10000)/10000;
     h.op.conditionHoldZero=false;
     if(wasHoldZero)releasedHoldZero++;
     h.scores[1]=Math.round(h.op.conditionRaw*0.75*10000)/10000;
     if(Number.isFinite(h.scores[0])){
      h.op.preMarketTotal=Math.round((h.scores[0]+h.scores[1]+(h.scores[2]||0))*10000)/10000;
      h.scores[4]=Math.round((h.op.preMarketTotal+(h.scores[3]||0))*10000)/10000;
     } // 能力HOLD馬は運用総合を作らない（地方参考は参考総合へ条件分を反映）
   }
  });
  cwRecompute(r);cwUpdateReference(r);
 });
 draw();return {ok:true,date,venue,observedAt,scored,held,skippedStarted,skippedFrozen,releasedHoldZero,source:meta.source,sha256:meta.sha256};
};
// 日曜確定枠・新馬専用・結果取り込み（承認済み出力の接続口。未提出は保留表示維持）
window.applyFrameUpdate=function(updates,observedAt){ // [{entryKey,frame,no,status}]
 let n=0;for(const u of updates||[]){for(const r of pre){const h=r.horses.find(x=>x.entryKey===u.entryKey);
  if(h){if(u.frame!=null)h.frame=u.frame;if(u.no!=null)h.no=u.no;if(u.status!=null)h.status=u.status;
   r.entryConfirmed=true;r.entryAt='確定枠登録 '+observedAt;n++;}}}
 draw();return {ok:true,updated:n,observedAt};};
window.applyNewcomerUpdate=function(updates,observedAt){ // [{entryKey,parts,total,mark,source}]
 let n=0;for(const u of updates||[]){for(const r of pre){const h=r.horses.find(x=>x.entryKey===u.entryKey);
  if(h&&u.parts){h.op.newcomer=Object.assign({},h.op.newcomer,{parts:u.parts,total:u.total,mark:u.mark,source:u.source,observedAt});
   h.op.newcomerState='新馬専用評価v1.1接続済（'+observedAt+'）';n++;}}}
 pre.filter(r=>r.raceType==='newcomer').forEach(r=>cwDebutReference(r));
 draw();return {ok:true,updated:n,observedAt};};
window.applyResultUpdate=function(raceRx,results,observedAt,payouts,meta,sourceUrl){ // 結果は発走前評価へ逆流させない
 const r=pre.find(x=>x.rx===raceRx);if(!r)return {ok:false,reason:'race not found'};
 r.result={results,payouts:payouts||[],observedAt,meta:meta||null,sourceUrl:sourceUrl||null};
 return {ok:true,race:r.venue+r.no+'R',observedAt};};
// 確定結果・払戻パネル（表示専用。発走前評価・印・買い目は変更しない）
window.cwResultPanel=function(r){
 if(!r||!r.result||!r.result.results?.length)return '';
 const res=r.result, yen=x=>x==null?'―':Number(x).toLocaleString('ja-JP')+'円';
 // たかし指定形（2026-12-26）：着順・馬番・馬名・総合力・印。総合力・印は発走前評価の表示のみ。
 const frameColor={1:['#ffffff','#111827'],2:['#111827','#ffffff'],3:['#dc2626','#ffffff'],4:['#2563eb','#ffffff'],5:['#facc15','#111827'],6:['#16a34a','#ffffff'],7:['#f97316','#ffffff'],8:['#f9a8d4','#111827']};
 const finishColor={1:['#f7c948','#111827'],2:['#2563eb','#ffffff'],3:['#f97316','#ffffff']};
 const totalOf=h=>{if(!h)return null;
  if(Number.isFinite(cwRefAbility(h)))return h.op.referenceTotal;
  if(r.raceType==='newcomer')return h.op.newcomer?.grandTotal??h.op.newcomer?.total??null;
  return h.scores?.[4]??null};
 const cell='border:1px solid #8fa3ba;padding:5px 6px';
 const rows=res.results.map(x=>{const h=r.horses.find(y=>y.horseId===x.horseId)||r.horses.find(y=>y.no===x.no);
   const fc=frameColor[x.frame]||['#ffffff','#111827'],pc=finishColor[x.finish]||['#ffffff','#111827'],tot=totalOf(h);
   return '<tr><td style="'+cell+';text-align:center;font-weight:800;background:'+pc[0]+';color:'+pc[1]+'">'+esc(x.finish)+'</td>'
  +'<td style="'+cell+';text-align:center;font-weight:800;background:'+fc[0]+';color:'+fc[1]+'">'+esc(x.no)+'</td>'
  +'<td style="'+cell+';font-weight:700">'+esc(x.name)+'</td>'
  +'<td style="'+cell+';text-align:right;font-weight:700">'+(Number.isFinite(tot)?tot.toFixed(1):'―')+'</td>'
  +'<td style="'+cell+';text-align:center;font-weight:700">'+esc(h?cwDisplayMark(h):'―')+'</td></tr>'}).join('');
 const order=['単勝','複勝','枠連','馬連','ワイド','馬単','3連複','3連単','返還'];
 const pays=order.flatMap(t=>res.payouts.filter(p=>p.type===t)).map(p=>
  '<div style="display:flex;justify-content:space-between;gap:8px;padding:2px 4px;border-bottom:1px solid #e3e8f0">'
  +'<span><b>'+esc(p.type)+'</b> '+esc(p.combination)+(p.popularity==null?'':' <small style="color:#52637a">'+esc(p.popularity)+'人気</small>')+'</span>'
  +'<b>'+(p.yen==null?'返還対象':yen(p.yen))+'</b></div>').join('');
 return '<details class=cw-result style="margin:8px 0;border:1px solid #c9d4e4;border-radius:8px;padding:6px 8px">'
  +'<summary style="font-weight:700">確定結果・払戻（JRA公式）</summary>'
  +'<p class=sub>'+esc(res.observedAt||'')+'｜表示専用。発走前評価・印・買い目は変更しません。'
  +(res.sourceUrl?' <a href="'+esc(res.sourceUrl)+'" target="_blank" rel="noopener">JRA公式結果</a>':'')+'</p>'
  +'<div style="overflow-x:auto"><table style="width:100%;border-collapse:collapse;font-size:14px">'
  +'<thead><tr>'+['着順','馬番','馬名','総合力','印'].map((t,i)=>'<th style="border:1px solid #8fa3ba;padding:5px 6px;background:#e8eef5;'+(i===2?'text-align:left':i===3?'text-align:right':'text-align:center')+'">'+t+'</th>').join('')+'</tr></thead>'
  +'<tbody>'+rows+'</tbody></table></div>'
  +(pays?'<h4 style="margin:8px 0 4px">確定払戻</h4>'+pays:'')
  +'</details>';
};
const cwListingOld=listing;
listing=function(r,i){let html=cwListingOld(r,i);
 if(r.result)html=html.replace('class="rchip elapsed"','class="rchip done" style="white-space:nowrap"')
  .replace('aria-label="発走予定時刻経過・結果未接続"','aria-label="結果済"')
  .replace('>時刻経過<','>結果済<');
 return html;};
const cwExpandOld=expand;
expand=function(el,i){cwExpandOld(el,i);
 const r=races[i];if(!r||!r.result||!el.lastElementChild||el.dataset.cwResult)return;
 el.dataset.cwResult='1';
 const d=document.createElement('div');d.innerHTML=cwResultPanel(r);
 el.lastElementChild.append(d);};
const cwBetsOld=bets;
bets=function(){const html=cwBetsOld();const r=races[race];
 return r&&r.result?html+cwResultPanel(r):html;};
// 発走前固定: レース別スナショット（版・時刻・原票証跡・印・買い目型を含む）。
// ブラウザ内保存＋JSON返却。共通Driveへの保存はtools/freeze_prestart.pyでレース別に行う。
window.freezePrestart=function(raceRx,label){
 const races=raceRx?pre.filter(r=>r.rx===raceRx):pre;
 const snaps=races.map(r=>({label:label||'発走前固定',frozenAt:new Date().toISOString(),version:CW.version,
  formula:CW.formula||null,rx:r.rx,date:r.date,venue:r.venue,no:r.no,time:r.time,
  betType:(typeof makeBetPatterns==='function'&&r.opReference)?(makeBetPatterns(r.opReference)?.type||null):(r.betType||null),
  betFinal:'HOLD',
  opReference:r.opReference||null,markPattern:r.markPattern||null,
  horses:r.horses.map(h=>({entryKey:h.entryKey,horseId:h.horseId,no:h.no,frame:h.frame,status:h.status,
   scores:h.scores,mark:h.mark,attentionMark:!!h.attentionMark,rank:h.op.preMarketRank??null,marketEvidence:h.op.marketEvidence||null,
   referenceAbility:h.op.referenceAbility||null,referenceTotal:h.op.referenceTotal??null,
   referenceRank:h.op.referenceRank??null,referenceKind:h.op.referenceKind||null}))}));
 const refused=[];
 for(const snap of snaps){try{
   if(localStorage.getItem('prestartFreeze_'+snap.rx)){refused.push(snap.rx);continue} // 上書き拒否
   localStorage.setItem('prestartFreeze_'+snap.rx,JSON.stringify(snap));
   localStorage.setItem('betFreeze_'+snap.rx,JSON.stringify({rx:snap.rx,frozenAt:snap.frozenAt,version:snap.version,betType:snap.betType,betFinal:snap.betFinal,opReference:snap.opReference}));
 }catch(e){}}
 if(refused.length)return {ok:false,reason:'固定済みのため上書き拒否',refused,snaps};
 return raceRx?snaps[0]:snaps;
};
cwApplyAttention(); // 貴史の注目馬「注」（出走キー単位、未指定は付与なし）
pre.filter(r=>r.raceType==='regular').forEach(r=>cwRecompute(r)); // 市場前生成：印3パターン
for(const q of CW.marketUpdates||[])applyMarketUpdate(q.raceRx,q.odds,q.observedAt,q.meta);
for(const q of CW.meetingUpdates||[])applyTrackUpdate(q.date,q.venue,q.values,q.observedAt,q.meta);
for(const q of CW.newcomerUpdates||[])applyNewcomerUpdate(q.updates,q.observedAt);
// 確定結果は別ファイル current_week_results.js から登録（発走前データ本体は変更しない）
if(window.CURRENT_WEEK_RESULTS?.resultUpdates?.length){
 CW.resultUpdates=(CW.resultUpdates||[]).concat(window.CURRENT_WEEK_RESULTS.resultUpdates);
 CW.resultSatAt=window.CURRENT_WEEK_RESULTS.registeredAt||null;
}
for(const q of CW.resultUpdates||[])applyResultUpdate(q.raceRx,q.results,q.observedAt,q.payouts,q.meta,q.sourceUrl);
pre.filter(r=>r.raceType==='newcomer').forEach(r=>cwDebutReference(r));

// WIN5: 以前の画面スタイル（レース小ボックス2段4列・選択表示・点数計算）を維持し、
// 旧「少点数候補／標準候補」ボタンだけを信頼度別4パターンに置き換える（たかし指示 2026-12-26）。
// パターンを押すと信頼度と総合順位から候補頭数を自動配分して馬が選ばれ、点数が計算される。
// 障害など信頼度・総合順位が未算出の競走は手動選択を残し、自動では選ばない。
// 通常買い目4分類・正式配点は変更しない。的中率の保証なし、正式推奨はHOLD固定。
let cwW5Budget=null,cwW5Note='',cwW5NoteDate=null;
function cwW5Legs(){
 const rr=win5Races();if(rr.some(r=>!r))return null;
 return rr.map(r=>{
  const active=r.horses.filter(h=>!h.status);
  if(r.raceType!=='regular'||!r.opReference||!r.opReference.order?.length){
   const picked=w5Ordered(r).filter(h=>w5Picked(r,h)).map(h=>h.horseId);
   return {raceId:r.rx,type:'manual',activeIds:active.map(h=>h.horseId),
    manualPending:!picked.length,
    manualIds:picked.length?picked:active.map(h=>h.horseId),
    manualCounts:picked.length?[picked.length,picked.length,picked.length,picked.length]:[1,1,1,1],
    reason:(r.raceType==='obstacle'?'障害は評価対象外のため手動選択':'信頼度・総合順位が未算出のため手動選択')};
  }
  const op=r.opReference||{};
  const ranked=(op.order||[]).filter(id=>active.some(h=>h.horseId===id))
   .map(id=>({id,score:op.sourceScores?op.sourceScores[id]:null}));
  return {raceId:r.rx,type:'regular',activeIds:active.map(h=>h.horseId),
   stars:op.stars,trust:op.trust,ranked};
 });
}
function cwW5Generate(){
 const rr=win5Races(),legs=cwW5Legs();
 if(!legs||typeof KingWin5Reference==='undefined')return null;
 const targetVerified=/公式確認済/.test(win5Set().notice||'');
 const now=Date.now();
 const prestartVerified=rr.every(r=>r.raceType!=='regular'||r.horses.filter(h=>!h.status).every(h=>h.op&&h.op.marketEvidence))
  &&rr.every(r=>now<new Date(r.date+'T'+r.time+':00+09:00').getTime());
 const result=KingWin5Reference.generate(legs,{targetListVerified:targetVerified,
  prestartEvidenceVerified:prestartVerified,maxPoints:cwW5Budget||undefined});
 // 研究用固定候補を保存（版・日時・予算・証跡状態つき）
 // 再表示で固定記録を上書きしない。固定はcwFreezeWin5()を発売締切前に明示実行し、共通Driveへ保存する。
 window.cwW5Candidate={generatedAt:new Date().toISOString(),date:win5Set().date,version:CW.version,
  baseVersion:CW.baseVersion||null,baseZipSha256:CW.baseZipSha256||null,
  generator:result.version,budget:cwW5Budget,targetVerified,prestartVerified,
  manualPendingLegs:legs.map((l,i)=>l.manualPending?i+1:null).filter(Boolean),result};
 try{const prev=localStorage.getItem('win5ConfidenceFixed_'+win5Set().date);
  window.cwW5Fixed=prev?JSON.parse(prev):null;}catch(e){window.cwW5Fixed=null}
 return {rr,legs,result};
}
window.cwW5Apply=function(cap){
 cwW5Budget=cap;cwW5NoteDate=win5Set().date;
 const g=cwW5Generate();
 const p=g&&g.result.patterns.find(x=>x.cap===cap&&x.selections);
 if(!p){
  cwW5Note=cap+'点以内パターンは生成保留です（手動選択の頭数と上限が合いません）。選択は変更していません。';
  draw();return;
 }
 p.selections.forEach((s,i)=>{
  if(g.legs[i].manualPending)return; // 手動競走は選択を残す（自動で選ばない）
  win5Selected.set(g.rr[i].id,new Set(s.ids));
 });
 w5Save();
 const {counts,points}=win5Totals();
 const pending=g.legs.map((l,i)=>l.manualPending
  ?'第'+(i+1)+'競走（'+g.rr[i].venue+g.rr[i].no+'R）は'+l.reason+'です。下の小ボックスで選んでください':null).filter(Boolean);
 cwW5Note=cap+'点以内パターンで自動選択しました。候補頭数 '+counts.join('×')
  +'／'+points.toLocaleString('ja-JP')+'点（'+(points*100).toLocaleString('ja-JP')+'円）'
  +(pending.length?'。'+pending.join('。')+'。':'。');
 draw();
};
window.cwW5SetBudget=window.cwW5Apply;
window.cwFreezeWin5=function(cutoffAt){
 const cand=window.cwW5Candidate;if(!cand)return {ok:false,reason:'候補未生成のため固定不可'};
 const now=new Date();
 if(cutoffAt&&!(now<new Date(cutoffAt)))return {ok:false,reason:'発売締切後のため固定・再生成拒否'};
 try{
  const key='win5ConfidenceFixed_'+cand.date;
  if(localStorage.getItem(key))return {ok:false,reason:'固定済みのため上書き拒否',fixed:JSON.parse(localStorage.getItem(key))};
  const fixed=Object.assign({},cand,{frozenAt:now.toISOString(),cutoffAt:cutoffAt||null,
   inputSha256:{baseZip:CW.baseZipSha256||null}});
  localStorage.setItem(key,JSON.stringify(fixed));window.cwW5Fixed=fixed;
  return {ok:true,fixed}; // 共通Drive保存はtools/freeze_prestart.py --win5 で行う
 }catch(e){return {ok:false,reason:String(e)}}
};
// 以前のWIN5画面をそのまま使い、ボタンだけ4パターンに置き換える。
const cwW5ChangeOld=win5Change;
win5Change=function(leg,slot,on){cwW5ChangeOld(leg,slot,on);
 const el=document.getElementById('cw-w5note');
 if(el&&cwW5Budget!=null&&cwW5NoteDate===win5Set().date){
  const {counts,points}=win5Totals();
  cwW5Note=cwW5Budget+'点以内パターンで自動選択しました。候補頭数 '+counts.join('×')
   +'／'+points.toLocaleString('ja-JP')+'点（'+(points*100).toLocaleString('ja-JP')+'円）。';
  el.textContent=cwW5Note;
 }};
const cwWin5Old=win5;
win5=function(){
 cwW5Generate(); // 固定候補（cwW5Candidate）を最新化するだけ。選択は変更しない
 let html=cwWin5Old();
 const buttons='<p class=sub>信頼度と総合順位から候補頭数を自動配分します（混戦では6頭以上も可）。パターンを押すと馬が自動で選ばれて点数が計算されます。大きい型は小さい型の候補を含みます。比較指数は的中確率・期待値ではなく、的中率の保証はありません。自動購入しません。</p>'
  +'<div class=pick>'+[1,30,100,500].map(n=>'<button type=button style="padding:3px 4px" class="'+(cwW5Budget===n?'on':'')+'" aria-pressed="'+(cwW5Budget===n)+'" onclick="cwW5Apply('+n+')">'+n+'点以内</button>').join('')+'</div>'
  +(cwW5Note&&cwW5NoteDate===win5Set().date?'<p class=sub id=cw-w5note>'+esc(cwW5Note)+'</p>':'');
 html=html.replace(/<p class=sub>市場評価HOLDを含むため一括候補は保留。手動選択のみ可能です。<\/p>/,'');
 html=html.replace(/<p class=sub>参考候補：[^<]*<\/p><div class=pick>.*?<\/div>/,buttons);
 return html;
};
draw();
