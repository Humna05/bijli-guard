import { TARIFF } from './tariff.js'

const slabFor = (slabs, units) => slabs.find((s) => units <= s.upTo)

/**
 * Monthly bill before taxes and adjustments.
 * Protected homes pay each slab's rate on the units inside it.
 * Everyone else pays the rate of the slab they end in on ALL their units.
 */
export function bill(units, isProtected, loadKw, tariff = TARIFF) {
  const stillProtected = isProtected && units <= tariff.protectedLimit
  const slabs = stillProtected ? tariff.protected : tariff.unprotected
  const slab = slabFor(slabs, units)
  let energy = units * slab.rate
  if (stillProtected) {
    energy = 0
    let from = 0
    for (const s of slabs) {
      energy += Math.max(0, Math.min(units, s.upTo) - from) * s.rate
      from = s.upTo
    }
  }
  const fixed = slab.fixed * loadKw
  return { energy, fixed, total: energy + fixed }
}

/** Unit counts where one more unit makes the whole bill jump. */
export function limitsFor(isProtected, tariff = TARIFF) {
  const all = tariff.unprotected.map((s) => s.upTo).filter(Number.isFinite)
  return isProtected ? all.filter((l) => l >= tariff.protectedLimit) : all
}

export function costOfCrossing(limit, isProtected, loadKw, tariff = TARIFF) {
  const below = bill(limit, isProtected, loadKw, tariff).total
  const above = bill(limit + 1, isProtected, loadKw, tariff).total
  return { below, above, jump: above - below }
}

/** Extra cost of the following months if protected status is lost, at a given monthly usage. */
export function costOfLosingProtection(monthlyUnits, loadKw, tariff = TARIFF) {
  const units = Math.min(Math.round(monthlyUnits), tariff.protectedLimit)
  const perMonth = bill(units, false, loadKw, tariff).total - bill(units, true, loadKw, tariff).total
  return perMonth * (tariff.protectedMonths - 1)
}

/** How many months in a row, newest first, stayed inside the protected limit. */
export function protectedStreak(history, tariff = TARIFF) {
  const newestFirst = [...history].sort((a, b) => b.date.localeCompare(a.date))
  const broken = newestFirst.findIndex((m) => m.units > tariff.protectedLimit)
  return broken === -1 ? newestFirst.length : broken
}
