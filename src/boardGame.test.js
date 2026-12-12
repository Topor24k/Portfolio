import test from 'node:test'
import assert from 'node:assert/strict'
import { TILE_COUNT, cellOf, pickRoll, sideOf, stepsBetween, wrapTile } from './boardGame.js'

const all = Array.from({ length: TILE_COUNT }, (_, i) => i)

test('tiles form one closed ring around the edge of the board', () => {
  const cells = all.map(cellOf)
  assert.equal(new Set(cells.map(({ col, row }) => `${col}:${row}`)).size, TILE_COUNT)
  cells.forEach((cell, i) => {
    const next = cells[(i + 1) % TILE_COUNT]
    assert.equal(Math.abs(cell.col - next.col) + Math.abs(cell.row - next.row), 1, `tile ${i} touches the next one`)
    assert.ok([cell.col, cell.row].some((n) => n === 0 || n === 3), `tile ${i} is on the edge`)
  })
})

test('positions wrap in both directions', () => {
  assert.equal(wrapTile(12), 0)
  assert.equal(wrapTile(-1), 11)
  assert.equal(sideOf(-1), 3)
})

test('the dice stays between 1 and 6 and prefers tiles not seen yet', () => {
  for (const r of [0, 0.5, 0.999]) {
    const roll = pickRoll(4, new Set([4, 5, 6, 7]), () => r)
    assert.ok(roll >= 4 && roll <= 6)
    const any = pickRoll(0, new Set(all), () => r)
    assert.ok(any >= 1 && any <= 6)
  }
})

test('rolling always finishes the board', () => {
  let seed = 7
  const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647
  for (let game = 0; game < 200; game++) {
    const visited = new Set([0])
    let at = 0, rolls = 0
    while (visited.size < TILE_COUNT && rolls < 200) { at = wrapTile(at + pickRoll(at, visited, random)); visited.add(at); rolls++ }
    assert.equal(visited.size, TILE_COUNT)
  }
})

test('picking a tile walks the shorter way round', () => {
  assert.equal(stepsBetween(0, 3), 3)
  assert.equal(stepsBetween(0, 10), -2)
  assert.equal(stepsBetween(11, 1), 2)
  assert.equal(stepsBetween(5, 5), 0)
})
