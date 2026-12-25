import assert from 'node:assert/strict'
import { readFileSync, readdirSync } from 'node:fs'
import { test } from 'node:test'
import { STRINGS, translate } from '../src/lib/strings.js'

const names = (s) => [...s.matchAll(/\{(\w+)\}/g)].map((m) => m[1]).sort()
test('Urdu and English have the same texts and blanks', () => {
  assert.deepEqual(Object.keys(STRINGS.ur), Object.keys(STRINGS.en))
  for (const k of Object.keys(STRINGS.en)) assert.deepEqual(names(STRINGS.ur[k]), names(STRINGS.en[k]), k)
})
test('every text the screens ask for exists, and none is unused', () => {
  const dir = new URL('../src/', import.meta.url)
  const code = readdirSync(dir).filter((f) => f.endsWith('.jsx')).map((f) => readFileSync(new URL(f, dir), 'utf8')).join('\n')
  for (const [, k] of code.matchAll(/\bt\('(\w+)'/g)) assert.ok(k in STRINGS.en, `missing ${k}`)
  const unused = Object.keys(STRINGS.en).filter((k) => !/^(err|h_)/.test(k) && !code.includes(`'${k}'`))
  assert.deepEqual(unused, [])
})
test('blanks are filled', () => assert.equal(translate('en', 'units', { n: 5 }), '5 units'))
