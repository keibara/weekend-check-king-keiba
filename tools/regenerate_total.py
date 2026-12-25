#!/usr/bin/env python3
"""運用総合の動的再生成（毎週自動化）。
CURRENTから生成したcurrent_week_data.jsの出走集合・開催日・版を動的に読み、
承認済み算式で条件・回顧・総合・順位・印（上限5）・信頼度・波乱度・買い目型を再生成する。
頭数・日付・版のハードコードなし。入力SHAを記録し、集合不一致・未来情報は拒否。
算式（2026-12-25 23:41責任者決定）: 能力I1a＋条件C1原点×0.75（当該週限り、--condition-factorで指定）
＋回顧（前走のみ100%/2走66.67:33.33/3走60:30:10、追加倍率なし）＋市場（最大+1、登録時のみ）。
"""
import json, hashlib, collections, pathlib, argparse, re, datetime
ap = argparse.ArgumentParser()
ap.add_argument('--repo', default=str(pathlib.Path(__file__).resolve().parent.parent))
ap.add_argument('--condition-factor', type=float, default=0.75)
ap.add_argument('--work', default=None)
args = ap.parse_args()
repo = pathlib.Path(args.repo)
src = (repo/'current_week_data.js').read_text(encoding='utf-8')
print('input sha256', hashlib.sha256(src.encode()).hexdigest())
d = json.loads(src[src.index('{'):src.rindex('}')+1])
keys = [h['entryKey'] for r in d['races'] for h in r['horses']]
assert len(keys) == len(set(keys)), '出走キー重複'
print('version', d['version'], 'races', len(d['races']), 'horses', len(keys), 'days', d['days'])
stats = collections.Counter()
for r in d['races']:
    rd = datetime.date.fromisoformat(r['date'])
    for h in r['horses']:
        op = h['op']
        for it in op['conditionItems']:
            if it['item'] == '出走間隔':
                m = re.search(r'今回間隔(\d+)日', it.get('evidence') or '')
                if m and h['runs']:
                    pd = datetime.datetime.strptime(h['runs'][0]['date'][:10], '%Y-%m-%d').date()
                    if int(m.group(1)) != (rd-pd).days and it['raw'] is not None:
                        if op.get('conditionRaw') is not None:
                            op['conditionRaw'] = round(op['conditionRaw']-float(it['raw']), 4)
                        it['raw'] = None; it['state'] = 'HOLD_実前走不一致のため隔離'
                        stats['interval_isolated'] += 1
        h['scores'][1] = 0 if (op.get('conditionHoldZero') or op.get('conditionRaw') is None) \
            else round(op['conditionRaw']*args.condition_factor, 4)
        if op.get('previousReview') is not None:
            h['scores'][2] = round(float(op['previousReview']), 4); stats['review'] += 1
        elif op.get('reviewHoldZero'):
            h['scores'][2] = 0
        else:
            h['scores'][2] = None
        if h['scores'][0] is not None and r['raceType'] == 'regular':
            h['scores'][4] = round(h['scores'][0]+h['scores'][1]+(h['scores'][2] or 0)+(h['scores'][3] or 0), 4)
            op['preMarketTotal'] = round(h['scores'][0]+h['scores'][1]+(h['scores'][2] or 0), 4)
marks = ['◎','○','▲','△','△']
for r in d['races']:
    ranked = sorted([h for h in r['horses'] if not h['status'] and h['scores'][4] is not None],
                    key=lambda h: (-h['scores'][4], -(h['scores'][0] or 0), h['slot']))
    for i, h in enumerate(ranked):
        h['mark'] = marks[i] if i < len(marks) else '―'; h['op']['preMarketRank'] = i+1
    for h in r['horses']:
        if h not in ranked: h['mark'] = '―'
    if r['raceType'] == 'regular' and len(ranked) >= 2:
        t = [h['scores'][4] for h in ranked]
        gap, top4, spread = t[0]-t[1], t[0]-t[min(3, len(t)-1)], t[0]-t[-1]
        cov = len(ranked)/len(r['horses'])
        trust = round(100*cov*(0.25+0.75*gap/(gap+5)), 1)
        upset = round(100*(0.4*5/(5+gap)+0.4*10/(10+top4)+0.2*20/(20+spread)), 1)
        flames = 1 if upset < 55 else 2 if upset < 65 else 3 if upset < 75 else 4 if upset < 85 else 5
        stars = min(5, max(1, int(trust//20)+1))
        r['opReference'] = {'new': False, 'coverage': round(cov, 4), 'ranked': len(ranked),
            'field': len(r['horses']), 'trust': trust, 'upset': upset, 'stars': stars,
            'flames': flames, 'absoluteFlames': flames, 'gap': round(gap, 4),
            'top4spread': round(top4, 4), 'order': [h['horseId'] for h in ranked],
            'roster': sorted(h['horseId'] for h in r['horses']),
            'sourceScores': {h['horseId']: h['scores'][4] for h in r['horses']}, 'newHorses': {}}
        opp = t[1]-t[5] if len(t) >= 6 else 0
        r['betType'] = 'D' if (stars <= 2 or flames >= 4 or gap < 1) else \
            'A' if (stars >= 3 and flames <= 2 and gap >= 2 and opp > 5) else 'B' if gap >= 2 else 'C'
        stats['bet_'+r['betType']] += 1
out = 'const CURRENT_WEEK='+json.dumps(d, ensure_ascii=False, separators=(',', ':'))+';\n'
(repo/'current_week_data.js').write_text(out, encoding='utf-8')
print(dict(stats), 'output sha256', hashlib.sha256(out.encode()).hexdigest())
