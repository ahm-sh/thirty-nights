"""How far do blood donations fall in Ramadan?

Run: python research/ramadan_blood_dip.py
"""

import statistics

from ramadans import DAY, YEARS, change, load, normal_day, ramadan

PERIODS = {
    "Two weeks before": lambda first, eid: (first - 14 * DAY, first - DAY),
    "Fasts 1 to 10": lambda first, eid: (first, first + 9 * DAY),
    "Fasts 11 to 20": lambda first, eid: (first + 10 * DAY, first + 19 * DAY),
    "Fast 21 to the end": lambda first, eid: (first + 20 * DAY, eid - DAY),
    "All of Ramadan": lambda first, eid: (first, eid - DAY),
    "Eid week": lambda first, eid: (eid, eid + 6 * DAY),
    "Second week after Eid": lambda first, eid: (eid + 7 * DAY, eid + 13 * DAY),
}


def main():
    counts = load()
    results = {period: [] for period in PERIODS}
    for year in YEARS:
        normal = normal_day(counts, year)
        for period, dates in PERIODS.items():
            results[period].append(change(counts, normal, *dates(*ramadan(year))))

    print(f"{'Period':<24}{'Typical change':>15}{'Years it fell':>16}")
    for period, values in results.items():
        fell = sum(value < 0 for value in values)
        print(f"{period:<24}{statistics.median(values):>+14.1f}%{f'{fell} of {len(values)}':>16}")

    print("\nAll of Ramadan, year by year")
    for year, value in zip(YEARS, results["All of Ramadan"]):
        print(f"{year}  {value:+.0f}%")


if __name__ == "__main__":
    main()
