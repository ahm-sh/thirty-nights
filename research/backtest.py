"""Can past Ramadans tell us which days will run short?

Each year is predicted using only the five Ramadans before it, then checked against
what really happened. At the end it writes the 2027 forecast that the site uses.

Run: python research/backtest.py
"""

import json
import pathlib
import statistics

from ramadans import DAY, YEARS, load, normal_day, ramadan

FASTS = [f"F{n}" for n in range(1, 31)]
EID = [f"E{n}" for n in range(1, 8)]
FORECAST = pathlib.Path(__file__).parent.parent / "public" / "forecast.js"


def curve(counts, year):
    """Each day of one Ramadan and Eid week, where 1 is a normal day."""
    first_fast, eid = ramadan(year)
    normal = normal_day(counts, year)
    dates = {f"F{i + 1}": first_fast + i * DAY for i in range((eid - first_fast).days)}
    dates.update({f"E{i + 1}": eid + i * DAY for i in range(7)})
    return {key: counts[date] / normal[date.weekday()] for key, date in dates.items() if date in counts}


def predict(past):
    """Take the middle value for each day, then smooth it with the days beside it."""
    middle = {}
    for key, previous in zip(FASTS + EID, [None] + FASTS + EID):
        values = [year[key] for year in past if key in year]
        # Five short Ramadans in a row have no 30th fast, so reuse the 29th.
        middle[key] = statistics.median(values) if values else middle[previous]
    smooth = {}
    for days in (FASTS, EID):  # never mix Ramadan days with Eid days
        for i, key in enumerate(days):
            smooth[key] = statistics.mean(middle[k] for k in days[max(0, i - 1) : i + 2])
    return smooth


def weakest(days, keys, count=12):
    return set(sorted(keys, key=days.get)[:count])


def main():
    counts = load()
    curves = {year: curve(counts, year) for year in YEARS}
    tests = []

    print("Year   Weakest 12 caught   Miss per day   If you assume no drop")
    for year in (year for year in YEARS if year >= 2011):
        past = [curves[y] for y in YEARS if y < year][-5:]
        guess, real = predict(past), curves[year]
        keys = [key for key in FASTS + EID if key in real]
        caught = len(weakest(guess, keys) & weakest(real, keys))
        miss = 100 * statistics.mean(abs(real[k] - guess[k]) for k in keys)
        no_drop = 100 * statistics.mean(abs(real[k] - 1) for k in keys)
        overall = 100 * abs(statistics.mean(real[k] for k in keys) - statistics.mean(guess[k] for k in keys))
        average_drop = statistics.mean(statistics.mean(year_curve.values()) for year_curve in past)
        same_drop = 100 * statistics.mean(abs(real[k] - average_drop) for k in keys)
        tests.append((caught, 144 / len(keys), miss, no_drop, same_drop, overall))
        print(f"{year}   {caught:>2} of 12            {miss:>3.0f} points     {no_drop:>3.0f} points")

    caught, luck, miss, no_drop, same_drop, overall = (statistics.mean(column) for column in zip(*tests))
    print(f"\nAverage of {len(tests)} tests")
    print(f"Weakest 12 days caught: {caught:.1f}, by luck alone: {luck:.1f}")
    print(f"Miss per day: {miss:.0f} points")
    print(f"  if you assume no drop: {no_drop:.0f} points")
    print(f"  if you assume the same drop every day: {same_drop:.0f} points")
    print(f"Overall drop: off by {overall:.1f} points")

    forecast = {key: round(value, 3) for key, value in predict([curves[y] for y in YEARS[-5:]]).items()}
    FORECAST.write_text(
        "// Made by research/backtest.py from Malaysia's daily donation counts, Ramadan 2022 to 2026.\n"
        "// 1 is a normal day. F1 is the 1st fast, E1 is Eid day.\n"
        f"export const FORECAST = {json.dumps(forecast)};\n",
        encoding="utf8",
        newline="\n",
    )


if __name__ == "__main__":
    main()
