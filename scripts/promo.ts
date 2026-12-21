// Ролик о приложении (docs/ролик/сценарий.md): вертикальное видео 1080 × 1920 из живых экранов.
// Собирает сайт, поднимает vite preview (порт 4174) и сервер комнат для съёмки (wrangler dev со
// scripts/promo/worker.ts: тот же server/, плюс заказанная колода и сдвиг часов), ведёт «телефоны» в Chrome без
// окна по сценам из scripts/promo/story.ts — касания и набор пишутся кадрами, с нескольких телефонов сразу, —
// затем собирает кадры ролика (scripts/promo/film.ts), считает музыку по нотам (scripts/promo/sound.ts, без
// голоса и чужих записей) и кодирует ffmpeg. Итог — promo/fishki-promo.mp4 (не в репо; своя папка — переменная
// PROMO_OUT), рядом promo/stills/*.png — ключевые экраны в рамке, без подписей.
// Нужны Chrome (как для снимков; свой путь — переменная CHROME) и ffmpeg. Сбой — код выхода 1.
//
// npm run promo — весь ролик.
// npm run promo -- casino own — только названные сцены: promo/proba.mp4 и раскадровка promo/proba.png.
// npm run promo -- --board live — только раскадровка (без кадров ролика и звука): быстро.
// npm run promo -- --no-build — без пересборки сайта (dist/ уже свежий).
import { spawn, type ChildProcess } from 'node:child_process'
import { mkdir, mkdtemp, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { build, preview } from 'vite'
import { Cdp, launchChrome, sleep } from './promo/chrome.ts'
import { encode, fileSize, render, Stage, startsOf, storyboard } from './promo/film.ts'
import { PASSWORD, PORT, SERVER, SERVER_PORT, type Shot } from './promo/phone.ts'
import { score } from './promo/sound.ts'
import { SCENES, type Studio } from './promo/story.ts'

const OUT = process.env.PROMO_OUT ?? 'promo'

// Сервер комнат съёмки: wrangler dev, своё хранилище во временной папке
async function startServer(state: string): Promise<ChildProcess> {
  const child = spawn(
    'npx',
    ['wrangler', 'dev', '--config', 'scripts/promo/wrangler.toml', '--port', String(SERVER_PORT), '--var', `ROOM_PASSWORD:${PASSWORD}`, '--persist-to', state],
    { stdio: 'ignore', detached: true, env: { ...process.env, WRANGLER_SEND_METRICS: 'false' } },
  )
  const started = Date.now()
  while (Date.now() - started < 60_000) {
    const ok = await fetch(SERVER + '/').then((r) => r.ok, () => false)
    if (ok) return child
    await sleep(500)
  }
  stopServer(child)
  throw new Error('Сервер комнат съёмки не поднялся (wrangler dev)')
}

function stopServer(child: ChildProcess | null): void {
  if (!child?.pid) return
  try {
    process.kill(-child.pid, 'SIGKILL')
  } catch {
    child.kill('SIGKILL')
  }
}

async function main(): Promise<void> {
  const started = Date.now()
  const args = process.argv.slice(2)
  const names = args.filter((a) => !a.startsWith('--'))
  const unknown = names.filter((name) => !SCENES.some((s) => s.name === name))
  if (unknown.length) throw new Error(`Нет такой сцены: ${unknown.join(', ')}. Есть:\n` + SCENES.map((s) => `  ${s.name} — ${s.about}`).join('\n'))
  const chosen = names.length ? SCENES.filter((s) => names.includes(s.name)) : SCENES
  const work = join(OUT, 'work')
  const stills = join(OUT, 'stills')
  await rm(work, { recursive: true, force: true })
  await mkdir(work, { recursive: true })
  await mkdir(stills, { recursive: true })
  if (!args.includes('--no-build')) {
    console.log('Сборка сайта…')
    await build({ logLevel: 'warn' })
  }
  const site = await preview({ preview: { port: PORT, strictPort: true }, logLevel: 'warn' })
  const profile = await mkdtemp(join(tmpdir(), 'fishki-promo-'))
  let chrome: ChildProcess | null = null
  let cdp: Cdp | null = null
  let server: ChildProcess | null = null
  try {
    server = await startServer(join(profile, 'server'))
    const launched = await launchChrome(join(profile, 'chrome'))
    chrome = launched.process
    cdp = await Cdp.connect(launched.url)
    const stage = await Stage.open(cdp, work)
    const shots: Shot[] = []
    for (const scene of chosen) {
      console.log(`Сцена ${scene.name} — ${scene.about}`)
      const studio: Studio = { cdp, work }
      try {
        shots.push(...(await scene.shoot(studio)))
      } finally {
        await cdp.closeContexts()
      }
    }
    const starts = startsOf(shots)
    console.log('Раскладка: ' + shots.map((s, i) => `${starts[i].toFixed(1)} ${s.name}`).join(' · '))
    const proba = names.length > 0
    if (proba) await storyboard(stage, shots, join(work, 'board'), join(OUT, 'proba.png'))
    if (!args.includes('--board')) {
      console.log('Кадры…')
      const seconds = await render(stage, shots, join(work, 'film'), stills)
      console.log('Кодирование и звук…')
      const picture = join(work, 'picture.mp4')
      await encode(join(work, 'film'), seconds, picture)
      const file = join(OUT, proba ? 'proba.mp4' : 'fishki-promo.mp4')
      await score(picture, shots, seconds, work, file)
      console.log(`Готово: ${file} — ${seconds.toFixed(1)} с, ${((await fileSize(file)) / 1024 / 1024).toFixed(1)} МБ, планов ${shots.length}`)
    }
  } finally {
    if (cdp) {
      await cdp.send('Browser.close').catch(() => undefined)
      cdp.close()
    }
    chrome?.kill('SIGKILL')
    stopServer(server)
    await site.close()
    await rm(profile, { recursive: true, force: true }).catch(() => undefined)
  }
  const total = Math.round((Date.now() - started) / 1000)
  console.log(`Всего: ${Math.floor(total / 60)} мин ${total % 60} с`)
}

main().then(
  () => process.exit(0),
  (error: unknown) => {
    console.error(error instanceof Error ? error.message : error)
    process.exit(1)
  },
)
