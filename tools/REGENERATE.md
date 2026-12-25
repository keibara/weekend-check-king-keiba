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
運用換算×0.25、調教参考点は条件内に一度だけ）。HOLDは保（0）表示・計算0、
確認済み中立0と区別。枠順等の更新時は依存評価を再計算し旧HOLD理由を持ち越さない。
当日は馬場・市場のみ登録して再計算・発走前固定する。
