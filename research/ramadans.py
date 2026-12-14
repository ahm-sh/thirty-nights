"""Shared pieces: Ramadan dates, Malaysia's daily donation counts, and what a normal day looks like."""

import csv
import datetime as dt
import io
import statistics
import urllib.request

SOURCE = "https://raw.githubusercontent.com/MoH-Malaysia/data-darah-public/main/donations_state.csv"
DAY = dt.timedelta(days=1)
COVID_YEARS = (2020, 2021)

# First fast and Eid day in Malaysia. Typed in by hand, so a year could be one day off.
DATES = {
    2006: ("2006-09-24", "2006-10-24"),
    2007: ("2007-09-13", "2007-10-13"),
    2008: ("2008-09-01", "2008-10-01"),
    2009: ("2009-08-22", "2009-09-20"),
    2010: ("2010-08-11", "2010-09-10"),
    2011: ("2011-08-01", "2011-08-30"),
    2012: ("2012-07-21", "2012-08-19"),
    2013: ("2013-07-10", "2013-08-08"),
    2014: ("2014-06-29", "2014-07-28"),
    2015: ("2015-06-18", "2015-07-17"),
    2016: ("2016-06-07", "2016-07-06"),
    2017: ("2017-05-27", "2017-06-25"),
    2018: ("2018-05-17", "2018-06-15"),
    2019: ("2019-05-06", "2019-06-05"),
    2020: ("2020-04-24", "2020-05-24"),
    2021: ("2021-04-13", "2021-05-13"),
    2022: ("2022-04-03", "2022-05-02"),
    2023: ("2023-03-23", "2023-04-22"),
    2024: ("2024-03-12", "2024-04-10"),
    2025: ("2025-03-02", "2025-03-31"),
    2026: ("2026-02-19", "2026-03-21"),
}
YEARS = [year for year in DATES if year not in COVID_YEARS]


def ramadan(year):
    """The first fast and Eid day for a year."""
    first_fast, eid = DATES[year]
    return dt.date.fromisoformat(first_fast), dt.date.fromisoformat(eid)


def load(column="daily"):
    """Donations for the whole country, one number per day."""
    text = urllib.request.urlopen(SOURCE, timeout=60).read().decode()
    rows = csv.DictReader(io.StringIO(text))
    return {dt.date.fromisoformat(r["date"]): float(r[column]) for r in rows if r["state"] == "Malaysia"}


def normal_day(counts, year):
    """The usual count for each weekday, from the weeks around that Ramadan.

    Skips the two weeks before, when people rush to give, and the month after Eid.
    """
    first_fast, eid = ramadan(year)
    nearby = [first_fast - i * DAY for i in range(15, 71)] + [eid + i * DAY for i in range(30, 86)]
    by_weekday = {}
    for date in nearby:
        if date in counts:
            by_weekday.setdefault(date.weekday(), []).append(counts[date])
    return {weekday: statistics.mean(values) for weekday, values in by_weekday.items()}


def change(counts, normal, start, end):
    """Percent above or below normal between two dates, including both."""
    dates = [start + i * DAY for i in range((end - start).days + 1)]
    dates = [date for date in dates if date in counts]
    real = sum(counts[date] for date in dates)
    expected = sum(normal[date.weekday()] for date in dates)
    return 100 * (real / expected - 1)
