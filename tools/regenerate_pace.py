#!/usr/bin/env python3
"""展開予測 paceData の毎週共通生成（表示専用・無配点）。

通常戦のみ。直近3実走（h.runs、actualOrder 1..3）を TARGET平地原票と
馬ID×過去走RXで接続し、同芝ダ・異常コード0/7 の通過順1..4 から
序盤参考/3角/4角位置（(順位-1)/(頭数-1)、3:2:1有効重み平均）を算出。
逃げ/先行頻度から E/F、観測率70%以上で参考ペース、未満はHOLD（観測ありは薄色暫定ペース併記、観測ゼロは推定しない）。
直線伸び＝上がり順位百分位70%＋今回I1a相対順位30%（80/65/50→矢印3/2/1）。
新馬・障害はHOLD（対象外）。欠測を旧計算で補完しない。

使い方:
  python3 tools/regenerate_pace.py --repo <repo> --history <TARGET平地原票v2.csv> [--check]
--check は書き込まず、現行 paceData との一致と件数を検証する。
"""
import argparse, csv, json, pathlib, sys
from collections import Counter

def num(x):
    try: return int(x)
    except Exception: return None

def pace_code(e, f):
    return 'H' if e >= 2 and f >= .4 else 'MH' if e >= 2 or f >= .4 else \
           'S' if e < 1 and f < .25 else 'SM' if e < 1 or f < .25 else 'M'

def avg(pairs):
    return sum(a*w for a, w in pairs)/sum(w for a, w in pairs) if pairs else None

def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('--repo', required=True)
    ap.add_argument('--history', required=True)
    ap.add_argument('--check', action='store_true')
    a = ap.parse_args()
    repo = pathlib.Path(a.repo)
    src = (repo/'current_week_data.js').read_text(encoding='utf-8')
    data = json.loads(src[src.index('{'):src.rindex('}')+1])
    hist = {}
    with open(a.history, encoding='cp932', newline='') as fh:
        for row in csv.DictReader(fh):
            hist[row['レースID']] = row
    stats = Counter(); known = [0, 0, 0]; arrows = 0
    for r in data['races']:
        if r['raceType'] != 'regular':
            continue  # 新馬・障害は既存HOLDを維持
        surface = '芝' if r['track'].startswith('芝') else 'ダ'
        abilities = sorted((h['scores'][0] for h in r['horses'] if h['scores'][0] is not None),
                           reverse=True)
        horses = []; style_all = []
        for h in r['horses']:
            st = [[], [], []]; style = []; agari = []
            for run in h.get('runs', []):
                q = hist.get(run['runId'])
                if not q: continue
                if ('UX20' + q['血統登録番号'][2:]) != h['horseId']: continue
                if q['異常コード'] not in ('0', '7') or q['芝・ダ'] != surface: continue
                n = num(q['頭数'])
                if n is None or n <= 1: continue
                vals = []
                for j in range(1, 5):
                    x = num(q['通過順'+str(j)])
                    vals.append((x-1)/(n-1) if x is not None and 1 <= x <= n else None)
                w = [3, 2, 1][run['actualOrder']-1]
                first = next((x for x in vals if x is not None), None)
                for j, x in enumerate([first, vals[2], vals[3]]):
                    if x is not None: st[j].append((x, w))
                if first is not None: style.append((first, w))
                ar = run.get('上がり順位'); rn = run.get('頭数')
                if isinstance(ar, (int, float)) and isinstance(rn, (int, float)) and rn > 1:
                    agari.append(((rn-ar)/(rn-1)*100, w))
            pos = [{'mean': avg(st[j]), 'samples': len(st[j])} for j in range(3)]
            for j in range(3):
                if pos[j]['mean'] is not None: known[j] += 1
            esc = avg([(float(x == 0), w) for x, w in style])
            front = avg([(float(x <= .25), w) for x, w in style])
            style_all.append((esc, front))
            stretch = None; arw = 0
            ability = h['scores'][0]
            if agari and ability is not None and len(abilities) > 1:
                rank = abilities.index(ability) + 1
                pct = (len(abilities)-rank)/(len(abilities)-1)*100
                stretch = round(0.7*avg(agari) + 0.3*pct, 2)
                arw = 3 if stretch >= 80 else 2 if stretch >= 65 else 1 if stretch >= 50 else 0
            arrows += bool(arw)
            horses.append({'id': h['horseId'], 'slot': h['slot'], 'pos': pos,
                           'stretch': stretch, 'stretchSamples': len(agari), 'arrows': arw})
        n = len(horses); k = sum(e is not None for e, f in style_all)
        lo_e = sum(e for e, f in style_all if e is not None)
        lo_f = sum(f for e, f in style_all if f is not None)/n if n else 0
        hi_e = lo_e + n - k; hi_f = lo_f + (n-k)/n if n else 0
        est_e = lo_e*n/k if k else None
        est_f = sum(f for e, f in style_all if f is not None)/k if k else None
        cov = k/n if n else 0
        provisional = pace_code(est_e, est_f) if k else None
        if k and cov >= .7:
            code = provisional; reason = ''
        else:
            code = 'HOLD'; reason = '観測率70%未満のため参考ペース保留' if k else '観測データなしのため参考ペース保留'
        possible = list(dict.fromkeys([pace_code(lo_e, lo_f), pace_code(hi_e, hi_f)]))
        stats[code] += 1
        r['paceData'] = {'code': code, 'reason': reason,
                         'e': [est_e] if est_e is not None else None,
                         'f': [est_f] if est_f is not None else None,
                         'possible': possible, 'coverage': cov, 'k': k, 'n': n,
                         'provisional': provisional if code == 'HOLD' else None,
                         'horses': horses, 'version': '展開予測v3 2026-12-26 観測率70%'}
    print(json.dumps({'codes': dict(stats), 'known': known, 'arrows': arrows},
                     ensure_ascii=False))
    if a.check:
        old = json.loads(src[src.index('{'):src.rindex('}')+1])
        def close(x, y):
            if isinstance(x, float) and isinstance(y, float): return abs(x-y) < 1e-12
            if isinstance(x, dict) and isinstance(y, dict):
                return x.keys() == y.keys() and all(close(x[k], y[k]) for k in x)
            if isinstance(x, list) and isinstance(y, list):
                return len(x) == len(y) and all(close(u, v) for u, v in zip(x, y))
            return x == y
        diff = []
        for ro, rn in zip(old['races'], data['races']):
            if not close(ro.get('paceData'), rn.get('paceData')):
                diff.append(ro['rx'])
        print('paceData diff races:', len(diff), diff[:10])
        return 0
    out = 'const CURRENT_WEEK=' + json.dumps(data, ensure_ascii=False, separators=(',', ':')) + ';\n'
    (repo/'current_week_data.js').write_text(out, encoding='utf-8')
    print('written current_week_data.js')
    return 0

if __name__ == '__main__':
    sys.exit(main())
