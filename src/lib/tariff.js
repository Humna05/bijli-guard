// Residential (A-1) base rates. When a new tariff is notified, edit this file only.
export const TARIFF = {
  name: 'S.R.O. 279(I)/2026',
  month: '2026-02',
  source: 'https://iesco.com.pk/tariff-guide',
  checkedOn: '2026-12-25',
  // Rates and subsidy rules are expected to be reviewed in January 2027.
  reviewAfter: '2027-01-15',
  protectedLimit: 200,
  // Reported by news sites, not found in an official document.
  protectedMonths: 6,
  peakMeterFromKw: 5,
  // upTo: last unit of the slab, rate: Rs per unit, fixed: Rs per kW of sanctioned load a month
  protected: [
    { upTo: 100, rate: 10.54, fixed: 200 },
    { upTo: 200, rate: 13.01, fixed: 300 },
  ],
  unprotected: [
    { upTo: 100, rate: 22.44, fixed: 275 },
    { upTo: 200, rate: 28.91, fixed: 300 },
    { upTo: 300, rate: 33.1, fixed: 350 },
    { upTo: 400, rate: 36.46, fixed: 400 },
    { upTo: 500, rate: 38.95, fixed: 500 },
    { upTo: 600, rate: 40.22, fixed: 675 },
    { upTo: 700, rate: 41.85, fixed: 675 },
    { upTo: Infinity, rate: 47.2, fixed: 675 },
  ],
}
