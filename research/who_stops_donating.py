"""Which donors stop giving in Ramadan? Uses 2014 to 2026, without 2020 and 2021.

Run: python research/who_stops_donating.py
"""

import statistics

from ramadans import DAY, YEARS, change, load, normal_day, ramadan

GROUPS = {
    "Everyone": "daily",
    "First time donors": "donations_new",
    "Regular donors": "donations_regular",
    "Irregular donors": "donations_irregular",
    "Students": "social_student",
    "At blood centres": "location_centre",
    "At mobile drives": "location_mobile",
}


def main():
    for group, column in GROUPS.items():
        counts = load(column)
        values = []
        for year in (year for year in YEARS if year >= 2014):
            first_fast, eid = ramadan(year)
            values.append(change(counts, normal_day(counts, year), first_fast, eid - DAY))
        print(f"{group:<20}{statistics.median(values):+.0f}%")


if __name__ == "__main__":
    main()
