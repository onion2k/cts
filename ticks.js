import { tickPitch } from './combination.js'

// A brief impulse followed by two damped metal resonances. Reuse the sample
// across notches and cap the rate so a fast flick doesn't become a buzz.
export function ratchet(context, output) {
  const buffer = context.createBuffer(
    1,
    Math.ceil(context.sampleRate * 0.037),
    context.sampleRate,
  )
  const samples = buffer.getChannelData(0)
  for (let i = 0; i < samples.length; i++) {
    const t = i / context.sampleRate
    samples[i] =
      0.055 * (Math.random() - 0.5) * Math.exp(-t * 1700) +
      0.036 * Math.sin(2 * Math.PI * 960 * t) * Math.exp(-t * 230) +
      0.019 * Math.sin(2 * Math.PI * 2710 * t) * Math.exp(-t * 420)
  }
  let last = -1
  return (distance, range, listening) => {
    if (context.currentTime - last < 0.03) return
    last = context.currentTime
    const sound = context.createBufferSource()
    sound.buffer = buffer
    sound.playbackRate.value =
      1 + (tickPitch(distance, range) - 1) * (listening ? 2.5 : 1)
    sound.connect(output)
    sound.start()
    return true
  }
}
