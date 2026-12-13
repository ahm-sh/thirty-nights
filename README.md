# Thirty Nights

A blood calendar for Ramadan. It shows which nights will run short, so a masjid can cover each one.

**Try it: https://thirty-nights.vercel.app** or see [a full example city](https://thirty-nights.vercel.app/?example).

Built for the BuildGood Ramadan Global Buildathon 2026, Social Good track.

## Why

Fewer people give blood in Ramadan. We looked at 19 Ramadans of daily donation counts from Malaysia and donations fell in every one of them. The typical drop was 31%, and 42% over the first ten fasts.

People with severe thalassemia need blood every two to four weeks, all year. Their blood should ideally be less than two weeks old, so a rush of donors before Ramadan can't carry them through the month.

Once you give, you wait about three months. That means one person has one bag to give for the whole of Ramadan. The night they give it matters.

## How it works

1. A masjid picks a night. The lights that hang lowest are the nights we expect to be weakest.
2. It prints a poster with a QR code, or shares the link on WhatsApp.
3. People join that night. If you gave blood too recently, it shows you later nights that suit you.
4. The light fills up as donors join.

## Does the prediction work?

We hid each past Ramadan and predicted it using only the five before it. That gave us 14 tests between 2011 and 2026. We left out 2020 and 2021 because of COVID.

| | Thirty Nights | Compared with |
|---|---|---|
| Weakest 12 days caught | 7.9 | 4.0 by luck |
| Average miss per day | 18 points | 37 if you assume no drop |
| Average miss per day | 18 points | 23 if you assume the same drop every day |

It usually guesses the overall drop too big, by about 8 points.

You can run the test yourself with `python research/backtest.py`.

## What it can't do yet

* The pattern comes from Malaysia. We couldn't find daily counts for Pakistan, and it may be different there.
* A name on the list is a promise. It isn't a bag of blood.
* No blood bank has joined yet, and nobody has given blood through this.
* The 90 day wait is a simple rule. The blood bank decides who can give.
* Dates for Ramadan 2027 are expected dates. The moon decides.

## Privacy

We keep a first name and, if you add it, a blood group. Both show on the page. We check the date you last gave blood but never save it. You can take your name off from the same device.

## Run it

You need Node 20 or newer. There are no packages to install.

```
npm run dev
npm test
```

Open http://localhost:4321. Add `?example` to the address to see a full city with made up data.

Online, it saves to Upstash Redis and needs `KV_REST_API_URL` and `KV_REST_API_TOKEN`.

## Credits

* Daily donation data: [Malaysia Ministry of Health](https://github.com/MoH-Malaysia/data-darah-public)
* Thalassemia facts: [TIF guidelines](https://pmc.ncbi.nlm.nih.gov/articles/PMC9345633/) and [short guide](https://thalassaemia.org.cy/wp-content/uploads/2022/08/TDT-GUIDE-2022-FOR-web.pdf)
* QR codes: Kazuhiko Arase, MIT licence
* Fonts: Rakkas and Anek Latin
