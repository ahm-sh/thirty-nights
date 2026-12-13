import sys,csv,datetime as D,statistics as S
from collections import defaultdict
P=D.date.fromisoformat
R={2006:("2006-09-24","2006-10-24"),2007:("2007-09-13","2007-10-13"),2008:("2008-09-01","2008-10-01"),2009:("2009-08-22","2009-09-20"),2010:("2010-08-11","2010-09-10"),2011:("2011-08-01","2011-08-30"),2012:("2012-07-21","2012-08-19"),2013:("2013-07-10","2013-08-08"),2014:("2014-06-29","2014-07-28"),2015:("2015-06-18","2015-07-17"),2016:("2016-06-07","2016-07-06"),2017:("2017-05-27","2017-06-25"),2018:("2018-05-17","2018-06-15"),2019:("2019-05-06","2019-06-05"),2020:("2020-04-24","2020-05-24"),2021:("2021-04-13","2021-05-13"),2022:("2022-04-03","2022-05-02"),2023:("2023-03-23","2023-04-22"),2024:("2024-03-12","2024-04-10"),2025:("2025-03-02","2025-03-31"),2026:("2026-02-19","2026-03-21")}
rows=list(csv.DictReader(sys.stdin)); print("cols",list(rows[0])[:12],"rows",len(rows))
d={}
for r in rows:
    if r.get("state","Malaysia")=="Malaysia" and r.get("blood_type","all")=="all": d[P(r["date"])]=float(r["daily"])
print("range",min(d),max(d),"days",len(d))
day=D.timedelta(1); bins=[(-14,-1,"2 wks before"),(0,9,"fasts 1-10"),(10,19,"fasts 11-20"),(20,40,"fasts 21-end")]
agg=defaultdict(list)
for y,(a,b) in R.items():
    a,b=P(a),P(b)
    base=[a-i*day for i in range(15,71)]+[b+i*day for i in range(30,86)]
    wk=defaultdict(list)
    for x in base:
        if x in d: wk[x.weekday()].append(d[x])
    if len(wk)<7 or min(map(len,wk.values()))<6: continue
    m={k:S.mean(v) for k,v in wk.items()}
    def rat(x1,x2):
        ds=[x1+i*day for i in range((x2-x1).days+1)]; ds=[x for x in ds if x in d]
        return sum(d[x] for x in ds)/sum(m[x.weekday()] for x in ds) if ds else None
    v={"before":rat(a-14*day,a-day),"d1-10":rat(a,a+9*day),"d11-20":rat(a+10*day,a+19*day),"d21-end":rat(a+20*day,b-day),"ALL RAMADAN":rat(a,b-day),"Eid wk1":rat(b,b+6*day),"Eid wk2":rat(b+7*day,b+13*day),"Eid wk3-4":rat(b+14*day,b+27*day)}
    print(y,"  ".join(f"{k} {100*(q-1):+.0f}%" for k,q in v.items() if q), f"| base/day {S.mean(m.values()):.0f}")
    if y not in(2020,2021):
        for k,q in v.items():
            if q: agg[k].append(100*(q-1))
print("\nMEDIAN excl 2020-21 (n years)")
for k,q in agg.items(): print(f"{k:12s} {S.median(q):+.1f}%  range {min(q):+.0f}..{max(q):+.0f}  years down {sum(x<0 for x in q)}/{len(q)}")
