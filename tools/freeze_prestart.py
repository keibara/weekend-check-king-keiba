#!/usr/bin/env python3
"""発走前固定をレース別に保存し、共通Drive（Drive03）へアップロードする。
使い方: python3 tools/freeze_prestart.py --repo <repo> --work <保存dir> [--upload]
市場・馬場登録後のcurrent_week_data.jsを読み、レース別JSON＋SHA256SUMSを書き出す。
発走済みレースの遡及固定は行わない（--nowで現在時刻を渡し、発走前のみ対象）。"""
import json, hashlib, pathlib, argparse, subprocess, datetime
ap = argparse.ArgumentParser()
ap.add_argument('--repo', default=str(pathlib.Path(__file__).resolve().parent.parent))
ap.add_argument('--work', required=True)
ap.add_argument('--now', default=None, help='ISO時刻（JST）。発走前レースのみ固定')
ap.add_argument('--upload', action='store_true')
ap.add_argument('--win5-json', default=None, help='ブラウザcwFreezeWin5()の固定JSON。既存があれば上書き拒否')
ap.add_argument('--cutoff', default=None, help='発売締切ISO。締切後は固定拒否')
args = ap.parse_args()
repo, work = pathlib.Path(args.repo), pathlib.Path(args.work); work.mkdir(parents=True, exist_ok=True)
src = (repo/'current_week_data.js').read_text(encoding='utf-8')
d = json.loads(src[src.index('{'):src.rindex('}')+1])
now = datetime.datetime.fromisoformat(args.now) if args.now else None
lines = []
for r in d['races']:
    if now:
        start = datetime.datetime.fromisoformat(r['date']+'T'+r['time']+':00+09:00')
        if now >= start:
            print('skip started', r['rx']); continue
    snap = {'label': '発走前固定', 'version': d['version'], 'formula': d.get('formula'),
            'rx': r['rx'], 'date': r['date'], 'venue': r['venue'], 'no': r['no'], 'time': r['time'],
            'betType': r.get('betType'), 'opReference': r.get('opReference'),
            'horses': [{'entryKey': h['entryKey'], 'horseId': h['horseId'], 'no': h['no'],
                        'frame': h['frame'], 'status': h['status'], 'scores': h['scores'],
                        'mark': h['mark'], 'rank': h['op'].get('preMarketRank'),
                        'marketEvidence': h['op'].get('marketEvidence')} for h in r['horses']]}
    snap['inputSha256'] = {'dataJs': hashlib.sha256(src.encode()).hexdigest(),
                           'baseZip': d.get('baseZipSha256')}
    body = json.dumps(snap, ensure_ascii=False, indent=1)
    f = work/f"prestart_{r['rx']}.json"
    if f.exists():
        print('refuse overwrite', f.name); continue
    f.write_text(body, encoding='utf-8')
    lines.append(f"{hashlib.sha256(body.encode()).hexdigest()}  {f.name}")
(work/'SHA256SUMS.txt').write_text('\n'.join(lines)+'\n', encoding='utf-8')
if args.win5_json:
    import datetime as _dt
    if args.cutoff and _dt.datetime.now(_dt.timezone(_dt.timedelta(hours=9))) >= _dt.datetime.fromisoformat(args.cutoff):
        raise SystemExit('発売締切後のためWIN5固定拒否')
    w = json.loads(pathlib.Path(args.win5_json).read_text(encoding='utf-8'))
    w.setdefault('inputSha256', {})['dataJs'] = hashlib.sha256(src.encode()).hexdigest()
    w['inputSha256']['baseZip'] = d.get('baseZipSha256')
    body = json.dumps(w, ensure_ascii=False, indent=1)
    f = work/f"win5_fixed_{w.get('date','unknown')}.json"
    if f.exists():
        raise SystemExit('WIN5固定済みのため上書き拒否: '+str(f))
    f.write_text(body, encoding='utf-8')
    lines.append(f"{hashlib.sha256(body.encode()).hexdigest()}  {f.name}")
print('froze', len(lines), 'races ->', work)
if args.upload:
    import zipfile
    z = work/'prestart_freeze.zip'
    with zipfile.ZipFile(z, 'w', zipfile.ZIP_DEFLATED) as zz:
        for f in sorted(list(work.glob('prestart_*.json'))+list(work.glob('win5_fixed_*.json'))): zz.write(f, f.name)
        zz.write(work/'SHA256SUMS.txt', 'SHA256SUMS.txt')
    print(subprocess.run(['/opt/hatch/bin/hatch_gws_cli', 'drive', '+upload', str(z),
                          '--parent', '1Ue52900EDBpfm4bzF8EJ5mBzXZ8V0i3M'],
                         capture_output=True, text=True).stdout)
