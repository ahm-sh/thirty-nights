# Thirty Nights

**A blood calendar for Ramadan. It shows which nights will run short, so a masjid can cover each one.**

Built for the BuildGood Ramadan Global Buildathon 2026, Social Good track.

## The problem

Donations jump before Ramadan, then fall. In 19 Ramadans of daily data from Malaysia they fell every time, by a median of 31%, and by 42% in the first ten fasts. People with transfusion-dependent thalassemia need blood every 2 to 4 weeks all year, ideally less than two weeks old, so an early rush can't carry them through.

After giving, a person waits about three months. So each person has one bag to give for the whole of Ramadan, and the night they give it matters.

## How it works

1. A masjid takes a night. The lowest lights are the nights expected to be weakest.
2. It prints a poster with a QR code.
3. People join that night. Anyone who gave too recently is shown later nights that suit them.

## Does the prediction work?

Each Ramadan was predicted using only the five before it (14 tests, 2011 to 2026, without 2020 and 2021).

| | Thirty Nights | Comparison |
|---|---|---|
| Weakest 12 days caught | 7.9 | 4.0 by chance |
| Average miss per day | 18 points | 37 if you assume no drop, 23 if you assume an even drop |
| Overall drop | about 8 points off, usually too big | |

Run it yourself: `python research/backtest.py`

## Honest limits

- The pattern comes from Malaysia. We found no daily counts for Pakistan, where it may differ.
- A sign-up is a promise, not a bag of blood.
- No blood bank has joined yet, and nobody has donated through this.
- The 90 day wait is a simple rule. The blood bank decides who can give.
- Ramadan 2027 dates are expected dates and depend on the moon.

## Privacy

We store a first name and an optional blood group, and both show on the page. The last donation date is checked and never saved. People can take their name off from the same device.

## Run it

`npm run dev`, then open http://localhost:4321. Tests: `npm test`. No packages to install.
Online it needs Upstash Redis (`KV_REST_API_URL` and `KV_REST_API_TOKEN`). `/?example` shows a filled city with made-up data.

## What we used

Claude (Anthropic) for research, code and writing. [Malaysia Ministry of Health open data](https://github.com/MoH-Malaysia/data-darah-public). [TIF thalassemia guidelines](https://pmc.ncbi.nlm.nih.gov/articles/PMC9345633/) and [short guide](https://thalassaemia.org.cy/wp-content/uploads/2022/08/TDT-GUIDE-2022-FOR-web.pdf). qrcode-generator by Kazuhiko Arase (MIT). Rakkas and Anek Latin from Google Fonts.
