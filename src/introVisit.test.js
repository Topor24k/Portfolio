import test from 'node:test'
import assert from 'node:assert/strict'
import { shouldPlayIntro } from './introVisit.js'

const SCRIPT = 'https://www.kayeen.dev/assets/index.js'

// A stand-in for window.performance with one navigation entry and one script entry.
const fakePerformance = (type, script) => ({
  getEntriesByType: (kind) => (kind === 'navigation' && type ? [{ type }] : []),
  getEntriesByName: (name) => (name === SCRIPT && script ? [script] : []),
})

test('plays on a fresh visit, a typed URL or a link', () => {
  assert.equal(shouldPlayIntro(SCRIPT, fakePerformance('navigate', { transferSize: 0, encodedBodySize: 90000 })), true)
})

test('skips on a normal refresh that reuses the cached script', () => {
  assert.equal(shouldPlayIntro(SCRIPT, fakePerformance('reload', { transferSize: 0, encodedBodySize: 90000 })), false)
})

test('skips on a normal refresh that only revalidates the script (304)', () => {
  assert.equal(shouldPlayIntro(SCRIPT, fakePerformance('reload', { transferSize: 310, encodedBodySize: 90000 })), false)
})

test('plays on a hard refresh that downloads the script again', () => {
  assert.equal(shouldPlayIntro(SCRIPT, fakePerformance('reload', { transferSize: 90420, encodedBodySize: 90000 })), true)
})

test('skips on refresh when the browser gives no timing data', () => {
  assert.equal(shouldPlayIntro(SCRIPT, fakePerformance('reload', null)), false)
})

test('plays when the Performance API is missing entirely', () => {
  assert.equal(shouldPlayIntro(SCRIPT, undefined), true)
})
