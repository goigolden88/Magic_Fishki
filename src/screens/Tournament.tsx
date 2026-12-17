import { formatNumber, formatRub } from '../calc/format'
import { BREAK_MORE_LABEL, clockText, dayTimeText, type TournamentView } from '../calc/pokerView'
import { tournamentResults } from '../calc/pokerGame'
import { levelText, prizeRuleText, prizesSum, SCHEME_LABELS, withAddon, type TournamentForm } from '../calc/tournamentForm'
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
          {/* #222: страддл — только при создании стола, в турнире его нет */}
          <label className="check">
            <input type="checkbox" checked={form.straddle} onChange={(e) => onChange({ ...form, straddle: e.target.checked })} />
            Страддл: UTG ставит 2 ББ вслепую
          </label>
          {form.straddle && (
            <p className="muted">Каждую раздачу следующий после большого блайнда. Ходит до флопа последним и может повысить. Вдвоём или у UTG меньше 2 ББ — без страддла.</p>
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

// Под столом: уровень, отсчёт, следующий уровень, ребай и призы. Окончен — места и призы.
// Ждём ребай (#94) — до какого уровня и сколько осталось; ведущему (onEnd) — «Закончить турнир»
export function TournamentPanel({ view: t, onEnd }: { view: TournamentView; onEnd?: () => void }) {
  return (
    <section className="card tournament">
      {t.ended ? (
        <h2>Турнир окончен</h2>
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
