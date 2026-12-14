<h1 align="center">Thirty Nights</h1>

<p align="center"><b>Every Ramadan, fewer people give blood.<br>Thirty Nights finds the nights that will run short and gets a masjid to cover each one.</b></p>

<p align="center">
<a href="https://www.youtube.com/watch?v=Ekz0AA1OtLY"><b>Watch the video</b></a> &nbsp;|&nbsp;
<a href="https://thirty-nights.vercel.app"><b>Open the live calendar</b></a> &nbsp;|&nbsp;
<a href="https://thirty-nights.vercel.app/?example"><b>See a full example city</b></a>
</p>

<a href="https://thirty-nights.vercel.app"><img src="docs/hero.gif" width="100%" alt="A string of lights, one for each night of Ramadan, drops as donations fall by 42% in the first ten fasts, then lights up again as Thirty Nights."></a>

<p align="center"><i>Each light is one night. The lower it hangs, the fewer people give. The shape comes from real data.</i></p>

<p align="center"><a href="https://www.youtube.com/watch?v=Ekz0AA1OtLY"><img src="docs/video.jpg" width="640" alt="Watch the video. She needs blood every 25 days."></a></p>

<p align="center"><b>The whole story in two and a half minutes.</b></p>

## The problem

We went through 20 years of daily blood donation counts from Malaysia and compared 19 Ramadans with the normal weeks around them. We left out 2020 and 2021 because of COVID.

| When | Change in donations | Years it fell |
|---|:-:|:-:|
| Two weeks before Ramadan | **up 27%** | 0 of 19 |
| First ten fasts | **down 42%** | 19 of 19 |
| All of Ramadan | **down 31%** | 19 of 19 |
| Eid week | **down 53%** | 19 of 19 |

Children with severe thalassemia can't wait for Eid to pass. They need blood [every two to four weeks](https://pmc.ncbi.nlm.nih.gov/articles/PMC9345633/), for life. In Pakistan, parents [run after relatives and friends](https://www.thenews.com.pk/print/947261-varsity-students-urged-to-donate-blood-during-ramazan) to find each bag.

**So why not collect extra before Ramadan?** Because their blood should ideally be [less than two weeks old](https://thalassaemia.org.cy/wp-content/uploads/2022/08/TDT-GUIDE-2022-FOR-web.pdf). And once you give, you wait about three months before you can give again.

> One person has one bag to give for the whole of Ramadan. The night they give it matters.

## How it works

**1. A masjid takes a night.** The lowest lights need help the most.

**2. It puts up a poster.** Print it for the wall or share the link on WhatsApp.

**3. People scan it and join.** No account and no app. If you gave blood too recently, it shows you a later night that suits you.

**4. The light fills up.** When enough people join, that night is covered.

![A full example city, where glowing lights are nights a masjid has covered](docs/city.png)

<p align="center"><i>A full example city with made up masjids and donors. Glowing nights are covered. Red nights still need a masjid.</i></p>

| The night | The poster |
|:-:|:-:|
| <img src="docs/night.png" width="620" alt="A night page showing the expected drop, the masjid, its donors and a form to join"> | <img src="docs/poster.png" width="230" alt="A printable poster with a QR code to join one night"> |

## What makes it different

Blood apps usually answer one question: **who can give blood right now?** They start when a family is already desperate.

Thirty Nights asks a different one: **which night should you give?** It starts weeks before anyone is desperate, and it works through the masjid, where people already gather every night of Ramadan.

## Does the prediction work?

We didn't want to guess, so we tested it. We hid each past Ramadan and predicted it using only the five before it. We did that 14 times.

| | Thirty Nights | Without it |
|---|:-:|:-:|
| Weakest 12 days it caught | **7.9** | 4.0 by luck |
| Average miss per day | **18 points** | 37 if you assume no drop |

It isn't perfect. It usually guesses the overall drop about 8 points too big.

Don't take our word for it. Both scripts fetch the data and print every number on this page. You only need Python.

```
python research/ramadan_blood_dip.py
python research/backtest.py
```

## What it could do

If 36 masjids each took one night and brought 30 donors, that would be **1,080 bags of blood** in one city, spread across the weeks that need them most. That is our own estimate. Nobody has given blood through Thirty Nights yet.

## How it's built

```mermaid
flowchart LR
  A[Malaysia daily<br>donation counts] --> B[Python backtest]
  B --> C[Expected drop<br>for each night]
  C --> D[Shared rules]
  D --> E[Web page]
  D --> F[API on Vercel]
  E <--> F
  F <--> G[(Upstash Redis)]
  E --> H[Poster with<br>QR code]
```

* **Plain HTML, CSS and JavaScript.** No framework and nothing to install. The whole page is a few small files.
* **One set of rules.** The page and the server share the same code, so the 90 day wait is checked in both places.
* **Two masjids can't take the same night.** We tested three trying at the same moment on the live site. One got it.
* **Simple on purpose.** The prediction takes the middle value of the last five Ramadans. With so few to learn from, simple is easier to trust.

## What we keep about you

A first name and, if you add it, your blood group. Both show on the page. We check the date you last gave blood and never save it. You can take your name off from the same device.

## What it can't do yet

* The pattern comes from Malaysia. We couldn't find daily counts for Pakistan, and it may be different there.
* A name on the list is a promise. It isn't a bag of blood.
* No blood bank has joined yet. A masjid has to arrange its drive with one.
* We don't check that a masjid is real yet.
* The 90 day wait is a simple rule. The blood bank decides who can give.
* Dates for Ramadan 2027 are expected dates. The moon decides.

## What's next

1. One blood bank, one masjid and one real night in Islamabad this Ramadan.
2. Urdu.
3. A check that every masjid is real.
4. Real donation counts from Pakistan, so the lights match home.

## Run it yourself

You need Node 20 or newer. There are no packages to install.

```
npm run dev
npm test
```

Then open http://localhost:4321. Add `?example` to the address to see a full city.
To save sign ups online, set `KV_REST_API_URL` and `KV_REST_API_TOKEN` from Upstash Redis.

## Thanks to

* [Malaysia's Ministry of Health](https://github.com/MoH-Malaysia/data-darah-public) for opening its daily donation data
* The Thalassaemia International Federation for its [guidelines](https://pmc.ncbi.nlm.nih.gov/articles/PMC9345633/)
* Kazuhiko Arase for the QR code library (MIT)
* Rakkas and Anek Latin, the two fonts

<p align="center">Built by <a href="https://github.com/ahm-sh">Abdul Hannan</a> in Islamabad for the BuildGood Ramadan Global Buildathon 2026, Social Good track.</p>
