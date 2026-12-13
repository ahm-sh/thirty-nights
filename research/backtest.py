"""Can past Ramadans predict which nights run short? Trains only on earlier years."""
import csv, datetime as D, io, json, os, statistics as S, urllib.request
P = D.date.fromisoformat; day = D.timedelta(1)
URL = "https://raw.githubusercontent.com/MoH-Malaysia/data-darah-public/main/donations_state.csv"
HERE = os.path.dirname(os.path.abspath(__file__))
R = {2006:("2006-09-24","2006-10-24"),2007:("2007-09-13","2007-10-13"),2008:("2008-09-01","2008-10-01"),2009:("2009-08-22","2009-09-20"),2010:("2010-08-11","2010-09-10"),2011:("2011-08-01","2011-08-30"),2012:("2012-07-21","2012-08-19"),2013:("2013-07-10","2013-08-08"),2014:("2014-06-29","2014-07-28"),2015:("2015-06-18","2015-07-17"),2016:("2016-06-07","2016-07-06"),2017:("2017-05-27","2017-06-25"),2018:("2018-05-17","2018-06-15"),2019:("2019-05-06","2019-06-05"),2022:("2022-04-03","2022-05-02"),2023:("2023-03-23","2023-04-22"),2024:("2024-03-12","2024-04-10"),2025:("2025-03-02","2025-03-31"),2026:("2026-02-19","2026-03-21")}
raw = urllib.request.urlopen(URL, timeout=60).read().decode()
d = {P(r["date"]): float(r["daily"]) for r in csv.DictReader(io.StringIO(raw)) if r["state"] == "Malaysia"}

def curve(y):
    """ratio to a normal same-weekday day, keyed F1..F30 then E1..E7"""
    a, b = map(P, R[y]); wk = {}
    for x in [a-i*day for i in range(15,71)] + [b+i*day for i in range(30,86)]:
        if x in d: wk.setdefault(x.weekday(), []).append(d[x])
    m = {k: S.mean(v) for k, v in wk.items()}
    c = {f"F{i+1}": d[a+i*day]/m[(a+i*day).weekday()] for i in range((b-a).days) if a+i*day in d}
    c.update({f"E{i+1}": d[b+i*day]/m[(b+i*day).weekday()] for i in range(7) if b+i*day in d})
    return c
C = {y: curve(y) for y in R}; KEYS = [f"F{i}" for i in range(1,31)] + [f"E{i}" for i in range(1,8)]

def predict(years):
    med = {}
    for i, k in enumerate(KEYS):                # five 29-day Ramadans in a row leave no 30th fast: reuse the 29th
        v = [C[y][k] for y in years if k in C[y]]
        med[k] = S.median(v) if v else med[KEYS[i-1]]
    out = {}
    for seg in (KEYS[:30], KEYS[30:]):          # smooth inside Ramadan and inside Eid, never across
        for i, k in enumerate(seg): out[k] = S.mean([med[j] for j in seg[max(0,i-1):i+2]])
    return out
def rank(v):
    o = sorted(v, key=v.get); return {k: i for i, k in enumerate(o)}
def spear(a, b):
    ks = [k for k in a if k in b]; ra, rb = rank({k:a[k] for k in ks}), rank({k:b[k] for k in ks}); n = len(ks)
    return 1 - 6*sum((ra[k]-rb[k])**2 for k in ks)/(n*(n*n-1))

print("year  overall: real / predicted   night error: ours vs 'no dip'   rank corr   worst-12 hits (chance ~3.9)")
rows = []
for y in [y for y in R if y >= 2011]:
    tr = [t for t in R if t < y][-5:]; p = predict(tr); a = C[y]; ks = [k for k in KEYS if k in a]
    real, pred = S.mean(a[k] for k in ks)-1, S.mean(p[k] for k in ks)-1
    e, e0 = S.mean(abs(a[k]-p[k]) for k in ks), S.mean(abs(a[k]-1) for k in ks)
    flat = S.mean(S.mean(C[t].values()) for t in tr); e1 = S.mean(abs(a[k]-flat) for k in ks)
    w = lambda v: set(sorted(ks, key=v.get)[:12]); h = len(w(a) & w(p)); s = spear(a, p)
    rows.append((real, pred, e, e0, e1, s, h, 144/len(ks)))
    print(f"{y}  {100*real:+.0f}% / {100*pred:+.0f}%    {100*e:.0f} vs {100*e0:.0f} pts (flat dip {100*e1:.0f})    {s:+.2f}    {h}/12")
n = len(rows); g = lambda i: S.mean(r[i] for r in rows)
print(f"\nMEAN n={n}: overall miss {100*S.mean(abs(r[0]-r[1]) for r in rows):.1f} pts | night error ours {100*g(2):.1f}, no-dip {100*g(3):.1f}, flat-dip {100*g(4):.1f} | rank corr {g(5):+.2f} | hits {g(6):.1f}/12 vs chance {g(7):.1f}")
f = predict([2022,2023,2024,2025,2026])
json.dump({"source": URL, "trained_on": [2022,2023,2024,2025,2026], "expected_vs_normal": {k: round(v,3) for k, v in f.items()}}, open(os.path.join(HERE,"..","data","forecast.json"),"w"), indent=1)
print("\n2027 forecast (% vs normal):", " ".join(f"{k}:{100*(v-1):+.0f}" for k, v in f.items()))
open(os.path.join(HERE,"..","public","forecast.js"),"w",encoding="utf8",newline="\n").write("// Made by research/backtest.py from Malaysia's daily donation counts, Ramadan 2022 to 2026.\n// 1 = a normal day. F1 is the 1st fast, E1 is Eid day.\nexport const FORECAST = "+json.dumps({k: round(v,3) for k, v in f.items()})+";\n")
