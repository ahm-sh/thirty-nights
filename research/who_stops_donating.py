import sys,csv,datetime as D,statistics as S
P=D.date.fromisoformat; day=D.timedelta(1)
R={2014:("2014-06-29","2014-07-28"),2015:("2015-06-18","2015-07-17"),2016:("2016-06-07","2016-07-06"),2017:("2017-05-27","2017-06-25"),2018:("2018-05-17","2018-06-15"),2019:("2019-05-06","2019-06-05"),2022:("2022-04-03","2022-05-02"),2023:("2023-03-23","2023-04-22"),2024:("2024-03-12","2024-04-10"),2025:("2025-03-02","2025-03-31"),2026:("2026-02-19","2026-03-21")}
d={P(r["date"]):r for r in csv.DictReader(sys.stdin) if r["state"]=="Malaysia"}
for c in ["daily","location_centre","location_mobile","social_student","social_civilian","donations_new","donations_regular","donations_irregular","blood_o","type_apheresis_platelet"]:
    o=[]
    for y,(a,b) in R.items():
        a,b=P(a),P(b); wk={}
        for x in [a-i*day for i in range(15,71)]+[b+i*day for i in range(30,86)]:
            if x in d: wk.setdefault(x.weekday(),[]).append(float(d[x][c]))
        ds=[a+i*day for i in range((b-a).days)]; ds=[x for x in ds if x in d]
        e=sum(S.mean(wk[x.weekday()]) for x in ds); o.append(100*(sum(float(d[x][c]) for x in ds)/e-1))
    print(f"{c:26s} median {S.median(o):+.0f}%  ",[round(v) for v in o])
