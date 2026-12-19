// HQ35: read-only virtual settlement; never modifies pre, REF_TRIAL or marks.
const postData=()=>typeof POST_RESULT_20261219==='undefined'?null:POST_RESULT_20261219;
const postRace=r=>postData()?.rows.find(x=>x.id===r?.id&&r.date===postData().date)||null;
const postYen=x=>Number(x).toLocaleString('ja-JP')+'円';
const postNet=x=>(x>0?'+':'')+postYen(x);
const postPct=x=>x.stake?((x.payout+x.refund)/x.stake*100).toFixed(1)+'%':'―';
const postColor=x=>x>0?'post-pos':x<0?'post-neg':'';
function postSummary(date){
 const d=postData();if(!d||date!==d.date)return '';
 const p=d.summary['暫定推奨'],n=d.rows.length,c=d.rows.filter(r=>r.plans.length).length;
 const tr=(name,x)=>'<tr><th>'+esc(name)+'</th><td>'+x.hitRaces+'/'+x.races+'</td><td>'+postYen(x.stake)+'</td><td>'+postYen(x.payout+x.refund)+'</td><td class="'+postColor(x.net)+'">'+postNet(x.net)+'</td><td>'+postPct(x)+'</td></tr>';
 return card('12/19 全場・参考買い目収支','<div class=post-kpis><div><small>暫定推奨 収支</small><strong class="'+postColor(p.net)+'">'+postNet(p.net)+'</strong></div><div><small>回収率</small><strong>'+postPct(p)+'</strong></div></div><div class=post-kpis><div><small>仮想購入</small><b>'+postYen(p.stake)+'</b></div><div><small>払戻・返還</small><b>'+postYen(p.payout+p.refund)+'</b></div><div><small>的中レース</small><b>'+p.hitRaces+'/'+p.races+'R</b></div></div><p class=post-note>結果 '+n+'R・暫定推奨 '+p.races+'R・推奨保留 '+(n-p.races)+'R。各1点100円。実購入ではなく、発走前Git版からの事後再現（配信時刻未確認）。</p><h4>4分類別（各'+c+'R・独立比較）</h4><div class=post-scroll><table class=post-table><thead><tr><th>分類</th><th>的中R</th><th>購入</th><th>払戻</th><th>収支</th><th>回収率</th></tr></thead><tbody>'+Object.entries(d.summary).filter(([k])=>k!=='暫定推奨').map(([k,x])=>tr(k,x)).join('')+'</tbody></table></div><p class=post-note>新馬は参考比較のみ。一撃は初期フォーメーションのみ、切替方式は合算しない。公式独立検証とは別枠。</p>');
}
function postRacePanel(r){
 const d=postRace(r);if(!d)return '';
 const p=d.plans.find(p=>p.name===d.trial?.display),top3=d.top3.map(a=>a.join(' → ')).join(' / ');
 const line=t=>'<div class="post-ticket'+(t.payout?' post-hit':'')+'"><span>'+esc(t.type)+' '+esc(t.nums.join(['馬単','三連単'].includes(t.type)?'→':'−'))+'</span><b>'+ (t.refund?'返還 '+postYen(t.refund):t.payout?'的中 '+postYen(t.payout):'不的中')+'</b></div>';
 const panel=x=>'<details class="bp-plan post-settlement"'+(p===x?' open':'')+'><summary><span class=bp-name>'+esc(x.name)+(p===x?'（暫定推奨）':'')+'</span><b class="'+postColor(x.net)+'">'+postNet(x.net)+'</b></summary><div class=bp-body><div class=post-kpis><div><small>購入 '+x.points+'点</small><b>'+postYen(x.stake)+'</b></div><div><small>払戻・返還</small><b>'+postYen(x.payout+x.refund)+'</b></div><div><small>回収率</small><b>'+postPct(x)+'</b></div></div>'+x.tickets.map(line).join('')+'</div></details>';
 const content='<div class=post-racehead><b>確定着順（上位3頭） '+esc(top3||'―')+'</b><span>'+(p?'暫定推奨：'+esc(p.name):'暫定推奨なし・保留')+'</span></div>'+(p?'<div class=post-kpis><div><small>収支</small><strong class="'+postColor(p.net)+'">'+postNet(p.net)+'</strong></div><div><small>回収率</small><strong>'+postPct(p)+'</strong></div></div>':'')+(d.refund.length?'<p class=post-note>取消・除外：'+esc(d.refund.join('・'))+'番</p>':'')+(d.plans.length?d.plans.map(panel).join(''):'<p class=post-note>発走前候補の整合保留のため収支集計対象外。</p>')+'<p class=post-note>再現元：<a target="_blank" rel="noopener" href="https://github.com/keibara/weekend-check-king-keiba/commit/'+esc(d.ref)+'">'+esc(d.ref.slice(0,8))+'</a>｜<a target="_blank" rel="noopener" href="'+esc(d.source)+'">JRA確定払戻</a></p>';
 return card('レース別 参考収支',content);
}
