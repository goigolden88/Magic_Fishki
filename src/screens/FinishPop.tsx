import { useEffect, useId, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { ERASE_LABEL, ERASE_TITLE, type FinishAsk } from '../calc/finishGame'

// Второе касание двойного (на «Закончить игру» или «Не сохранять») приходит уже в новое окно — столько мс после
// открытия окна и смены шага касания не считаются
const TAP_GUARD_MS = 600

// «Закончить игру» (#465, Р-169): окно поверх стола вместо вопроса браузера — «Записать», «Не сохранять», «Отмена».
// Раздачи были — «Не сохранять» открывает второй шаг: что сотрётся; «Стереть» и «Назад». Esc и касание мимо — отмена.
// То же окно — у стола с ботами и у казино-стола игры «только казино» (#466).
// Слова — finishGame.ts; eraseOff — почему стереть сейчас нельзя (нет связи), error — отказ записи или сервер
// не ответил на «Стереть»
export function FinishPop(props: {
  ask: FinishAsk
  eraseOff: string | null
  busy: boolean
  error: string | null
  onSave: () => void
  onErase: () => void
  onClose: () => void
}) {
  const { ask, eraseOff, busy, error, onSave, onErase, onClose } = props
  const [erasing, setErasing] = useState(false)
  const shownAt = useRef(performance.now())
  const offId = useId()
  const step = erasing ? ask.erase : null
  const title = step ? ERASE_TITLE : ask.title

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose()
    }
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  }, [onClose])

  const tap = (act: () => void) => () => {
    if (performance.now() - shownAt.current >= TAP_GUARD_MS) act()
  }
  const goTo = (on: boolean) => {
    shownAt.current = performance.now()
    setErasing(on)
  }

  const off = eraseOff && (
    <p id={offId} className="warn">
      {eraseOff}
    </p>
  )
  return createPortal(
    <div className="gear-shade finish-shade" onClick={tap(onClose)}>
      <section className="card gear-pop" role="dialog" aria-modal="true" aria-label={title} onClick={(e) => e.stopPropagation()}>
        <h2>{title}</h2>
        <div className="gear-body">
          {(step ?? ask.lines).map((line) => (
            <p key={line}>{line}</p>
          ))}
        </div>
        {/* Отказ — у самих кнопок (#467): текст окна на низком экране листается, и слова в нём было бы не видно */}
        <div className="finish-buttons">
          {error && (
            <p className="warn" role="alert">
              {error}
            </p>
          )}
          {step ? (
            <>
              <button
                type="button"
                className="big danger"
                disabled={busy || eraseOff !== null}
                aria-describedby={eraseOff ? offId : undefined}
                onClick={tap(onErase)}
              >
                Стереть
              </button>
              {off}
              <button type="button" className="big" onClick={tap(() => goTo(false))}>
                Назад
              </button>
            </>
          ) : (
            <>
              <button type="button" className="big primary" disabled={busy} onClick={tap(onSave)}>
                {ask.save}
              </button>
              <button
                type="button"
                className="big danger-text"
                disabled={busy || eraseOff !== null}
                aria-describedby={eraseOff ? offId : undefined}
                onClick={tap(() => (ask.erase ? goTo(true) : onErase()))}
              >
                {ERASE_LABEL}
              </button>
              {off}
              <button type="button" className="big" onClick={tap(onClose)}>
                Отмена
              </button>
            </>
          )}
        </div>
      </section>
    </div>,
    document.body,
  )
}
