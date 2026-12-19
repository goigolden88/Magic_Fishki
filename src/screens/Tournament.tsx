import { useState } from 'react'
import { formatNumber, formatRub } from '../calc/format'
import { BREAK_MORE_LABEL, clockText, dayTimeText, type DealShare, type TournamentView } from '../calc/pokerView'
import { tournamentResults } from '../calc/pokerGame'
import { levelText, prizeRuleText, prizesSum, SCHEME_LABELS, STRADDLE_LABELS, withAddon, type TournamentForm } from '../calc/tournamentForm'
import type { TableState } from '../poker/table'
import {
  BREAK_EVERY_MAX,
  BREAK_EVERY_MIN,
  BREAK_MAX_MINUTES,
  BREAK_MIN_MINUTES,
  defaultPrizes,
  LEVEL_COUNT,
  MAX_PRIZE_PLACES,
} from '../poker/tournament'

// Турнир (#78): форма «Кэш» / «Турнир» у новой комнаты и стола на телефоне, часы и места за столом

const rub = (n: number) => formatRub(n * 100)

type Change = (form: TournamentForm) => void

// players — сколько за столом сейчас (у комнаты — отмеченных): по нему призы по умолчанию.
// stack — стартовый стек, как набран: им галочка «Аддон» заполняет пустое поле фишек (#358)
export function FormatFields(props: { form: TournamentForm; players: number; stack: string; onChange: Change }) {
  const { form, players, stack, onChange } = props
  return (
    <fieldset className="players-pick">
      <legend className="muted">Игра</legend>
      <div className="row">
        {(
          [
            ['cash', 'Кэш'],
            ['tournament', 'Турнир'],
          ] as const
        ).map(([format, label]) => (
          <button
            key={format}
            type="button"
            className={form.format === format ? 'big primary grow' : 'big grow'}
            aria-pressed={form.format === format}
            onClick={() => onChange({ ...form, format })}
          >
            {label}
          </button>
        ))}
      </div>
      {form.format === 'cash' ? (
        <>
          <label className="field">
            Анте, фишек — 0, если нет
            <input inputMode="numeric" pattern="[0-9 ]*" value={form.ante} onChange={(e) => onChange({ ...form, ante: e.target.value })} />
            <span className="muted">Анте ставят все в раздаче до блайндов, в банк.</span>
          </label>
          {/* #222, #377: страддл — только при создании стола, в турнире его нет */}
          <p className="muted">Страддл: UTG ставит 2 ББ вслепую</p>
          <div className="row">
            {STRADDLE_LABELS.map(([straddle, label]) => (
              <button
                key={straddle}
                type="button"
                className={form.straddle === straddle ? 'big primary grow' : 'big grow'}
                aria-pressed={form.straddle === straddle}
                onClick={() => onChange({ ...form, straddle })}
              >
                {label}
              </button>
            ))}
          </div>
          {form.straddle === 'forced' && (
            <p className="muted">Каждую раздачу следующий после большого блайнда. Ходит до флопа последним и может повысить. Вдвоём или у UTG меньше 2 ББ — без страддла.</p>
          )}
          {form.straddle === 'optional' && (
            <p className="muted">Кто хочет — отмечает «Страддл в мою раздачу UTG»; в ближайшей раздаче, где он UTG, ставит 2 ББ вслепую.</p>
          )}
          {/* #378: рестраддл — цепочка удвоений за страддлом до кнопки; только со страддлом и при создании */}
          {form.straddle !== 'off' && (
            <label className="check">
              <input type="checkbox" checked={form.restraddle} onChange={(e) => onChange({ ...form, restraddle: e.target.checked })} />
              Рестраддл: следующие по кругу до кнопки могут удваивать (4, 8, 16 ББ…)
            </label>
          )}
        </>
      ) : (
        <TournamentFields form={form} players={players} stack={stack} onChange={onChange} />
      )}
    </fieldset>
  )
}

function TournamentFields({ form, players, stack, onChange }: { form: TournamentForm; players: number; stack: string; onChange: Change }) {
  const field = (
    key:
      | 'buyIn'
      | 'growth'
      | 'minutes'
      | 'antePct'
      | 'rebuyLevels'
      | 'lateRegLevels'
      | 'breakEvery'
      | 'breakMinutes'
      | 'addonPrice'
      | 'addonChips',
    label: string,
  ) => (
    <label className="field">
      {label}
      <input inputMode="numeric" pattern="[0-9 ]*" value={form[key]} onChange={(e) => onChange({ ...form, [key]: e.target.value })} />
    </label>
  )
  return (
    <>
      <p className="muted">Блайнды выше — стартовые, стек — стартовый. Итог ляжет в «Фишки» игрой по курсу 1 ₽ за фишку.</p>
      {field('buyIn', 'Бай-ин, ₽')}
      <p className="muted">Уровни блайндов</p>
      <div className="row">
        {SCHEME_LABELS.map(([scheme, label]) => (
          <button
            key={scheme}
            type="button"
            className={form.scheme === scheme ? 'big primary grow' : 'big grow'}
            aria-pressed={form.scheme === scheme}
            onClick={() => onChange({ ...form, scheme })}
          >
            {label}
          </button>
        ))}
      </div>
      <p className="muted">
        {form.scheme === 'classic'
          ? 'Классика: ×1,5, ×2, ×3, ×4, ×5… от стартовых, как в покер-румах.'
          : 'Проценты: каждый уровень больше прошлого на заданный процент.'}
      </p>
      <div className="draft-grid">
        {form.scheme === 'percent' && field('growth', 'Рост за уровень, %')}
        {field('minutes', 'Минут на уровень')}
        {field('antePct', 'Анте, % большого блайнда')}
      </div>
      <label className="check">
        <input type="checkbox" checked={form.rebuy} onChange={(e) => onChange({ ...form, rebuy: e.target.checked })} />
        Ребай — выбывший покупает стартовый стек за бай-ин
      </label>
      {form.rebuy && field('rebuyLevels', `До конца уровня (1–${LEVEL_COUNT})`)}
      {/* #312: поздняя регистрация — опоздавший садится в идущий турнир со стартовым стеком за бай-ин */}
      <label className="check">
        <input type="checkbox" checked={form.lateReg} onChange={(e) => onChange({ ...form, lateReg: e.target.checked })} />
        Поздняя регистрация — опоздавший садится со стартовым стеком за бай-ин
      </label>
      {form.lateReg && field('lateRegLevels', `До конца уровня (1–${LEVEL_COUNT})`)}
      {/* #358: аддон — в любой перерыв каждый с фишками один раз докупает пачку фишек, деньги — в фонд */}
      <label className="check">
        <input type="checkbox" checked={form.addon} onChange={(e) => onChange(withAddon(form, e.target.checked, stack))} />
        Аддон — разовая докупка в перерыв
      </label>
      {form.addon && (
        <div className="draft-grid">
          {field('addonPrice', 'Аддон, ₽')}
          {field('addonChips', 'Фишек за аддон')}
        </div>
      )}
      {form.addon && <p className="muted">В перерыв между раздачами каждый, у кого есть фишки, может один раз. Деньги — в призовой фонд.</p>}
      {/* #357: перерыв по расписанию — как ручной «Перерыв», но сам начинается и сам кончается */}
      <label className="check">
        <input type="checkbox" checked={form.breaks} onChange={(e) => onChange({ ...form, breaks: e.target.checked })} />
        Перерыв по расписанию — часы уровней стоят, раздачи нет
      </label>
      {form.breaks && (
        <div className="draft-grid break-fields">
          {field('breakEvery', 'Каждые, мин игры')}
          {field('breakMinutes', 'Длина, мин')}
        </div>
      )}
      {form.breaks && (
        <p className="muted">
          Каждые {BREAK_EVERY_MIN}–{BREAK_EVERY_MAX} минут игры, длиной {BREAK_MIN_MINUTES}–{BREAK_MAX_MINUTES} минут. Ведущий может
          закончить перерыв раньше — «Продолжить» — или продлить: «{BREAK_MORE_LABEL}».
        </p>
      )}
      <PrizeFields
        own={form.prizesOwn}
        prizes={form.prizes}
        players={players}
        onChange={(prizesOwn, prizes) => onChange({ ...form, prizesOwn, prizes })}
      />
    </>
  )
}

// Призы по местам: по числу игроков (по умолчанию) или свои проценты — сумма 100
export function PrizeFields(props: {
  own: boolean
  prizes: string[]
  players: number
  disabled?: boolean
  onChange: (own: boolean, prizes: string[]) => void
}) {
  const { own, prizes, players, disabled, onChange } = props
  const sum = prizesSum(prizes)
  const set = (i: number, text: string) => onChange(true, prizes.map((p, k) => (k === i ? text : p)))
  return (
    <>
      <p className="muted">Призы по местам</p>
      <div className="row">
        <button
          type="button"
          className={!own ? 'big primary grow' : 'big grow'}
          aria-pressed={!own}
          disabled={disabled}
          onClick={() => onChange(false, prizes)}
        >
          По числу игроков
        </button>
        <button
          type="button"
          className={own ? 'big primary grow' : 'big grow'}
          aria-pressed={own}
          disabled={disabled}
          onClick={() => onChange(true, own ? prizes : defaultPrizes(players).map(String))}
        >
          Свои
        </button>
      </div>
      {!own ? (
        <p className="muted">
          {prizeRuleText()} (%). Сейчас — {defaultPrizes(players).join('/')}.
        </p>
      ) : (
        <>
          <div className="draft-grid">
            {prizes.map((p, i) => (
              <label key={i} className="field">
                {i + 1} место, %
                <input inputMode="numeric" pattern="[0-9]*" value={p} disabled={disabled} onChange={(e) => set(i, e.target.value)} />
              </label>
            ))}
          </div>
          <div className="row">
            <button
              type="button"
              className="big grow"
              disabled={disabled || prizes.length >= MAX_PRIZE_PLACES}
              onClick={() => onChange(true, [...prizes, '0'])}
            >
              + место
            </button>
            <button
              type="button"
              className="big grow"
              disabled={disabled || prizes.length <= 1}
              onClick={() => onChange(true, prizes.slice(0, -1))}
            >
              − место
            </button>
          </div>
          <p className={sum === 100 ? 'muted' : 'warn'}>Сумма: {sum} %{sum === 100 ? '' : ' — нужно 100'}</p>
        </>
      )}
    </>
  )
}

// Доля в сделке (#360): «по 334 ₽» — доли равны; неделимый рубль сверху (Р-129) — «по 333–334 ₽»
export function dealEachText(shares: DealShare[]): string {
  const amounts = shares.map((s) => s.amount)
  const lo = Math.min(...amounts)
  const hi = Math.max(...amounts)
  return lo === hi ? `по ${rub(lo)}` : `по ${formatNumber(lo)}–${rub(hi)}`
}

// Выбывшие в призах при сделке на k: их места и призы (Р-129 — им призы мест)
function outPrizes(t: TournamentView, k: number): { name: string; amount: number }[] {
  return t.prizes
    .filter((p) => p.place > k && p.amount > 0)
    .flatMap((p) => t.results.filter((r) => r.out && r.place === p.place).map((r) => ({ name: r.name, amount: p.amount })))
}

// Сделка (#360): кнопка и подтверждение на странице, с суммами. Комната — «Предложить сделку» (остальные ответят),
// стол на одном телефоне (forAll) — «Сделка за всех»: ведущий соглашается за каждого, турнир окончен сразу
function DealAsk(props: {
  view: TournamentView
  preview: { k: number; shares: DealShare[] }
  forAll: boolean
  online: boolean
  onDeal: () => void
}) {
  const { view: t, preview, forAll, online, onDeal } = props
  const [asking, setAsking] = useState(false)
  const label = forAll ? 'Сделка за всех' : 'Предложить сделку'
  if (!asking) {
    return (
      <button type="button" className="big wide" disabled={!online} onClick={() => setAsking(true)}>
        {label}
      </button>
    )
  }
  const out = outPrizes(t, preview.k)
  const each = `каждому из ${preview.k} — ${dealEachText(preview.shares)}`
  return (
    <div className="deal-ask" role="group" aria-label={label}>
      {forAll ? (
        <>
          <p>
            <strong>Сделка за всех:</strong> {each}. Турнир закончится сейчас.
          </p>
          <ul className="deal-shares">
            {preview.shares.map((s) => (
              <li key={s.id}>
                {s.name} — <span className="num">{rub(s.amount)}</span>
              </li>
            ))}
            {out.map((s) => (
              <li key={s.name} className="muted">
                {s.name} — <span className="num">{rub(s.amount)}</span>, приз места
              </li>
            ))}
          </ul>
        </>
      ) : (
        <p>
          Сделка: {each}
          {out.length > 0 && ' (выбывшим в призах — их призы)'}. Предложить?
        </p>
      )}
      <div className="row">
        <button
          type="button"
          className="big primary grow"
          disabled={!online}
          onClick={() => {
            setAsking(false)
            onDeal()
          }}
        >
          {forAll ? 'Сделка' : 'Предложить'}
        </button>
        <button type="button" className="big grow" onClick={() => setAsking(false)}>
          Нет
        </button>
      </div>
    </div>
  )
}

// Под столом: уровень, отсчёт, следующий уровень, ребай и призы. Окончен — места и призы; со сделкой (#360) — её доли.
// Ждём ребай (#94) — до какого уровня и сколько осталось; ведущему (onEnd) — «Закончить турнир».
// onDeal — сделка (#360): «Предложить сделку» в комнате, «Сделка за всех» (dealForAll) на одном телефоне;
// online — есть связь: без неё кнопки сделки неактивны
export function TournamentPanel(props: {
  view: TournamentView
  onEnd?: () => void
  onDeal?: () => void
  dealForAll?: boolean
  online?: boolean
}) {
  const { view: t, onEnd, onDeal, dealForAll = false, online = true } = props
  const deal = t.deal.result?.done ? t.deal.result.shares : null
  return (
    <section className="card tournament">
      {t.ended ? (
        deal ? (
          <>
            <h2>
              Турнир окончен — сделка: {dealEachText(deal)} каждому из {deal.length}
            </h2>
            <p className="muted">Сделка: {deal.map((s) => `${s.name} — ${rub(s.amount)}`).join(', ')}</p>
          </>
        ) : (
          <h2>Турнир окончен</h2>
        )
      ) : (
        <>
          {t.waiting && (
            <>
              <p className="warn">
                Ждём ребай — до конца уровня {t.rebuyLevels}
                {t.waitLeft !== null && (
                  <>
                    , <strong className="num">{clockText(t.waitLeft)}</strong>
                  </>
                )}
              </p>
              <p className="muted">С фишками остался один. Ребай не сделали до срока — турнир окончен.</p>
              {t.canEnd && onEnd && (
                <button
                  type="button"
                  className="big wide danger"
                  onClick={() => {
                    if (confirm('Закончить турнир? Ребая больше не будет, места и призы — как сейчас.')) onEnd()
                  }}
                >
                  Закончить турнир
                </button>
              )}
            </>
          )}
          <h2>
            Уровень {t.level}: {levelText(t.blinds)}
          </h2>
          {t.next && t.nextLeft !== null ? (
            <p>
              {t.started ? 'До следующего' : 'Уровень длится'} <strong className="num">{clockText(t.nextLeft)}</strong>
              {' · '}дальше {levelText(t.next)}
            </p>
          ) : (
            <p className="muted">Последний уровень — блайнды больше не растут</p>
          )}
          {!t.started && <p className="muted">Часы пойдут, когда ведущий нажмёт «Начать турнир».</p>}
          {/* Перерыв по расписанию (#357): идёт — до какого времени и отсчёт; часы идут — сколько до него */}
          {t.breakUntil !== null && t.breakEndLeft !== null ? (
            <p className="warn">
              Перерыв до {dayTimeText(t.breakUntil)}, ещё <strong className="num">{clockText(t.breakEndLeft)}</strong> — часы стоят у всех
            </p>
          ) : (
            t.stopped && <p className="warn">Перерыв — часы стоят у всех</p>
          )}
          {t.breaks && t.breakLeft !== null && (
            <p>
              До перерыва <strong className="num">{clockText(t.breakLeft)}</strong> · перерыв {t.breaks.minutes} мин
            </p>
          )}
          {t.breaks && !t.started && (
            <p className="muted">
              Перерыв — каждые {t.breaks.every} мин игры на {t.breaks.minutes} мин
            </p>
          )}
          {t.rebuyLevels > 0 && (
            <p className="muted">{t.rebuyOpen || !t.started ? `Ребай — до конца уровня ${t.rebuyLevels}` : 'Ребай закрыт'}</p>
          )}
          {t.lateRegLevels > 0 && (
            <p className="muted">
              {t.lateRegOpen || !t.started ? `Регистрация — до конца уровня ${t.lateRegLevels}` : 'Регистрация закрыта'}
            </p>
          )}
          {/* Аддон (#358): цена и фишки; в перерыв — окно открыто */}
          {t.addon && (
            <p className="muted">
              Аддон: {rub(t.addon.price)} — +{formatNumber(t.addon.chips)} фишек, в перерыв
            </p>
          )}
          {t.addon && t.started && t.stopped && <p className="warn">Аддон — сейчас, пока перерыв</p>}
          {/* Пропадает, как только сделку нельзя (раздача, голосование), — и с ней открытое подтверждение */}
          {onDeal && t.deal.canPropose && t.deal.preview && (
            <DealAsk view={t} preview={t.deal.preview} forAll={dealForAll} online={online} onDeal={onDeal} />
          )}
        </>
      )}
      <p className="muted">
        Бай-ин {rub(t.buyIn)} · фонд {rub(t.pool)} · призы:{' '}
        {t.prizes.map((p) => `${p.place} — ${rub(p.amount)} (${p.pct} %)`).join(', ')}
      </p>
    </section>
  )
}

// Итог турнира: место, имя, приз и итог против заплаченного (бай-ины и аддон) — у ведущего перед записью и в конце комнаты
export function TournamentResults({ table }: { table: TableState }) {
  const rows = tournamentResults(table)
  if (rows.length === 0) return null
  return (
    <>
      <table className="totals">
        <tbody>
          {rows.map((r) => (
            <tr key={r.place}>
              <td>{r.place}</td>
              <td>
                {r.name}
                {r.buyIns > 1 && <span className="muted"> · бай-инов {r.buyIns}</span>}
                {r.addon && <span className="muted"> · аддон</span>}
                {r.deal && <span className="muted"> · сделка</span>}
              </td>
              <td className="num">{r.prize > 0 ? rub(r.prize) : ''}</td>
              <td className={r.net > 0 ? 'num plus' : r.net < 0 ? 'num minus' : 'num'}>{formatRub(r.net * 100, true)}</td>
            </tr>
          ))}
        </tbody>
      </table>
      <p className="muted">Место, приз и итог: приз минус всё заплаченное</p>
    </>
  )
}
