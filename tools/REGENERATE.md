# 毎週再生成手順（UI・計算・データ分離）

- UI: index.html / ui.js / current_week_adapter.js（原則固定）
- 計算: tools/regenerate_condition.py（条件12項目個別判定・C1・運用総合・順位/印/信頼度/波乱度/買い目順位）
- データ: current_week_data.js（共通CURRENTから生成した今週分のみ差し替え）

## 生成順序（固定）
共通CURRENT → 出走キー照合 → 原票接続（TARGET平地原票・確定枠差分）
→ 12項目個別判定（Q3コース/Q6騎手/Q8斤量/Q9間隔/Q10枠は本人実績で再判定）
→ 能力・条件・回顧・バッジ → 運用総合・順位・印・信頼度・波乱度・買い目

## 実行
python3 tools/regenerate_condition.py \
  --repo <repo> --work <作業dir> \
  --entries <CURRENT current_week_entries.csv> \
  --history <TARGET平地原票v2.csv> \
  --frame-delta <確定枠 frame_condition_delta.csv>

出力: current_week_data.js 更新、condition_571x12.csv（571頭×12項目の状態・原点・根拠）、
build_stats.json。旧データは作業dirにバックアップ。配点は条件仕様v1.1（C1上限+5/下限-3、
運用換算×0.75（2026-12-26/27限り、旧×0.25撤廃）、調教参考点は条件内に一度だけ）。HOLDは保（0）表示・計算0、
確認済み中立0と区別。枠順等の更新時は依存評価を再計算し旧HOLD理由を持ち越さない。
当日は馬場・市場のみ登録して再計算・発走前固定する。

## 最終統合v3（2026-12-25 23:41責任者決定）
- 運用総合=能力I1a＋条件C1原点×0.75（当該週限り）＋回顧（前走のみ100%/2走66.67:33.33/3走60:30:10、追加倍率なし）＋市場（最大+1）。
- 総合再生成は tools/regenerate_total.py（出走集合・開催日・版をCURRENTデータから動的導出、頭数ハードコードなし）。
- 当日: applyTrackUpdate（馬場適性点反映）/applyMarketUpdate（時刻・集合・取消・出典ゲート）/applyFrameUpdate/applyNewcomerUpdate/applyResultUpdate。
- 発走前固定は tools/freeze_prestart.py でレース別JSON＋SHAを共通Driveへ保存。

## 展開予測 paceData（2026-12-26接続漏れ修正）
- 生成: tools/regenerate_pace.py --repo <repo> --history <TARGET平地原票v2.csv>
  通常戦のみ再生成（新馬・障害HOLD維持）。--checkで現行paceDataとの一致検証。
- 表示: pace_render.js paceFor(r) が r.paceData を正として参照。欠測時は明示HOLD、
  旧計算（PACE_TRIAL.analyze）へ戻さない。無配点・参考表示のみ。
- 観測率基準70%以上（2026-12-26 02:09 JST たかし承認、80%から変更）。
  70%未満はHOLD維持、観測データがある場合のみ薄色で暫定ペース・観測率・
  可能範囲を併記。観測ゼロは推定しない。
- 検証基準（12/26・27）: 参考ペース35R（S14 SM9 M7 MH4 H1）・HOLD3R、
  序盤/3角/4角位置511頭、直線伸び矢印325頭。
