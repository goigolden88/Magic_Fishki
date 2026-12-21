// Монтаж ролика (scripts/promo.ts — вход). Каждый кадр ролика (30 в секунду) собирает тот же Chrome: страница-
// «съёмочная площадка» ставит кадры записи в рамки телефонов (один, два или три в ряд), двигает камеру (наезд на
// точку экрана), рисует плашку подписи, вспышку склейки и заставки — шрифты и цвета как у приложения. Кадры
// считаются по номеру, а не по часам: движение ровное и от скорости машины не зависит. Склейки — встык, по долям
// музыки (phone.ts, BEAT). Готовые кадры кодирует ffmpeg; звук — sound.ts.
import { spawn } from 'node:child_process'
import { mkdir, readFile, writeFile } from 'node:fs/promises'
import { join, resolve } from 'node:path'
import { sleep, type Cdp } from './chrome.ts'
import { SCREEN, type Layout, type Shot } from './phone.ts'

export const FRAME = { width: 1080, height: 1920, fps: 30 }
export const COLORS = { bg: '#101217', card: '#181b22', line: '#313746', text: '#eceef3', muted: '#8c94a5', accent: '#5b9dff', gold: '#e7b84a', felt: '#17603f', red: '#c62828' }

type Box = { x: number; y: number; w: number; h: number }
const INSET = { x: 35, y: 1170, w: 1010 } // крупный план под рядом телефонов

// Рамки телефонов в кадре: один — крупно, два и три — в ряд; height — высота экрана телефона в точках
export function boxes(layout: Layout, count: number, height: number, inset = false): Box[] {
  const ratio = height / SCREEN.width
  if (layout === 'one' || count === 1) {
    const w = 716
    return [{ x: (FRAME.width - w) / 2, y: 318 + (1550 - w * ratio) / 2, w, h: w * ratio }]
  }
  const w = count === 2 ? 506 : 338
  const gap = count === 2 ? 28 : 14
  const x0 = (FRAME.width - count * w - (count - 1) * gap) / 2
  const y = count === 2 ? 470 : inset ? 356 : 610
  return Array.from({ length: count }, (_, i) => ({ x: x0 + i * (w + gap), y, w, h: w * ratio }))
}

// Что нарисовать в одном кадре ролика
type Draw = {
  phones: { src: string; box: Box; label: string; hot: boolean }[]
  inset: { src: string; box: Box; top: number } | null // крупный план: полоса экрана одного телефона под рядом
  cam: { scale: number; ox: number; oy: number; tx: number; ty: number }
  caption: { text: string; gold: boolean; k: number } | null
  flash: number
  card: { html: string; at: number } | null
}

const STAGE = (fonts: string) => `<!doctype html><meta charset="utf-8"><style>
  @font-face { font-family: 'Golos Text'; src: url('${fonts}/golos-text.woff2') format('woff2'); font-weight: 400 700; }
  @font-face { font-family: 'Geologica'; src: url('${fonts}/geologica.woff2') format('woff2'); font-weight: 400 700; }
  * { box-sizing: border-box; margin: 0; padding: 0; }
  html, body { width: ${FRAME.width}px; height: ${FRAME.height}px; overflow: hidden; background: ${COLORS.bg}; font-family: 'Golos Text', system-ui, sans-serif; color: ${COLORS.text}; }
  #bg { position: absolute; inset: 0; background:
    radial-gradient(1000px 760px at 88% -6%, rgb(91 157 255 / 0.20), transparent 70%),
    radial-gradient(1100px 900px at -8% 108%, rgb(23 96 63 / 0.55), transparent 70%),
    linear-gradient(180deg, #0c0e13, #151a24); }
  #stage { position: absolute; inset: 0; will-change: transform; }
  .phone { position: absolute; display: none; }
  .phone img { position: absolute; inset: 0; width: 100%; height: 100%; display: block; }
  .phone .rim { position: absolute; pointer-events: none; border-style: solid; border-color: #04060a; box-shadow: 0 0 0 2px #2c3446, 0 30px 80px rgb(0 0 0 / 0.6); }
  .phone .screen { position: absolute; inset: 0; overflow: hidden; background: ${COLORS.bg}; }
  .phone .label { position: absolute; left: 0; right: 0; display: flex; justify-content: center; }
  .phone.hot .rim { box-shadow: 0 0 0 3px ${COLORS.accent}, 0 30px 80px rgb(0 0 0 / 0.6); }
  .phone.hot .label span { background: ${COLORS.accent}; color: #07101f; }
  #inset { position: absolute; display: none; overflow: hidden; border-radius: 34px; box-shadow: 0 0 0 3px ${COLORS.accent}, 0 30px 80px rgb(0 0 0 / 0.6); background: ${COLORS.bg}; }
  #inset img { position: absolute; left: 0; width: 100%; display: block; }
  .phone .label span { padding: 0 22px; border-radius: 999px; background: rgb(255 255 255 / 0.10); font-weight: 600; white-space: nowrap; }
  #caption { position: absolute; left: 0; right: 0; top: 36px; height: 250px; display: none; align-items: center; justify-content: center; }
  #caption div { max-width: 1010px; padding: 20px 42px 24px; border-radius: 30px; font-family: 'Geologica', sans-serif; font-size: 60px; line-height: 1.14; font-weight: 700; letter-spacing: -0.01em; text-align: center; box-shadow: 0 14px 44px rgb(0 0 0 / 0.5); }
  #caption.plain div { background: ${COLORS.card}; color: ${COLORS.text}; border: 2px solid ${COLORS.line}; }
  #caption.gold div { background: ${COLORS.gold}; color: #171204; }
  #flash { position: absolute; inset: 0; background: #fff; opacity: 0; pointer-events: none; }
  #card { position: absolute; inset: 0; display: none; }
</style>
<div id="bg"></div>
<div id="stage">${[0, 1, 2].map(() => `<div class="phone"><div class="screen"><img></div><div class="rim"></div><div class="label"><span></span></div></div>`).join('')}<div id="inset"><img></div></div>
<div id="caption"><div></div></div>
<div id="card"></div>
<div id="flash"></div>
<script>
  const phones = [...document.querySelectorAll('.phone')]
  const stage = document.getElementById('stage'), caption = document.getElementById('caption'), flash = document.getElementById('flash'), card = document.getElementById('card')
  let cardHtml = null
  const inset = document.getElementById('inset')
  window.draw = async (d) => {
    const waits = []
    if (d.inset) {
      const img = inset.firstChild
      if (img.dataset.src !== d.inset.src) { img.dataset.src = d.inset.src; img.src = d.inset.src; waits.push(img.decode().catch(() => undefined)) }
      Object.assign(inset.style, { display: 'block', left: d.inset.box.x + 'px', top: d.inset.box.y + 'px', width: d.inset.box.w + 'px', height: d.inset.box.h + 'px' })
      img.style.top = -d.inset.top + 'px'
    } else inset.style.display = 'none'
    phones.forEach((el, i) => {
      const p = d.phones[i]
      if (!p) { el.style.display = 'none'; return }
      const img = el.querySelector('img')
      if (img.dataset.src !== p.src) {
        img.dataset.src = p.src
        img.src = p.src
        waits.push(img.decode().catch(() => undefined))
      }
      const rim = Math.round(p.box.w / 55), radius = Math.round(p.box.w / 15.5)
      el.classList.toggle('hot', p.hot)
      Object.assign(el.style, { display: 'block', left: p.box.x + 'px', top: p.box.y + 'px', width: p.box.w + 'px', height: p.box.h + 'px' })
      el.querySelector('.screen').style.borderRadius = radius + 'px'
      Object.assign(el.querySelector('.rim').style, { inset: -rim + 'px', borderWidth: rim + 'px', borderRadius: radius + rim + 'px' })
      const label = el.querySelector('.label')
      label.style.display = p.label ? 'flex' : 'none'
      const size = p.box.w > 600 ? 30 : p.box.w > 400 ? 30 : 26
      Object.assign(label.style, { top: -(rim + size * 2.3) + 'px', fontSize: size + 'px', lineHeight: size * 1.8 + 'px' })
      label.firstChild.textContent = p.label
    })
    stage.style.display = d.card ? 'none' : 'block'
    stage.style.transformOrigin = d.cam.ox + 'px ' + d.cam.oy + 'px'
    stage.style.transform = 'translate(' + d.cam.tx + 'px,' + d.cam.ty + 'px) scale(' + d.cam.scale + ')'
    if (d.caption && d.caption.k > 0) {
      caption.style.display = 'flex'
      caption.className = d.caption.gold ? 'gold' : 'plain'
      caption.firstChild.innerHTML = d.caption.text
      caption.style.opacity = Math.min(1, d.caption.k * 1.4)
      caption.style.transform = 'translateY(' + (1 - d.caption.k) * -28 + 'px) scale(' + (0.94 + 0.06 * d.caption.k) + ')'
    } else caption.style.display = 'none'
    flash.style.opacity = d.flash
    if (d.card) {
      if (cardHtml !== d.card.html) { cardHtml = d.card.html; card.innerHTML = d.card.html; await document.fonts.ready }
      card.style.display = 'block'
      document.getAnimations().forEach((a) => { a.pause(); a.currentTime = d.card.at * 1000 })
    } else { card.style.display = 'none'; if (cardHtml !== null) { cardHtml = null; card.innerHTML = '' } }
    await Promise.all(waits)
    await new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(() => done(true))))
    return true
  }
</script>`

const esc = (text: string) => text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/\|/g, '<br>')
const ease = (t: number) => (t <= 0 ? 0 : t >= 1 ? 1 : t * t * (3 - 2 * t))
const clamp = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v))

export class Stage {
  private cdp: Cdp
  private session: string

  private constructor(cdp: Cdp, session: string) {
    this.cdp = cdp
    this.session = session
  }

  static async open(cdp: Cdp, work: string): Promise<Stage> {
    // Своё хранилище — мимо cdp.createContext: его контексты сцена закрывает за собой, а площадка нужна до конца
    const { browserContextId } = await cdp.send<{ browserContextId: string }>('Target.createBrowserContext')
    const { targetId } = await cdp.send<{ targetId: string }>('Target.createTarget', { url: 'about:blank', browserContextId })
    const { sessionId } = await cdp.send<{ sessionId: string }>('Target.attachToTarget', { targetId, flatten: true })
    await cdp.send('Page.enable', {}, sessionId)
    await cdp.send('Emulation.setDeviceMetricsOverride', { width: FRAME.width, height: FRAME.height, deviceScaleFactor: 1, mobile: false }, sessionId)
    const file = resolve(work, 'stage.html')
    await writeFile(file, STAGE('file://' + resolve('src/fonts')))
    await cdp.send('Page.navigate', { url: 'file://' + file }, sessionId)
    await sleep(400)
    const stage = new Stage(cdp, sessionId)
    await stage.eval(`document.fonts.load("700 60px Geologica").then(() => document.fonts.load("600 30px 'Golos Text'")).then(() => true)`)
    return stage
  }

  private async eval(expression: string): Promise<void> {
    const r = await this.cdp.send<{ exceptionDetails?: { exception?: { description?: string }; text: string } }>('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true }, this.session)
    if (r.exceptionDetails) throw new Error('Площадка: ' + (r.exceptionDetails.exception?.description ?? r.exceptionDetails.text))
  }

  async frame(draw: Draw, format: 'jpeg' | 'png'): Promise<Buffer> {
    await this.eval(`window.draw(${JSON.stringify(draw)})`)
    const { data } = await this.cdp.send<{ data: string }>('Page.captureScreenshot', format === 'png' ? { format } : { format, quality: 94 }, this.session)
    return Buffer.from(data, 'base64')
  }
}

// Кадр плана в момент at (секунды от его начала): какие кадры записи, где камера, какая плашка
function drawOf(shot: Shot, at: number, captionK: number, captionOn: boolean): Draw {
  if (!shot.take) return { phones: [], inset: null, cam: { scale: 1, ox: 0, oy: 0, tx: 0, ty: 0 }, caption: null, flash: 0, card: { html: shot.card ?? '', at } }
  const take = shot.take
  const show = shot.show ?? take.tracks.map((_, i) => i)
  const layout: Layout = show.length === 1 ? 'one' : show.length === 2 ? 'duo' : 'trio'
  const place = boxes(layout, show.length, take.height, !!shot.inset)
  const t = shot.from + (at / shot.length) * (shot.to - shot.from)
  const phones = show.map((index, i) => {
    const track = take.tracks[index]
    let frame = track[0]
    for (const f of track) {
      if (f.at > t) break
      frame = f
    }
    const label = shot.labels ? (shot.labels[i] ?? '') : show.length > 1 ? take.names[index] : ''
    return { src: 'file://' + resolve(take.dir, frame.file), box: place[i], label, hot: !!shot.inset && shot.inset.phone === i }
  })
  // Крупный план под рядом телефонов: полоса экрана одного из них во всю ширину кадра
  let inset: Draw['inset'] = null
  if (shot.inset) {
    const k = INSET.w / SCREEN.width
    const h = shot.inset.h ?? 250
    let y = shot.inset.y ?? 0
    if (shot.inset.on) {
      // Середина блока — средняя по кадрам записи вокруг этого момента: камера идёт за ним плавно
      const near = take.tracks[show[shot.inset.phone]].filter((f) => f.y !== undefined && f.at >= shot.from - 0.01 && f.at <= shot.to + 0.01 && Math.abs(f.at - t) < 0.3)
      if (near.length) y = near.reduce((sum, f) => sum + (f.y as number), 0) / near.length - h / 2 + (shot.inset.dy ?? 0)
    }
    inset = { src: phones[shot.inset.phone].src, box: { ...INSET, h: h * k }, top: Math.round(clamp(y, 0, take.height - h) * k) }
  }
  // Камера: лёгкий дрейф у каждого плана; наезд — к точке экрана телефона
  const p = at / shot.length
  let cam = { scale: 1 + 0.018 * p, ox: FRAME.width / 2, oy: 1000, tx: 0, ty: 0 }
  if (shot.zoom) {
    const box = place[shot.zoom.phone ?? 0]
    const k = box.w / SCREEN.width
    const fx = box.x + shot.zoom.x * k
    const fy = box.y + shot.zoom.y * k
    const e = shot.zoom.hold ? 1 : ease((p - 0.12) / 0.5)
    const scale = 1 + (shot.zoom.scale - 1) * e + 0.02 * p
    // Точка наезда уходит к середине кадра, но рамка не отрывается от краёв больше нужного
    cam = { scale, ox: fx, oy: fy, tx: (FRAME.width / 2 - fx) * e * 0.85, ty: (1060 - fy) * e * 0.85 }
  }
  const punch = shot.flash ? clamp(1 - at / 0.22, 0, 1) : 0
  cam.scale *= 1 + 0.035 * punch * punch
  return {
    phones,
    inset,
    cam,
    caption: captionOn && shot.caption ? { text: esc(shot.caption), gold: !!shot.gold, k: captionK } : null,
    flash: shot.flash ? 0.55 * clamp(1 - at / 0.2, 0, 1) ** 2 : 0,
    card: null,
  }
}

export function startsOf(shots: Shot[]): number[] {
  const starts: number[] = []
  let at = 0
  for (const shot of shots) {
    starts.push(at)
    at += shot.length
  }
  return starts
}

// Все планы → кадры ролика в dir; чистые кадры для портфолио (shot.still) — в stills. Возвращает длину, с
export async function render(stage: Stage, shots: Shot[], dir: string, stills: string): Promise<number> {
  await mkdir(dir, { recursive: true })
  const starts = startsOf(shots)
  const total = starts[starts.length - 1] + shots[shots.length - 1].length
  const frames = Math.round(total * FRAME.fps)
  let index = 0
  let last = ''
  let data: Buffer = Buffer.alloc(0)
  for (let n = 0; n < frames; n++) {
    const time = n / FRAME.fps
    while (index + 1 < shots.length && time >= starts[index + 1] - 1e-6) index++
    const shot = shots[index]
    const at = time - starts[index]
    // Плашка: появляется в начале своей череды планов с тем же текстом и уходит в её конце
    let from = index
    while (from > 0 && shots[from - 1].caption === shot.caption && !!shots[from - 1].take) from--
    let to = index
    while (to + 1 < shots.length && shots[to + 1].caption === shot.caption && !!shots[to + 1].take) to++
    const since = time - starts[from]
    const left = starts[to] + shots[to].length - time
    const k = Math.min(ease(since / 0.2), ease(left / 0.13))
    const draw = drawOf(shot, at, k, true)
    const key = JSON.stringify(draw)
    if (key !== last) {
      data = await stage.frame(draw, 'jpeg')
      last = key
    }
    await writeFile(join(dir, `f${String(n + 1).padStart(6, '0')}.jpg`), data)
    if (n % 150 === 0) console.log(`  кадры: ${n}/${frames}`)
  }
  for (const shot of shots) {
    if (!shot.still) continue
    const file = join(stills, shot.still + '.png')
    await writeFile(file, await stage.frame({ ...drawOf({ ...shot, zoom: undefined, flash: false }, shot.length * 0.999, 0, false), cam: { scale: 1, ox: 0, oy: 0, tx: 0, ty: 0 } }, 'png'))
    console.log('  чистый кадр', file)
  }
  return total
}

// Раскадровка для пробы: по кадру из середины каждого плана, одним PNG
export async function storyboard(stage: Stage, shots: Shot[], dir: string, file: string): Promise<void> {
  await mkdir(dir, { recursive: true })
  let count = 0
  for (const shot of shots) {
    // Длинный план — тремя кадрами, короткий — одним
    for (const p of shot.length >= 2.5 ? [0.3, 0.62, 0.94] : shot.length >= 1.5 ? [0.4, 0.94] : [0.9]) {
      await writeFile(join(dir, `s${String(++count).padStart(3, '0')}.jpg`), await stage.frame(drawOf(shot, shot.length * p, 1, true), 'jpeg'))
    }
  }
  const columns = Math.min(8, count)
  const rows = Math.ceil(count / columns)
  await run('ffmpeg', ['-y', '-loglevel', 'error', '-framerate', '1', '-i', join(dir, 's%03d.jpg'), '-vf', `scale=270:480,tile=${columns}x${rows}`, '-frames:v', '1', file])
}

export function run(command: string, args: string[]): Promise<string> {
  return new Promise((done, reject) => {
    const child = spawn(command, args, { stdio: ['ignore', 'pipe', 'pipe'] })
    let out = ''
    let err = ''
    child.stdout.on('data', (chunk: Buffer) => (out += chunk.toString()))
    child.stderr.on('data', (chunk: Buffer) => (err += chunk.toString()))
    child.on('error', () => reject(new Error(`Не запустился ${command} — он нужен для монтажа ролика`)))
    child.on('exit', (code) => (code === 0 ? done(out + err) : reject(new Error(`${command} — код ${code}:\n${err.slice(-1500)}`))))
  })
}

// Кадры → картинка ролика без звука
export async function encode(dir: string, seconds: number, out: string): Promise<void> {
  await run('ffmpeg', [
    '-y', '-loglevel', 'error', '-framerate', String(FRAME.fps), '-i', join(dir, 'f%06d.jpg'),
    '-vf', `fade=t=in:st=0:d=0.2,fade=t=out:st=${(seconds - 0.5).toFixed(3)}:d=0.5,format=yuv420p`,
    '-t', seconds.toFixed(3), '-r', String(FRAME.fps), '-c:v', 'libx264', '-preset', 'slow', '-crf', '20', '-profile:v', 'high', '-an', out,
  ])
}

export async function fileSize(file: string): Promise<number> {
  return (await readFile(file)).length
}
