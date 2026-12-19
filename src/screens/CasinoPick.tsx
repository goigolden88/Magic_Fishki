import { useEffect, useState } from 'react'
import { allPicked, toggleAll } from '../calc/pick'
import { createGame, type Game, type Regular } from '../model'
import { formatDate, today } from '../dates'
import type { LastCasino } from '../calc/savedCasino'
import { getGame, getSettings, listGames, saveGame } from '../store/db'
import { ulid } from '../ulid'
import { saveLastCasino } from './casinoStake'
import { GuestField, GuestList } from './GuestField'
import { openGameYear } from './openYears'

export const dealHash = (id: string) => `#/game/${encodeURIComponent(id)}/deal`

// Новая игра «только казино» (Р-29, Р-44): сегодняшняя дата, курс по умолчанию, отмеченные постоянные и гости
// по имени — сохранена, год её открыт в «Играх». Одна для «Новая игра — только казино» и «Как в прошлый раз» (#376)
export async function startCasinoGame(picked: Regular[], guests: string[], regulars: Regular[], rate: number): Promise<Game> {
  const date = today()
  const game = createGame(
    {
      name: formatDate(date),
      date,
      rate,
      players: picked,
      guests,
      regulars,
      buyin: null,
      mode: 'casino',
      now: new Date().toISOString(),
    },
    () => ulid(),
  )
  await saveGame(game)
  openGameYear(date)
  return game
}

// «Как в прошлый раз» (#376): игра записи есть и не закрыта — её казино-стол; иначе новая «только казино» из тех же
// людей (постоянные — по id, с нынешним именем; кого среди постоянных нет — гость по имени), запись — на неё
export async function startLastCasino(last: LastCasino): Promise<void> {
  const [game, s] = await Promise.all([getGame(last.gameId), getSettings()])
  if (game && !game.closed) {
    location.hash = dealHash(game.id)
    return
  }
  const byId = new Map(s.players.map((r) => [r.id, r]))
  const picked: Regular[] = []
  const guests: string[] = []
  for (const p of last.players) {
    const r = p.regularId ? byId.get(p.regularId) : undefined
    if (r && !picked.includes(r)) picked.push(r)
    else if (!r) guests.push(p.name)
  }
  const next = await startCasinoGame(picked, guests, s.players, s.defaultRate)
  saveLastCasino({ ...last, gameId: next.id })
  location.hash = dealHash(next.id)
}

// «Играть» → «Казино» (#129): куда писать раунды — открытая игра или новая «только казино»
// из отмеченных постоянных и гостей по имени (Р-29, Р-44). Дальше — казино-стол игры
export function CasinoPickCard({ onCancel }: { onCancel: () => void }) {
  const [games, setGames] = useState<Game[] | null>(null)
  const [regulars, setRegulars] = useState<Regular[]>([])
  const [rate, setRate] = useState(0)
  const [picked, setPicked] = useState<Set<string>>(new Set())
  const [guests, setGuests] = useState<string[]>([]) // гости по имени (Р-44)
  const [creating, setCreating] = useState(false)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    void Promise.all([listGames(), getSettings()]).then(([all, s]) => {
      setGames(all.filter((g) => !g.closed))
      setRegulars(s.players)
      setRate(s.defaultRate)
      setPicked(new Set(s.players.map((r) => r.id)))
    })
  }, [])

  function toggle(id: string) {
    const next = new Set(picked)
    if (!next.delete(id)) next.add(id)
    setPicked(next)
  }

  const pickedRegulars = regulars.filter((r) => picked.has(r.id))

  async function start() {
    setBusy(true)
    try {
      const game = await startCasinoGame(pickedRegulars, guests, regulars, rate)
      location.hash = dealHash(game.id)
    } catch {
      setError('Не удалось создать игру — попробуйте ещё раз')
      setBusy(false)
    }
  }

  if (games === null) return null
  const regularIds = regulars.map((r) => r.id)

  if (creating) {
    return (
      <section className="card">
        <h2>Новая игра — только казино</h2>
        <p className="muted">Сегодняшняя дата, без курса и закупа.</p>
        {regulars.length > 0 && (
          <fieldset className="players-pick">
            <legend className="muted">
              Участники: {picked.size} из {regulars.length}
            </legend>
            <button type="button" className="big wide" onClick={() => setPicked(toggleAll(regularIds, picked))}>
              {allPicked(regularIds, picked) ? 'Снять все' : 'Выбрать всех'}
            </button>
            {regulars.map((r) => (
              <label key={r.id} className="check">
                <input type="checkbox" checked={picked.has(r.id)} onChange={() => toggle(r.id)} />
                {r.name}
              </label>
            ))}
          </fieldset>
        )}
        {/* Р-44: гости — прямо здесь, и когда постоянных нет совсем */}
        <GuestList guests={guests} onRemove={(i) => setGuests(guests.filter((_, k) => k !== i))} />
        <GuestField
          taken={[...pickedRegulars.map((r) => r.name), ...guests]}
          onAdd={(name) => setGuests([...guests, name])}
        />
        {error && <p className="warn">{error}</p>}
        <div className="row">
          <button type="button" className="big primary grow" disabled={busy} onClick={() => void start()}>
            Начать
          </button>
          <button type="button" className="big" onClick={() => setCreating(false)}>
            Назад
          </button>
        </div>
      </section>
    )
  }

  return (
    <section className="card">
      <h2>Казино</h2>
      <p className="muted">Куда писать раунды: карты раздаёт этот телефон, всё в открытую, без сети.</p>
      {games.length > 0 && (
        <ul className="list">
          {games.map((g) => (
            <li key={g.id}>
              <a className="big wide button-link casino-game" href={dealHash(g.id)}>
                <span>{g.name}</span>
                <span className="muted">{formatDate(g.date)}</span>
              </a>
            </li>
          ))}
        </ul>
      )}
      <button type="button" className="big primary wide" onClick={() => setCreating(true)}>
        Новая игра — только казино
      </button>
      <button type="button" className="big wide" onClick={onCancel}>
        Отмена
      </button>
    </section>
  )
}
