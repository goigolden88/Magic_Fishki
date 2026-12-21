// Заставки ролика (scripts/promo.ts — вход): название после крючка и финал с адресом. HTML с CSS-анимацией —
// монтаж (film.ts) ставит её на паузу и переводит по кадру. Без лозунгов: название, что это и где открыть.
import { COLORS } from './film.ts'
import { PUBLIC_SITE } from './phone.ts'

// Фишка — знак приложения (public/favicon.svg, без подложки)
const CHIP = (size: number) => `<svg width="${size}" height="${size}" viewBox="-1 -1 2 2">
  <circle r="0.92" fill="#0b0d12"/><circle r="0.86" fill="${COLORS.red}"/>
  <circle r="0.76" fill="none" stroke="#f5f5f0" stroke-width="0.2" stroke-dasharray="0.398 0.398" stroke-dashoffset="0.199"/>
  <circle r="0.56" fill="none" stroke="#f5f5f0" stroke-width="0.05"/></svg>`

const BASE = `<style>
  .card { position: absolute; inset: 0; display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 44px; text-align: center; font-family: 'Golos Text', sans-serif; color: ${COLORS.text}; }
  .card h1 { font-family: 'Geologica', sans-serif; font-weight: 700; font-size: 190px; letter-spacing: -0.02em; line-height: 1; }
  .card .chip { animation: chip 0.7s cubic-bezier(0.2, 0.9, 0.3, 1.2) both; }
  .card .rise { animation: rise 0.45s ease-out both; }
  @keyframes chip { from { transform: translateY(-260px) rotate(-200deg) scale(0.5); opacity: 0; } to { transform: none; opacity: 1; } }
  @keyframes rise { from { transform: translateY(46px); opacity: 0; } to { transform: none; opacity: 1; } }
</style>`

export const TITLE_BEATS = 3
export function titleCard(): string {
  return `${BASE}<div class="card">
    <div class="chip">${CHIP(330)}</div>
    <h1 class="rise" style="animation-delay:0.18s">Фишки</h1>
    <p class="rise" style="animation-delay:0.34s; font-size:54px; color:${COLORS.muted}; font-weight:500;">покер с друзьями и учёт вечера</p>
  </div>`
}

export const END_BEATS = 8
export function endCard(): string {
  return `${BASE}<div class="card">
    <div class="chip">${CHIP(300)}</div>
    <h1 class="rise" style="animation-delay:0.2s">Фишки</h1>
    <p class="rise" style="animation-delay:0.4s; font-size:50px; font-weight:600; padding:26px 46px; border-radius:999px; background:${COLORS.accent}; color:#07101f;">${PUBLIC_SITE}</p>
    <p class="rise" style="animation-delay:0.6s; font-size:46px; line-height:1.3; max-width:900px;">Открывается в браузере,<br>ставится на экран телефона</p>
    <p class="rise" style="animation-delay:0.85s; font-size:40px; color:${COLORS.muted}; max-width:960px; margin-top:40px;">Без денег в приложении — только учёт фишек</p>
  </div>`
}
