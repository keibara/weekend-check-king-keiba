#!/usr/bin/env python3
"""今週最終修正・恒久接続（2026-12-25夜）。
共通CURRENT v1.6起点。既存データ＋承認済み条件仕様v1.1（Q3/Q6/Q8/Q9/Q10・C1）で
571頭×12項目を個別再判定し、運用総合・順位・印・信頼度・波乱度・買い目順位を再生成。
配点変更なし。根拠はTARGET平地原票v2（中央平地2021-01-05〜2026-12-20）の本人実績、
土曜枠はframe_condition_delta_295、血統コース補助69・暫定バッジ489件は維持。
生成順序固定: CURRENT→出走キー照合→原票接続→12項目個別判定→能力/条件/回顧/バッジ
→運用総合・各表示。来週は入力差し替えで再実行可能（--data/--entries/--history）。
"""
import csv, json, hashlib, collections, pathlib, datetime, argparse, shutil

ap = argparse.ArgumentParser()
ROOT = pathlib.Path.home() / 'workspace/keiba'
ap.add_argument('--repo', default=str(ROOT / 'publish_20261225/repo'))
ap.add_argument('--work', default=str(ROOT / 'final_fix_20261225'))
ap.add_argument('--entries', default=str(ROOT / 'final_20261225/master/current_week_entries.csv'))
ap.add_argument('--history', default=str(ROOT / 'course_stats_target_20261223/input_v2/target_flat_20210105_20261220_v2.csv'))
ap.add_argument('--frame-delta', default=str(ROOT / 'final_fix_20261225/src/frame_condition_delta_295.csv'))
args = ap.parse_args()
repo, work = pathlib.Path(args.repo), pathlib.Path(args.work)
work.mkdir(parents=True, exist_ok=True)

def sha_bytes(b): return hashlib.sha256(b).hexdigest()
src = (repo / 'current_week_data.js').read_text(encoding='utf-8')
data = json.loads(src[src.index('{'):src.rindex('}') + 1])
backup = work / 'backup_b63eaf8_current_week_data.js'
if not backup.exists():
    backup.write_text(src, encoding='utf-8')

entries = {r['entry_key']: r for r in csv.DictReader(open(args.entries, encoding='utf-8-sig'))}
frame_delta = {r['entry_key']: r for r in csv.DictReader(open(args.frame_delta, encoding='utf-8-sig'))}

# --- TARGET平地原票: 本人履歴＋コース枠統計 ---
def norm_ux(ux):
    ux = ux.strip()
    return 'UX20' + ux[2:] if len(ux) == 10 and ux.startswith('UX') else ux
def frame_of(heads, no):
    if heads <= 8: return no
    base, rem = divmod(heads, 8); acc = 0
    for fr in range(1, 9):
        size = base + (1 if fr > 8 - rem else 0); acc += size
        if no <= acc: return fr
    return 8
hist = collections.defaultdict(list)
course_frame = collections.defaultdict(lambda: [0, 0])  # (venue,surf,dist,frame)->[n,top3]
course_all = collections.defaultdict(lambda: [0, 0])
with open(args.history, encoding='cp932', errors='replace', newline='') as fh:
    for row in csv.DictReader(fh):
        if row['異常コード'].strip() != '0':
            continue
        try: fin = int(row['確定着順'])
        except ValueError: continue
        ux = norm_ux(row['血統登録番号'])
        if ux: hist[ux].append(row)
        surf = 'ダート' if row['芝・ダ'] == 'ダ' else '芝'
        try:
            heads, no, dist = int(row['頭数']), int(row['馬番']), int(row['距離'])
        except ValueError: continue
        key = (row['場所'], surf, dist)
        course_all[key][0] += 1; course_all[key][1] += fin <= 3
        fk = key + (frame_of(heads, no),)
        course_frame[fk][0] += 1; course_frame[fk][1] += fin <= 3

def fin(row): return int(row['確定着順'])
def stats(rows):
    n = len(rows); t = sum(1 for x in rows if fin(x) <= 3)
    return n, t, (t / n if n else None)
def pct(r): return '—' if r is None else f'{r*100:.1f}%'
def rdate(row): return datetime.date(2000 + int(row['年']), int(row['月']), int(row['日']))
SURF = {'ダート': 'ダ', '芝': '芝'}

stats_cnt = collections.Counter()
rows_out = []

def judge_q6(e, h):
    same = [x for x in h if x['騎手コード'].strip() == e['jockey_code']]
    other = [x for x in h if x['騎手コード'].strip() != e['jockey_code']]
    n, t, r = stats(same); on, ot, orr = stats(other)
    fact = f"今回騎手{e['jockey_name']}（{e['jockey_code']}）との中央平地コンビ{n}走{t}回3着内（{pct(r)}）、他騎手{on}走{ot}回（{pct(orr)}）"
    if n >= 5 and r >= 0.40 and (orr is None or r - orr >= 0.20):
        return 1.0, '騎手相性（強）', fact + '。複数実走で明確な相性のためQ6強加点raw+1。'
    if n >= 3 and r >= 1/3 and (orr is None or r - orr >= 0.10):
        return 0.5, '騎手相性（中）', fact + '。条件との相性が見込めるためQ6中加点raw+0.5。'
    if n >= 3:
        return 0.0, '中立0_確認済み', fact + '。標本内で明確な相性根拠なしを確認、加点なし（確認済み中立0）。'
    return None, 'HOLD_標本不足', fact + f'。コンビ{n}走では相性の独立根拠を認定できず保留（乗替・継続だけでは加点しない）。'

def judge_q8(e, h):
    w = float(e['weight'])
    same = [x for x in h if abs(float(x['斤量']) - w) <= 1.0]
    lighter = [x for x in h if float(x['斤量']) < w - 1.0]
    heavier = [x for x in h if float(x['斤量']) > w + 1.0]
    n, t, r = stats(same); ln, lt, lr = stats(lighter); hn, ht, hr = stats(heavier)
    prev = max(h, key=rdate) if h else None
    prev_w = float(prev['斤量']) if prev else None
    diff = (w - prev_w) if prev_w is not None else None
    diff_s = f'{diff:+.1f}' if diff is not None else '—'
    fact = (f"今回{w}kg（前走{prev_w}kg、差{diff_s}kg）。同斤量帯±1kg{n}走{t}回3着内（{pct(r)}）、"
            f"軽い斤量{ln}走{lt}回（{pct(lr)}）、重い斤量{hn}走{ht}回（{pct(hr)}）")
    if n >= 5 and r >= 0.40 and (lr is None or r - lr >= 0.20):
        return 0.5, '斤量適性（強）', fact + '。同斤量帯で明確な好走傾向のためQ8強加点raw+0.5。'
    if n >= 3 and r >= 1/3 and (lr is None or r - lr >= 0.10):
        return 0.25, '斤量適性（中）', fact + '。同斤量帯の好走傾向が見込めるためQ8中加点raw+0.25。'
    if diff is not None and diff >= 2.0 and n >= 3 and r <= 0.10 and lr is not None and lr >= 0.30:
        return -0.5, '斤量負担（強）', fact + '。増量かつ同斤量帯で凡走、軽量時好走のためQ8強減点raw-0.5。'
    if diff is not None and diff >= 2.0 and n >= 3 and r <= 0.10 and lr is not None and lr >= 0.20:
        return -0.25, '斤量負担（中）', fact + '。増量と同斤量帯の不振から負担が見込まれるためQ8中減点raw-0.25。'
    if n >= 3:
        return 0.0, '中立0_確認済み', fact + '。標本内で明確な好転・負担根拠なしを確認（確認済み中立0、増減だけでは判定しない）。'
    return None, 'HOLD_標本不足', fact + f'。同斤量帯{n}走では個馬の斤量適性を認定できず保留。'

def interval_group(days):
    return '短間隔（35日以内）' if days <= 35 else '中間隔（36〜83日）' if days <= 83 else '休み明け（84日以上）'
def judge_q9(e, h):
    hs = sorted(h, key=rdate)
    cur = datetime.date(int(e['date'][:4]), int(e['date'][4:6]), int(e['date'][6:]))
    if not hs:
        return None, 'HOLD_履歴不足', '中央平地原票に前走履歴がなく間隔を判定できないため保留。'
    days = (cur - rdate(hs[-1])).days; grp = interval_group(days)
    past = [(interval_group((rdate(b) - rdate(a)).days), b) for a, b in zip(hs, hs[1:])]
    same = [b for g, b in past if g == grp]; other = [b for g, b in past if g != grp]
    n, t, r = stats(same); on, ot, orr = stats(other)
    fact = f"今回間隔{days}日（{grp}）。同間隔帯の次走{n}走{t}回3着内（{pct(r)}）、他間隔帯{on}走{ot}回（{pct(orr)}）"
    if n >= 4 and r >= 0.40 and (orr is None or r - orr >= 0.20):
        return 0.5, '間隔適性（強）', fact + '。得意パターンが明確なためQ9強加点raw+0.5（調教点とは別根拠）。'
    if n >= 3 and r >= 1/3 and (orr is None or r - orr >= 0.10):
        return 0.25, '間隔適性（中）', fact + '。好転が見込めるためQ9中加点raw+0.25。'
    if n >= 4 and r == 0 and orr is not None and orr >= 0.30:
        return -0.5, '間隔不適（強）', fact + '。同間隔帯で明確な不振のためQ9強減点raw-0.5。'
    if n >= 3 and r <= 0.10 and orr is not None and orr - r >= 0.20:
        return -0.25, '間隔不適（中）', fact + '。休み明け不安・疲労等の具体的根拠としてQ9中減点raw-0.25。'
    if n >= 3:
        return 0.0, '中立0_確認済み', fact + '。標本内で明確な得意・不適パターンなしを確認（確認済み中立0、日数だけで判定しない）。'
    return None, 'HOLD_標本不足', fact + f'。同間隔帯{n}走では個馬パターンを認定できず保留。'

def judge_q3(e, h, existing):
    if existing['raw'] is not None:
        return existing['raw'], existing['state'], existing['evidence']  # 血統補助69・参考候補4を維持
    surf = SURF[e['surface']]; dist = int(e['distance'])
    same = [x for x in h if x['場所'] == e['venue'] and x['芝・ダ'] == surf and int(x['距離']) == dist]
    sim = [x for x in h if x['場所'] == e['venue'] and x['芝・ダ'] == surf and 0 < abs(int(x['距離']) - dist) <= 200]
    other = [x for x in h if not (x['場所'] == e['venue'] and x['芝・ダ'] == surf and abs(int(x['距離']) - dist) <= 200)]
    n, t, r = stats(same); sn, st, sr = stats(sim); on, ot, orr = stats(other)
    course_key = f"{e['venue']}|{e['surface']}|{dist}"
    inner = 'ダート通常コースで内外区分なし' if e['surface'] == 'ダート' else '候補コース1種類（内外区分は当該コースで確定）'
    fact = (f"コース{course_key}（{inner}）。本人同コース{n}走{t}回3着内（{pct(r)}）、"
            f"同場同芝ダ近接距離{sn}走{st}回（{pct(sr)}）、他条件{on}走{ot}回（{pct(orr)}）")
    if n >= 5 and r >= 0.50 and (orr is None or r - orr >= 0.25):
        return 1.5, 'コース適性（強）', fact + '。同一コースで明確な適性のためQ3強加点raw+1.5。'
    if n >= 3 and r >= 0.40 and (orr is None or r - orr >= 0.15):
        return 0.75, 'コース適性（中）', fact + '。同一コースの適性が見込めるためQ3中加点raw+0.75。'
    if n < 3 and sn >= 5 and sr >= 0.50 and (orr is None or sr - orr >= 0.25):
        return 0.75, '類似コース適性（中）', fact + '。類似コース推測のため原則半点まで、Q3中加点raw+0.75。'
    if n >= 5 and r == 0 and orr is not None and orr >= 0.30:
        return -1.0, 'コース不適（強）', fact + '。同一コースで明確な不振のためQ3強減点raw-1。'
    if n >= 3 and r <= 0.10 and orr is not None and orr - r >= 0.20:
        return -0.5, 'コース不適（中）', fact + '。具体的な不適性根拠としてQ3中減点raw-0.5。'
    if n >= 3:
        return 0.0, '中立0_確認済み', fact + '。同一コース標本内で明確な適性・不適性なしを確認（確認済み中立0）。'
    return None, 'HOLD_標本不足', fact + f'。同コース{n}走・類似{sn}走では適性を認定できず保留（内外未確定を理由にしない）。'

def judge_q10(e, h, horse, existing):
    if existing['raw'] is not None:
        return existing['raw'], existing['state'], existing['evidence']  # 枠恩恵4頭維持
    if horse.get('frame') is None:
        return None, 'HOLD_枠未確定', '枠順未発表（日曜確定差分待ち）。枠確定後にコース枠統計・本人同枠実績で再判定する。'
    fr = int(horse['frame']); no = horse.get('no')
    fd = frame_delta.get(e['entry_key'])
    if fd:
        cstats = json.loads(fd['course_frame_stats']) if fd['course_frame_stats'] else []
        cs = cstats[0] if cstats else {}
        fact = (f"{fr}枠{no}番確定。同コース{fr}枠複勝率{cs.get('複勝率%(実出走分母)','—')}%"
                f"（{cs.get('実出走数','—')}走）、本人同コース同枠{fd['same_frame_top3']}/{fd['same_frame_n']}複勝・"
                f"他枠{fd['other_frame_top3']}/{fd['other_frame_n']}複勝")
        return None, fd['state'], fact + '。' + fd['reason']
    # 有馬記念等、土曜差分表外の確定枠: 原票から枠統計・本人同枠を接続
    surf = SURF[e['surface']]; dist = int(e['distance'])
    cn, ct = course_frame[(e['venue'], e['surface'], dist, fr)]
    an, at = course_all[(e['venue'], e['surface'], dist)]
    same_course = [x for x in h if x['場所'] == e['venue'] and x['芝・ダ'] == surf and int(x['距離']) == dist]
    def pframe(x):
        try: return frame_of(int(x['頭数']), int(x['馬番']))
        except ValueError: return None
    same = [x for x in same_course if pframe(x) == fr]; other = [x for x in same_course if pframe(x) != fr]
    n, t, r = stats(same); on, ot, orr = stats(other)
    fact = (f"{fr}枠{no}番確定。同コース{fr}枠複勝率{pct(ct/cn if cn else None)}（{cn}走、コース平均{pct(at/an if an else None)}）、"
            f"本人同コース同枠{t}/{n}複勝・他枠{ot}/{on}複勝（過去枠は頭数・馬番から再構成、取消ずれ未確認）")
    return None, 'HOLD_個馬枠恩恵の独立根拠未認定', fact + '。枠・参考統計・再構成実績は接続。初角距離、位置取り/揉まれ対応等の具体的根拠、他軸との非重複を未認定。枠のみ自動採点しない。'

marks = ['◎', '○', '▲', '△', '△']  # 印上限5
for race in data['races']:
    if race['raceType'] != 'regular':
        continue
    for horse in race['horses']:
        e = entries[horse['entryKey']]
        h = hist.get(e['ux'], [])
        op = horse['op']; items = {x['item']: x for x in op['conditionItems']}
        judged = {
            'コース': judge_q3(e, h, items['コース']),
            '騎手': judge_q6(e, h),
            '斤量': judge_q8(e, h),
            '出走間隔': judge_q9(e, h),
            '枠順': judge_q10(e, h, horse, items['枠順']),
        }
        for item, (raw, state, evidence) in judged.items():
            items[item]['raw'] = raw; items[item]['state'] = state; items[item]['evidence'] = evidence
            stats_cnt[f'{item}|{state}|{raw}'] += 1
        # 条件再計算: 内訳raw合計→C1 clamp→運用換算×0.75（2026-12-26/27限り、旧×0.25撤廃）。調教参考点は項目内に一度だけ。
        raws = [float(x['raw']) for x in op['conditionItems'] if x['raw'] is not None]
        judged_any = any(x['raw'] is not None for x in op['conditionItems'])
        if judged_any:
            op['conditionRaw'] = round(max(-3.0, min(5.0, sum(raws))), 4)
            horse['scores'][1] = round(op['conditionRaw'] * 0.75, 4)
            op['conditionHoldZero'] = False
        else:
            op['conditionRaw'] = None; horse['scores'][1] = 0; op['conditionHoldZero'] = True
        a, c, rv = horse['scores'][0], horse['scores'][1], horse['scores'][2]
        horse['scores'][4] = round(a + c + (rv or 0), 4) if a is not None else None
        op['preMarketTotal'] = horse['scores'][4]
        for x in op['conditionItems']:
            rows_out.append({
                'date': race['date'], 'venue': race['venue'], 'race_no': race['no'],
                'entry_key': horse['entryKey'], 'horse_id': horse['horseId'], 'horse_name': horse['name'],
                'frame': horse.get('frame'), 'horse_no': horse.get('no'), 'item': x['item'],
                'state': x['state'], 'raw': x['raw'],
                'display': '保（0）' if x['raw'] is None and str(x['state']).startswith('HOLD') else x['raw'],
                'evidence': x['evidence'],
                'condition_raw_c1': op['conditionRaw'], 'condition_operation': horse['scores'][1],
                'total_premarket': horse['scores'][4],
            })

# 順位・印・信頼度・波乱度・買い目順位リスト再生成（既存式・上限はui側新方式）
for race in data['races']:
    if race['raceType'] != 'regular':
        race['opReference'] = None
        for horse in race['horses']:
            horse['mark'] = '―'; horse['op']['preMarketRank'] = None
        continue
    ranked = sorted([x for x in race['horses'] if x['scores'][4] is not None and not x.get('status')],
                    key=lambda x: (-x['scores'][4], x['slot']))
    for i, horse in enumerate(ranked):
        horse['op']['preMarketRank'] = i + 1
        horse['mark'] = marks[i] if i < len(marks) else '―'
    for horse in race['horses']:
        if horse not in ranked:
            horse['mark'] = '―'; horse['op']['preMarketRank'] = None
    totals = [x['scores'][4] for x in ranked]
    gap = totals[0] - totals[1]; top4 = totals[0] - totals[min(3, len(totals) - 1)]
    spread = totals[0] - totals[-1]; cov = len(ranked) / len(race['horses'])
    trust = round(100 * cov * (0.25 + 0.75 * gap / (gap + 5)), 1)
    upset = round(100 * (0.4 * 5 / (5 + gap) + 0.4 * 10 / (10 + top4) + 0.2 * 20 / (20 + spread)), 1)
    flames = 1 if upset < 55 else 2 if upset < 65 else 3 if upset < 75 else 4 if upset < 85 else 5
    race['opReference'] = {'new': False, 'coverage': round(cov, 4), 'ranked': len(ranked),
        'field': len(race['horses']), 'trust': trust, 'upset': upset,
        'stars': min(5, max(1, int(trust // 20) + 1)), 'flames': flames, 'absoluteFlames': flames,
        'gap': round(gap, 4), 'top4spread': round(top4, 4),
        'order': [x['horseId'] for x in ranked],
        'roster': sorted(x['horseId'] for x in race['horses']),
        'sourceScores': {x['horseId']: x['scores'][4] for x in race['horses']},
        'newHorses': {},
        'basis': '市場前運用総合（能力＋条件＋回顧、保留は保（0）で0計算、条件12項目個別判定・血統コース補助・枠配点反映）による運用順位。市場保留。正式認定値ではない'}

reg = [(r, h) for r in data['races'] if r['raceType'] == 'regular' for h in r['horses']]
assert len(rows_out) == len(reg) * 12  # 頭数はCURRENT出走集合から動的導出
sat = [(r, h) for r, h in reg if r['date'] == min(x['date'] for x in data['races'])]
sat_stale = sum(1 for r, h in sat for x in h['op']['conditionItems'] if '枠未発表' in (x['evidence'] or ''))
assert sat_stale == 0, sat_stale
# 算術一致・調教一度だけ・バッジ・血統補助
for r, h in reg:
    op = h['op']
    raws = [float(x['raw']) for x in op['conditionItems'] if x['raw'] is not None]
    if raws:
        assert abs(op['conditionRaw'] - max(-3.0, min(5.0, sum(raws)))) < 1e-4
        assert abs(h['scores'][1] - op['conditionRaw'] * 0.75) < 1e-4
    train = [x for x in op['conditionItems'] if x['item'] == '調教']
    assert len(train) == 1
    if op.get('training') is not None:
        assert train[0]['raw'] == op['training']
    if h['scores'][0] is not None:
        assert abs(h['scores'][4] - (h['scores'][0] + h['scores'][1] + (h['scores'][2] or 0))) < 0.001
badge_horses = sum(1 for r, h in reg if (h.get('featureBadges') or []) or (h.get('provisionalBadges') or []))
badge_count = sum(len(h.get('featureBadges') or []) + len(h.get('provisionalBadges') or []) for r, h in reg)
pedigree = sum(1 for r, h in reg for x in h['op']['conditionItems'] if str(x['state']).startswith('血統コース補助'))
stats_cnt['badge_horses'] = badge_horses; stats_cnt['badge_count'] = badge_count
stats_cnt['pedigree_course_aux'] = pedigree
stats_cnt['condition_hold0'] = sum(1 for r, h in reg if h['op']['conditionHoldZero'])
stats_cnt['sat_frame_stale'] = sat_stale
stats_cnt['marks'] = sum(1 for r, h in reg if h['mark'] != '―')
# ID不一致
mismatch = 0
for race in data['races']:
    if race['raceType'] != 'regular': continue
    q = race['opReference']; ids = {x['horseId'] for x in race['horses']}
    if set(q['order']) - ids or set(q['roster']) != ids or set(q['sourceScores']) != ids: mismatch += 1
stats_cnt['id_mismatch_races'] = mismatch
assert mismatch == 0

data['version'] = 'CURRENT v1.6 市場前版・条件12項目個別判定（2026-12-25夜・最終修正）'
data['conditionFixSavedAt'] = '2026-12-25 23:25 JST以降・条件接続最終修正'
out = 'const CURRENT_WEEK=' + json.dumps(data, ensure_ascii=False, separators=(',', ':')) + ';\n'
(repo / 'current_week_data.js').write_text(out, encoding='utf-8')
with open(work / 'condition_571x12.csv', 'w', encoding='utf-8', newline='') as fh:
    w = csv.DictWriter(fh, fieldnames=list(rows_out[0].keys())); w.writeheader(); w.writerows(rows_out)
summary = dict(stats_cnt)
summary['data_js_sha256'] = sha_bytes(out.encode())
summary['backup_sha256'] = sha_bytes(backup.read_bytes())
(work / 'build_stats.json').write_text(json.dumps(summary, ensure_ascii=False, indent=1), encoding='utf-8')
print(json.dumps(summary, ensure_ascii=False, indent=1))
