// Reference only. Never changes scores, marks, rankings or the official calculation.
function abilityPreview(r) {
 const data=ABILITY_PREVIEW_DATA[r.id];
 if(!data)return '';
 const items=r.horses.map(h=>({h,v:data[h.horseId]}));
 const scored=items.filter(x=>Number.isFinite(x.v?.score));
 const held=items.filter(x=>!Number.isFinite(x.v?.score));
 scored.sort((a,b)=>b.v.score-a.v.score||a.h.slot-b.h.slot);
 const body=[...scored,...held].map(({h,v},i)=>'<tr><td>'+ (Number.isFinite(v?.score)?i+1:'―')+'</td><td>'+esc(h.no??h.slot)+'　'+esc(h.name)+'</td><td><b>'+ (Number.isFinite(v?.score)?v.score.toFixed(2):'保留')+'</b></td><td>'+ (Number.isFinite(v?.score)?v.n+'走 / 基準 '+v.base+' / 加重平均 '+v.mean.toFixed(2)+' / 転向 '+(v.transfer||0):esc(v?.hold??'未確認'))+'</td></tr>').join('');
 return '<details open class="ability-preview" style="margin:12px 0;padding:12px;border:1px solid #b8c9dc;border-radius:10px;background:#f1f6fc;color:#20344d"><summary style="cursor:pointer;font-weight:700">能力参考試算　'+scored.length+' / '+items.length+'頭</summary><p style="font-size:.85rem">既存戦績指数を用いた I1a 式の仮計算です。直近3実走 3:2:1、基準へ0.5圧縮。指数の正式な補正履歴・代用区分は未確認で、全走を通常重みとして仮定しています。TARGETと馬・レースID、日付、通常走を照合できた範囲のみ表示。正式能力・総合順位・印には反映しません。</p><div style="overflow:auto"><table style="border-collapse:collapse;width:100%;font-size:.85rem;text-align:left"><thead><tr><th>参考順</th><th>馬</th><th>参考能力</th><th>内訳</th></tr></thead><tbody>'+body+'</tbody></table></div></details>';
}
