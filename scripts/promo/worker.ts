// Сервер комнат для съёмки ролика (scripts/promo.ts): тот же server/src, что на Cloudflare, без правок — поверх
// него две вещи, которых в настоящем сервере нет и быть не должно:
//  • заказанная колода: POST /promo/decks/<код> { decks: [[верх колоды…], …] } — следующие раздачи комнаты
//    тасуются так, чтобы наверху лежали названные карты (раздача ролика одна и та же от прогона к прогону);
//  • сдвиг часов: POST /promo/clock { shift } — уровни турнира идут без ожидания.
// Запускается только локально (wrangler dev, scripts/promo/wrangler.toml), на Cloudflare не выкладывается.
import server, { Registry, Room } from '../../server/src/index'
import { buildDeck, HOLDEM } from '../../src/poker/cards'

let shift = 0
const realNow = Date.now.bind(Date)
Date.now = () => realNow() + shift

// Ответы Фишера–Йейтса (game.ts, shuffle), при которых колода ляжет как target: шаг i меняет местами i и j
function swapsFor(top: string[]): number[] {
  const base: string[] = buildDeck(HOLDEM)
  const target = [...top, ...base.filter((c) => !top.includes(c))]
  const out = [...base]
  const swaps: number[] = []
  for (let i = out.length - 1; i > 0; i--) {
    const j = out.indexOf(target[i])
    swaps.push(j)
    ;[out[i], out[j]] = [out[j], out[i]]
  }
  return swaps
}

const DECKS = 'promo:decks'

export class PromoRoom extends Room {
  private queue: string[][] = [] // заказанные колоды: в памяти объекта (заказ — прямо перед раздачей)
  private swaps: number[] = []

  async stack(decks: string[][]): Promise<void> {
    this.queue = decks
    await this.ctx.storage.put(DECKS, decks)
    this.swaps = []
  }

  // Объект мог уснуть между заказом и раздачей — очередь перечитывается из его хранилища
  async webSocketMessage(ws: WebSocket, message: string | ArrayBuffer): Promise<void> {
    if (this.swaps.length === 0) this.queue = (await this.ctx.storage.get<string[][]>(DECKS)) ?? []
    await super.webSocketMessage(ws, message)
  }

  async alarm(): Promise<void> {
    if (this.swaps.length === 0) this.queue = (await this.ctx.storage.get<string[][]>(DECKS)) ?? []
    await super.alarm()
  }

  // Случайность комнаты: тасовка спрашивает по 4 байта — им и отвечает заказанная колода
  roomEnv() {
    const env = (Room.prototype as unknown as { roomEnv: () => Record<string, unknown> }).roomEnv.call(this)
    return {
      ...env,
      random: (bytes: Uint8Array<ArrayBuffer>) => {
        if (bytes.length !== 4) return crypto.getRandomValues(bytes)
        if (this.swaps.length === 0) {
          const next = this.queue.shift()
          if (!next) return crypto.getRandomValues(bytes)
          this.swaps = swapsFor(next)
          void this.ctx.storage.put(DECKS, this.queue)
        }
        const j = this.swaps.shift() as number
        bytes.set([0, 0, j >> 8, j & 255])
        return bytes
      },
    }
  }
}

export { Registry, PromoRoom as Room }

type Env = Parameters<typeof server.fetch>[1]
const CORS = { 'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Headers': 'Content-Type' }

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    const url = new URL(request.url)
    if (request.method === 'POST' && url.pathname === '/promo/clock') {
      shift = ((await request.json()) as { shift: number }).shift
      return Response.json({ shift }, { headers: CORS })
    }
    const decks = /^\/promo\/decks\/([^/]+)$/.exec(url.pathname)
    if (request.method === 'POST' && decks) {
      const stub = env.ROOMS.get(env.ROOMS.idFromName(decks[1].toUpperCase())) as unknown as { stack: (d: string[][]) => Promise<void> }
      await stub.stack(((await request.json()) as { decks: string[][] }).decks)
      return Response.json({ ok: true }, { headers: CORS })
    }
    return server.fetch(request, env)
  },
}
