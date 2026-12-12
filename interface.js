import { duration, record } from './statistics.js'
import { levels } from './combination.js'
const $ = (s) => document.querySelector(s)

export function setupControls() {
  const button = $('#fullscreen')
  const root = document.documentElement
  const current = () =>
    document.fullscreenElement || document.webkitFullscreenElement
  const enter = root.requestFullscreen || root.webkitRequestFullscreen
  const exit = document.exitFullscreen || document.webkitExitFullscreen
  button.hidden = !(
    enter &&
    exit &&
    (document.fullscreenEnabled ?? document.webkitFullscreenEnabled)
  )
  function sync() {
    button.classList.toggle('expanded', !!current())
    button.title = current() ? 'Exit fullscreen' : 'Enter fullscreen'
    button.setAttribute('aria-label', button.title)
  }
  sync()
  document.addEventListener('fullscreenchange', sync)
  document.addEventListener('webkitfullscreenchange', sync)
  button.onclick = async () => {
    try {
      if (current()) await exit.call(document)
      else await enter.call(root)
    } catch {
      $('#status').textContent = 'Fullscreen blocked by browser'
      setTimeout(() => ($('#status').textContent = ''), 3000)
    }
  }
  if (import.meta.env.PROD && 'serviceWorker' in navigator) {
    navigator.serviceWorker
      .register('./sw.js')
      .then(() => navigator.serviceWorker.ready)
      .then(() => {
        $('#offline').textContent = 'Ready for offline play'
      })
      .catch(() => {
        $('#offline').textContent = 'Offline storage unavailable'
      })
  }
}

const key = 'cts2.records.v1'
let history = {},
  saved = true
function read() {
  try {
    const data = JSON.parse(localStorage.getItem(key))
    if (!saved) return
    if (data && typeof data === 'object' && !Array.isArray(data)) history = data
  } catch {
    saved = false
  }
}
function metrics(parent, entries) {
  parent.replaceChildren(
    ...entries.map(([label, value]) => {
      const cell = document.createElement('div')
      const dt = document.createElement('dt'),
        dd = document.createElement('dd')
      dt.textContent = label
      dd.textContent = value
      cell.append(dt, dd)
      return cell
    }),
  )
}
export function showRecords() {
  read()
  const list = $('#records')
  list.replaceChildren()
  let wins = 0
  for (const level of levels) {
    const item = history[level.name]
    const title = document.createElement('h3')
    const count = Number(item?.wins) || 0
    wins += count
    title.textContent =
      level.name + ' · ' + count + (count === 1 ? ' safe' : ' safes')
    list.append(title)
    if (!count) continue
    const row = document.createElement('dl')
    metrics(row, [
      ['Fastest', duration(item.fastest)],
      ['Least travel', Number(item.shortest).toFixed(2)],
      ['Best error', Number(item.precise).toFixed(2)],
      ['Streak', item.streak],
    ])
    list.append(row)
  }
  $('#total').textContent = wins
    ? wins + ' safe' + (wins === 1 ? '' : 's') + ' cracked'
    : 'Crack a safe to set your first record.'
  $('#storage').textContent = saved
    ? 'Saved in this browser.'
    : 'Storage unavailable. Records last for this session.'
  $('#statistics').showModal()
}

export function score(level, run) {
  read()
  const old = history[level.name]
  history[level.name] = record(old, run)
  try {
    localStorage.setItem(key, JSON.stringify(history))
  } catch {
    saved = false
  }
  $('#personal').textContent =
    level.name +
    ' · ' +
    (!old
      ? 'First safe cracked'
      : run.ms < old.fastest
        ? 'New best time'
        : run.rotations < old.shortest
          ? 'Fewest rotations'
          : run.error < old.precise
            ? 'Best precision'
            : run.overshoots === 0
              ? 'Clean run'
              : 'Safe #' + history[level.name].wins)
  metrics($('#score'), [
    ['Time', duration(run.ms)],
    ['Rotations', run.rotations.toFixed(2)],
    ['Overshoots', run.overshoots],
    ['Avg. error', run.error.toFixed(2)],
  ])
}
