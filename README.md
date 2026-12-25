# Bijli Guard

In Pakistan, using one unit of electricity too many can raise the whole month's bill. Bijli Guard takes the number on your meter and tells you which day you will cross the next limit, while there is still time to cut down. It works in Urdu and English.

**[Open the app](https://humna05.github.io/bijli-guard/)**

> **Estimates only.** Amounts leave out taxes and monthly adjustments, and have not been checked against real bills yet. See [Limits](#limits).

At the base rates used here, a protected home with a 1 kW load goes from Rs 2,655 at 200 units to Rs 7,003 at 201, before taxes and adjustments.

## What it does

- Predicts the day you will cross the limit, with a likely range for the month's total
- Gives a daily target for staying under it
- Shows the bill on each side of the limit
- Tracks past months against the 200 unit limit for protected homes
- Creates phone calendar reminders to read the meter
- Installs on a phone and works offline; readings are stored only on the device

## Run it

You need [Node.js](https://nodejs.org) 22.12 or newer.

```
npm install
npm run dev      # http://localhost:5180
npm test
npm run lint
npm run build    # writes the site to dist/
```

## How it works

| File | Job |
|---|---|
| `src/lib/tariff.js` | Rates, limits and their source. The only file to edit when rates change |
| `src/lib/bill.js` | Bill before taxes, and the cost of crossing a limit |
| `src/lib/forecast.js` | Daily use, likely total, crossing date and daily target |
| `src/lib/store.js` | Saving, and catching mistyped readings |
| `src/lib/strings.js` | All Urdu and English text |

The forecast averages daily use over the whole month with daily use over the last five days or so. The range around it (10 to 25%) is a rule of thumb, not a statistical interval, and has not yet been checked against real homes.

## Limits

- Rates are the A-1 residential base rates in S.R.O. 279(I)/2026, from [IESCO's tariff guide](https://iesco.com.pk/tariff-guide), checked on 25 December 2026. Rates and subsidy rules are expected to be reviewed in January 2027.
- Taxes, duties and monthly or quarterly adjustments are not included, so real bills are higher.
- The six month rule for protected homes comes from news reports, not an official document.
- Lifeline homes, solar and peak-hour meters are not covered.

This is an independent project, not connected to any electricity company or the government.
