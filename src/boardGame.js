// Rules of the About page board: a ring of twelve tiles around a 4 × 4 square.
// Tile 0 is the front-left corner and the path runs along the front edge first.
export const TILE_COUNT = 12
export const TILES_PER_SIDE = 3

export const wrapTile = (n) => ((n % TILE_COUNT) + TILE_COUNT) % TILE_COUNT

// Which edge of the board a tile faces. Corners belong to the side they open.
export const sideOf = (index) => Math.floor(wrapTile(index) / TILES_PER_SIDE)

export function cellOf(index) {
  const step = wrapTile(index) % TILES_PER_SIDE
  return [
    { col: step, row: 3 },
    { col: 3, row: 3 - step },
    { col: 3 - step, row: 0 },
    { col: 0, row: step },
  ][sideOf(index)]
}

// A friendly dice: it prefers a number that lands on a tile the visitor hasn't seen yet.
export function pickRoll(position, visited, random = Math.random) {
  const rolls = [1, 2, 3, 4, 5, 6]
  const fresh = rolls.filter((n) => !visited.has(wrapTile(position + n)))
  const pool = fresh.length ? fresh : rolls
  return pool[Math.floor(random() * pool.length)]
}

// Signed number of hops for the shorter way round when a tile is picked directly.
export function stepsBetween(from, to) {
  const forward = wrapTile(to - from)
  return forward <= TILE_COUNT / 2 ? forward : forward - TILE_COUNT
}
