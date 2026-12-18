import test from 'node:test'
import assert from 'node:assert/strict'
import { bearingMotion, layout, toothProfile, moduleSize } from './train.js'
import {
  resistedTurn,
  checkSlip,
  tickPitch,
  combination,
  direction,
  levels,
  diff,
  aligned,
} from './combination.js'

const tau = 2 * Math.PI
for (const [name, gears] of Object.entries(layout())) {
  test(name + ' train has no unplanned overlaps', () => {
    for (const [index, a] of gears.entries()) {
      assert.equal(a.r, (a.n * moduleSize) / 2)
      for (const b of gears.slice(0, index)) {
        const clearance = Math.hypot(a.x - b.x, a.y - b.y) - a.r - b.r
        if (b === a.driver) assert.ok(Math.abs(clearance) < 1e-6)
        else assert.ok(clearance > 2 * moduleSize + 0.8)
      }
    }
  })
  test(name + ' gears interlock through forward and reverse turns', () => {
    for (const b of gears.slice(1)) {
      const a = b.driver
      const bearing = Math.atan2(b.y - a.y, b.x - a.x)
      assert.ok(Math.abs(a.n * a.speed + b.n * b.speed) < 1e-8)
      for (let i = -40; i <= 40; i++) {
        const angle = i * 0.071
        const u = ((bearing - a.phase - a.speed * angle) * a.n) / tau
        const v = ((bearing + Math.PI - b.phase - b.speed * angle) * b.n) / tau
        assert.ok(Math.abs(u + v - Math.floor(u + v) - 0.5) < 1e-8)
      }
      const tooth = toothProfile(b.n)
      assert.ok(tooth[4][1] < 0 && tooth[5][1] > 0)
      assert.ok(tooth[0][0] + moduleSize + 0.8 < b.r)
    }
  })
}
for (const level of levels) {
  test(
    level.name +
      ' generates reachable combinations and checks approach direction',
    () => {
      for (let i = 0; i < 100; i++) {
        const numbers = combination(level)
        assert.equal(new Set(numbers).size, level.count)
        numbers.forEach((n, index) => {
          assert.ok(n >= 0 && n < 100)
          const dir = direction(index)
          const delta = diff(n - (numbers[index - 1] ?? 0)) * dir
          assert.ok(delta >= 12 && delta <= 39)
          assert.ok(aligned(level, index, dir, 0.5))
          assert.equal(aligned(level, index, -dir, 0.5), level.count === 3)
          assert.ok(!aligned(level, index, dir, 2))
        })
      }
    },
  )
}

test('bearing has no slip at either race', () => {
  const inner = 206,
    radius = 6.1
  const { pitch, orbit, spin } = bearingMotion(inner, radius)
  const centreSpeed = pitch * orbit,
    rimSpeed = (spin + orbit) * radius
  assert.ok(Math.abs(centreSpeed + rimSpeed) < 1e-8)
  assert.ok(Math.abs(centreSpeed - rimSpeed - inner) < 1e-8)
})

test('resistance and tick pitch rise smoothly across zero in both directions', () => {
  for (const level of levels) {
    const { range } = level
    assert.equal(resistedTurn(20, 2, 0, range), 22)
    for (const sign of [1, -1]) {
      const start = 100 - sign
      const end = resistedTurn(start, sign, 0, range)
      assert.ok(Math.abs(end - start) > 0.6 && Math.abs(end - start) < 0.8)
      assert.ok(Math.abs(diff(end)) < level.tolerance)
      const flick = resistedTurn(0, sign * 20, 0, range)
      assert.ok(Math.abs(flick) > range)
    }
    assert.equal(tickPitch(range + 1, range), 1)
    assert.ok(tickPitch(0, range) > tickPitch(2, range))
  }
})

test('Expert only loses an existing number after six marks of overshoot', () => {
  for (const l of levels.slice(0, 2))
    assert.equal(checkSlip(l, 2, 20, 10, 30, null), null)
  assert.equal(checkSlip(levels[2], 0, 20, 10, 30, null), null)
  assert.equal(checkSlip(levels[2], 2, 20, 10, 30, null), 'slip')
  assert.equal(checkSlip(levels[2], 1, 20, 30, 14, null), 'slip')
  assert.equal(checkSlip(levels[2], 1, 20, 10, 30, null), null)
})
test('Expert allows corrections and tracks crossings across zero', () => {
  const l = levels[2]
  const armed = checkSlip(l, 1, 0, 3, -2, null)
  assert.equal(armed, 0)
  assert.equal(checkSlip(l, 1, 0, -2, -5.99, armed), 0)
  assert.equal(checkSlip(l, 1, 0, -2, 1, armed), null)
  assert.equal(checkSlip(l, 1, 0, -2, -6, armed), 'slip')
  assert.equal(checkSlip(l, 2, 1, 99, 105, null), 101)
  assert.equal(checkSlip(l, 2, 1, 105, 107, 101), 'slip')
})

import { newRun, record, duration } from './statistics.js'
test('run clock starts on the first turn and excludes paused intervals', () => {
  const run = newRun(levels[0])
  run.pause(false, 100)
  run.start(2000)
  run.start(2100)
  run.pause(true, 2800)
  run.pause(true, 3200)
  run.pause(false, 7000)
  assert.equal(run.finish(8200).ms, 2000)
  assert.equal(duration(59999), '1:00.0')
})
test('score counts motion across zero and only overshoots beyond tolerance', () => {
  const run = newRun(levels[0])
  run.move(97, 101, 0, 0)
  run.move(101, 103, 0, 0)
  run.move(103, 104, 0, 0)
  run.move(104, 100, 0, 0)
  run.capture(0, 0, 100)
  run.move(100, 90, 90, 1)
  run.capture(1, 90, 90)
  run.move(90, 106, 5, 2)
  run.capture(2, 5, 106)
  assert.deepEqual(run.finish(0), {
    ms: 0,
    rotations: 0.37,
    overshoots: 1,
    error: 1 / 3,
  })
})
test('reverse corrections and recaptures do not add extra Expert misses', () => {
  const run = newRun(levels[2])
  run.move(15, 8, 10, 1)
  run.move(8, 15, 10, 1)
  run.move(15, 10, 10, 1)
  run.capture(1, 10, 10.5)
  run.slip()
  run.capture(1, 10, 10)
  const result = run.finish(0)
  assert.equal(result.error, 0)
  assert.equal(result.overshoots, 1)
})
test('records retain independent bests and reset clean streaks', () => {
  const first = record(null, {
    ms: 1200,
    rotations: 0.8,
    error: 0.2,
    overshoots: 0,
  })
  assert.equal(first.streak, 1)
  assert.deepEqual(
    record(first, { ms: 1500, rotations: 0.7, error: 0.3, overshoots: 1 }),
    { wins: 2, fastest: 1200, shortest: 0.7, precise: 0.2, streak: 0 },
  )
})

import { gate, dialStep } from './combination.js'

test('a gate asks for a reversal and only offers a star before the centre', () => {
  const easy = levels[0]
  for (const sign of [-1, 1]) {
    const edge = gate(easy, 0, sign, 100 - sign, 0)
    assert.equal(edge.ready, true)
    assert.equal(edge.turn, -sign)
    assert.equal(edge.canImprove, true)
    assert.equal(edge.perfect, false)
    assert.equal(gate(easy, 0, sign, 100 + sign, 0).canImprove, false)
    assert.equal(gate(easy, 0, sign, 100 + sign * 0.5, 0).perfect, true)
  }
  assert.equal(gate(easy, 0, 0, 0, 0).ready, false)
  assert.equal(gate(easy, 3, 1, 0, undefined).ready, false)
})

test('backing up after an overshoot cannot set a directional gate', () => {
  for (const level of levels.slice(1)) {
    const missed = gate(level, 1, -1, -3, 0)
    assert.equal(missed.backUp, true)
    assert.equal(missed.turn, 1)
    const returning = gate(level, 1, 1, 0, 0)
    assert.equal(returning.ready, false)
    assert.equal(returning.turn, -1)
    assert.equal(gate(level, 1, -1, 0, 0).perfect, true)
  }
})

test('every generated spacing offers a star with discrete wheel notches', () => {
  for (const level of levels) {
    for (const sign of [-1, 1]) {
      for (let gap = 12; gap <= 39; gap++) {
        let position = -sign * gap
        let star = false
        for (let i = 0; i < 60 && position * sign < 2; i++) {
          position = dialStep(level, position, sign * 3, 0, 'wheel')
          star ||= gate(level, sign > 0 ? 0 : 1, sign, position, 0).perfect
        }
        assert.ok(star, level.name + ' gap ' + gap)
        assert.ok(position * sign >= 2)
      }
    }
  }
})

test('swipes feel resistance across the gate while keys move one mark', () => {
  for (const level of levels) {
    assert.equal(dialStep(level, 99, 1, 0, 'key'), 100)
    assert.ok(dialStep(level, 100, 1, 0, 'drag') < 100.3)
    assert.ok(dialStep(level, 100, 20, 0, 'drag') > 105)
  }
})
