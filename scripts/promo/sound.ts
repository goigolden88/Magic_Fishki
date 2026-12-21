// Звук ролика (scripts/promo.ts — вход): музыка своя, считается здесь же по нотам — чужих записей нет, прав ни у
// кого спрашивать не надо. Без голоса. 120 ударов в минуту, ля минор, четыре аккорда по кругу: клавиши, бас,
// барабаны, колокольчик. Музыка идёт за монтажом: у каждого плана своё настроение (Mood) — тихое вступление,
// ровный ход, плотнее на особых функциях, вдвое чаще на быстром монтаже, аккорд в конце; на склейках с акцентом —
// удар (перед ним барабаны на долю замолкают), «свуш», щелчок или звон фишек.
// Сведение — ffmpeg: громкость итога — −14 LUFS.
import { spawn } from 'node:child_process'
import { writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import { run, startsOf } from './film.ts'
import { BEAT, type Accent, type Mood, type Shot } from './phone.ts'

const RATE = 44100
const BAR = 4 * BEAT
const TAU = 2 * Math.PI
const hz = (midi: number) => 440 * 2 ** ((midi - 69) / 12)

// Аккорды по тактам: ля минор — фа мажор — до мажор — соль мажор (бас, ноты клавиш)
const CHORDS: { bass: number; keys: number[] }[] = [
  { bass: 45, keys: [60, 64, 67, 72] },
  { bass: 41, keys: [60, 65, 69, 72] },
  { bass: 48, keys: [60, 64, 67, 71] },
  { bass: 43, keys: [59, 62, 67, 71] },
]
// Мелодия колокольчика на четыре такта: [такт, доля, нота, длина в долях]
const TUNE: [number, number, number, number][] = [
  [0, 0, 76, 1], [0, 1.5, 79, 0.5], [0, 2, 81, 1.5], [1, 0, 79, 1], [1, 1.5, 77, 0.5], [1, 2, 76, 2],
  [2, 0, 72, 1], [2, 1.5, 76, 0.5], [2, 2, 79, 1.5], [3, 0.5, 74, 0.5], [3, 1, 79, 1], [3, 2, 83, 2],
]

type Event = { at: number; kind: Exclude<Accent, null> }
type Section = { from: number; to: number; mood: Mood }

export async function compose(seconds: number, sections: Section[], events: Event[], file: string): Promise<void> {
  const total = Math.ceil((seconds + 0.5) * RATE)
  const left = new Float32Array(total)
  const right = new Float32Array(total)
  let seed = 20261221
  const noise = () => ((seed = (seed * 1664525 + 1013904223) >>> 0) / 2 ** 31 - 1)
  const moodAt = (at: number): Mood => sections.find((s) => at >= s.from - 1e-6 && at < s.to - 1e-6)?.mood ?? 'end'
  const hits = events.filter((e) => e.kind === 'hit').map((e) => e.at)
  const muted = (at: number) => hits.some((h) => at >= h - BEAT - 1e-6 && at < h - 1e-6) // доля тишины перед ударом

  // Нота: wave(t) — звук одной ноты с её огибающей, t — секунды от начала; pan −1…1
  const put = (at: number, length: number, gain: number, pan: number, wave: (t: number) => number) => {
    const from = Math.round(at * RATE)
    if (from < 0) return
    const count = Math.round(length * RATE)
    const l = gain * Math.sqrt((1 - pan) / 2)
    const r = gain * Math.sqrt((1 + pan) / 2)
    for (let i = 0; i < count && from + i < total; i++) {
      const t = i / RATE
      const edge = Math.min(1, t / 0.004, (length - t) / 0.03) // без щелчков на краях
      const v = wave(t) * edge
      left[from + i] += v * l
      right[from + i] += v * r
    }
  }
  const keys = (at: number, midi: number, beats: number, gain: number, pan: number) => {
    const f = hz(midi)
    put(at, beats * BEAT + 0.25, gain, pan, (t) => (Math.sin(TAU * f * t) + 0.4 * Math.sin(TAU * 2 * f * t) * Math.exp(-5 * t) + 0.12 * Math.sin(TAU * 3 * f * t) * Math.exp(-9 * t)) * Math.exp(-3.8 * t))
  }
  const pad = (at: number, midi: number, gain: number, pan: number, length = BAR) => {
    const f = hz(midi)
    put(at, length, gain, pan, (t) => (Math.sin(TAU * f * t) + 0.5 * Math.sin(TAU * f * 1.004 * t)) * Math.min(1, t / 0.4) * Math.min(1, (length - t) / 0.4))
  }
  const bass = (at: number, midi: number, beats: number, gain: number) => {
    const f = hz(midi)
    put(at, beats * BEAT, gain, 0, (t) => Math.tanh(1.8 * (Math.sin(TAU * f * t) + 0.35 * Math.sin(TAU * 2 * f * t))) * Math.exp(-2.6 * t))
  }
  const bell = (at: number, midi: number, beats: number, gain: number, pan: number) => {
    const f = hz(midi)
    put(at, beats * BEAT + 0.3, gain, pan, (t) => (Math.sin(TAU * f * t) + 0.45 * Math.sin(TAU * 4 * f * t) * Math.exp(-22 * t)) * Math.exp(-6.5 * t))
  }
  const kick = (at: number, gain: number) => put(at, 0.3, gain, 0, (t) => Math.sin(TAU * (46 * t + ((120 - 46) / 30) * (1 - Math.exp(-30 * t)))) * Math.exp(-12 * t))
  // Шум через простые фильтры: low — срез низа (0…1, больше — тоньше звук), smooth — сглаживание верха
  const hiss = (at: number, length: number, gain: number, pan: number, decay: number, low: number, smooth: number) => {
    let slow = 0
    let soft = 0
    put(at, length, gain, pan, (t) => {
      const n = noise()
      slow += low * (n - slow)
      soft += smooth * (n - slow - soft)
      return soft * Math.exp(-decay * t)
    })
  }
  const clap = (at: number, gain: number) => {
    for (const d of [0, 0.011, 0.023]) hiss(at + d, 0.14, gain * (d ? 0.6 : 1), -0.05, 34, 0.3, 0.55)
  }

  const bars = Math.ceil(seconds / BAR)
  for (let bar = 0; bar < bars; bar++) {
    const at = bar * BAR
    const chord = CHORDS[bar % 4]
    for (let step = 0; step < 16; step++) {
      const t = at + (step * BEAT) / 4
      if (t >= seconds) break
      const mood = moodAt(t)
      const beat = step / 4
      const quiet = muted(t)
      if (mood === 'end') continue
      // Клавиши: аккорд на первую долю и два сбитых — на всех настроениях, кроме вступления (там — только первый)
      const stab = mood === 'intro' ? [0] : mood === 'fast' ? [0, 1.5, 2.5, 3.5] : [0, 1.5, 3]
      if (stab.includes(beat)) chord.keys.forEach((midi, n) => keys(t, midi, 0.75, beat === 0 ? 0.2 : 0.14, (n - 1.5) * 0.3))
      if (mood === 'intro') continue
      if (quiet) continue
      // Барабаны
      const kicks = mood === 'fast' ? [0, 1, 2, 3] : mood === 'special' ? [0, 1.5, 2, 3.25] : [0, 2, 2.5]
      if (kicks.includes(beat)) kick(t, beat === 2.5 || beat === 3.25 ? 0.3 : 0.5)
      if (beat === 1 || beat === 3) clap(t, mood === 'groove' ? 0.38 : 0.46)
      const sixteenth = mood === 'special' || mood === 'fast'
      if (step % 2 === 0 || sixteenth) hiss(t, 0.05, step % 4 === 2 ? 0.13 : step % 2 ? 0.05 : 0.08, 0.25, 80, 0.8, 0.9)
      // Бас
      const line: [number, number, number][] = mood === 'groove' ? [[0, 0, 1.2], [1.5, 0, 0.5], [2, 0, 1], [3.5, 7, 0.5]] : [[0, 0, 0.5], [0.75, 0, 0.25], [1.5, 12, 0.5], [2, 0, 0.5], [2.75, 7, 0.25], [3.5, 12, 0.5]]
      for (const [b, up, beats] of line) if (b === beat) bass(t, chord.bass + up, beats, 0.3)
      // Колокольчик: мелодия на ровном ходу через четыре такта, перебор аккорда — на особых функциях и монтаже
      if (mood === 'groove' && Math.floor(bar / 4) % 2 === 1) {
        for (const [inBar, b, midi, beats] of TUNE) if (inBar === bar % 4 && b === beat) bell(t, midi, beats, 0.13, 0.2)
      }
      if (sixteenth && step % 2 === 0) bell(t, chord.keys[[0, 2, 1, 3, 2, 1, 3, 2][step / 2]] + 12, 0.5, 0.075, step % 4 ? -0.35 : 0.35)
    }
    if (moodAt(at) !== 'end') chord.keys.slice(0, 3).forEach((midi, n) => pad(at, midi, 0.04, (1 - n) * 0.5))
  }
  // Финал: аккорд ля минор с басом — звенит до конца
  const end = sections.find((s) => s.mood === 'end')
  if (end) {
    for (const [n, midi] of [57, 60, 64, 69, 76].entries()) keys(end.from, midi, 6, 0.24, (n - 2) * 0.25)
    bass(end.from, 33, 5, 0.34)
    pad(end.from, 57, 0.06, -0.3, Math.max(1, end.to - end.from))
    pad(end.from, 64, 0.05, 0.3, Math.max(1, end.to - end.from))
    bell(end.from + BEAT, 81, 3, 0.12, 0.2)
    bell(end.from + 2 * BEAT, 88, 4, 0.1, -0.2)
  }
  // Акценты склеек
  for (const e of events) {
    if (e.kind === 'hit') {
      // Удар: низкий толчок, хлопок и шумовой хвост; перед ним — нарастающий «вдох»
      put(e.at - 0.42, 0.42, 0.3, 0, (t) => noise() * (t / 0.42) ** 3 * 0.8)
      put(e.at, 0.9, 0.75, 0, (t) => Math.sin(TAU * (38 * t + ((90 - 38) / 16) * (1 - Math.exp(-16 * t)))) * Math.exp(-5 * t))
      clap(e.at, 0.6)
      hiss(e.at, 1.1, 0.4, 0, 4.5, 0.6, 0.8)
      for (const [n, midi] of [69, 76, 81].entries()) bell(e.at, midi, 2, 0.13, (n - 1) * 0.5)
    } else if (e.kind === 'whoosh') {
      let slow = 0
      put(e.at - 0.32, 0.5, 0.42, 0, (t) => {
        const k = t < 0.32 ? (t / 0.32) ** 2 : Math.exp(-14 * (t - 0.32))
        slow += (0.04 + 0.5 * Math.min(1, t / 0.32)) * (noise() - slow)
        return slow * k
      })
    } else if (e.kind === 'tick') {
      put(e.at, 0.07, 0.3, 0.1, (t) => Math.sin(TAU * 1900 * t) * Math.exp(-70 * t))
      hiss(e.at, 0.04, 0.22, 0.1, 90, 0.7, 0.9)
    } else {
      // Фишки: три коротких звона подряд
      for (const [n, f] of [3100, 3900, 3400].entries()) put(e.at + n * 0.045, 0.09, 0.16, n % 2 ? 0.3 : -0.2, (t) => (Math.sin(TAU * f * t) + 0.5 * Math.sin(TAU * f * 1.51 * t)) * Math.exp(-55 * t))
    }
  }
  // Громкость: мягкий ограничитель, пик — 0,7; в конце звук уходит за 1,6 с
  let peak = 0
  for (let i = 0; i < total; i++) peak = Math.max(peak, Math.abs(Math.tanh(left[i])), Math.abs(Math.tanh(right[i])))
  const out = Buffer.alloc(44 + total * 4)
  out.write('RIFF', 0, 'latin1')
  out.writeUInt32LE(36 + total * 4, 4)
  out.write('WAVEfmt ', 8, 'latin1')
  out.writeUInt32LE(16, 16)
  out.writeUInt16LE(1, 20)
  out.writeUInt16LE(2, 22)
  out.writeUInt32LE(RATE, 24)
  out.writeUInt32LE(RATE * 4, 28)
  out.writeUInt16LE(4, 32)
  out.writeUInt16LE(16, 34)
  out.write('data', 36, 'latin1')
  out.writeUInt32LE(total * 4, 40)
  for (let i = 0; i < total; i++) {
    const t = i / RATE
    const fade = Math.min(1, t / 0.05, Math.max(0, (seconds - t) / 1.6))
    const k = (0.7 / peak) * fade * 32767
    out.writeInt16LE(Math.round(Math.tanh(left[i]) * k), 44 + i * 4)
    out.writeInt16LE(Math.round(Math.tanh(right[i]) * k), 46 + i * 4)
  }
  await writeFile(file, out)
}

const TARGET = 'I=-14:TP=-1.5:LRA=11'

// Картинка + музыка по планам → mp4 (H.264 + AAC). Громкость — в два прохода: замер, затем ровное усиление
export async function score(video: string, shots: Shot[], seconds: number, dir: string, out: string): Promise<void> {
  const starts = startsOf(shots)
  const sections: Section[] = shots.map((s, i) => ({ from: starts[i], to: starts[i] + s.length, mood: s.mood ?? 'groove' }))
  const events: Event[] = shots.flatMap((s, i) => (s.accent ? [{ at: starts[i], kind: s.accent }] : []))
  const music = join(dir, 'music.wav')
  await compose(seconds, sections, events, music)
  const measured = await new Promise<string>((done, reject) => {
    const child = spawn('ffmpeg', ['-hide_banner', '-nostats', '-i', music, '-af', `loudnorm=${TARGET}:print_format=json`, '-f', 'null', '-'], { stdio: ['ignore', 'ignore', 'pipe'] })
    let err = ''
    child.stderr.on('data', (chunk: Buffer) => (err += chunk.toString()))
    child.on('error', reject)
    child.on('exit', (code) => (code === 0 ? done(err) : reject(new Error('ffmpeg (замер громкости):\n' + err.slice(-1200)))))
  })
  const m = JSON.parse(measured.slice(measured.lastIndexOf('{'))) as Record<string, string>
  const norm = `loudnorm=${TARGET}:measured_I=${m.input_i}:measured_TP=${m.input_tp}:measured_LRA=${m.input_lra}:measured_thresh=${m.input_thresh}:offset=${m.target_offset}:linear=true`
  await run('ffmpeg', [
    '-y', '-loglevel', 'error', '-i', video, '-i', music, '-af', `${norm},aresample=44100`,
    '-map', '0:v', '-map', '1:a', '-t', seconds.toFixed(3), '-c:v', 'copy', '-c:a', 'aac', '-b:a', '160k', '-movflags', '+faststart', out,
  ])
}
