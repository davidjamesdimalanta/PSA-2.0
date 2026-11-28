import { useEffect, useMemo, useState } from 'react'
import type { Act } from '../kit/act'
import { clock } from '../kit/clock'
import { useReducedMotion } from '../kit/reduced-motion'
import './shot-motion.css'

export type ShotIntro = { entered?: boolean }

export async function revealShot<State extends ShotIntro>(act: Act<State>) {
  await act.wait(100)
  act.mark('reveal-data')
  await act.set({ entered: true } as Partial<State>)
  await act.wait(900)
}

function parseAmount(value: string) {
  const parts = /^([^\d]*)(\d[\d,]*(?:\.\d+)?)(.*)$/.exec(value)
  if (!parts) return
  const [, prefix, digits, suffix] = parts
  const target = Number(digits.replace(/,/g, ''))
  if (target < 1000 && !prefix.includes('$') && !/^[KMB]/i.test(suffix)) return
  const places = digits.split('.')[1]?.length ?? 0
  const format = new Intl.NumberFormat('en-US', {
    useGrouping: digits.includes(','),
    minimumFractionDigits: places,
    maximumFractionDigits: places,
  })
  return (progress: number) => prefix + format.format(target * progress) + suffix
}

export function ShotAmount({ value, entered }: { value: string; entered: boolean }) {
  const format = useMemo(() => parseAmount(value), [value])
  const still = useReducedMotion()
  const [progress, setProgress] = useState(0)

  useEffect(() => {
    if (still || !format) return
    if (!entered) {
      setProgress(0)
      return
    }
    const start = clock.now()
    let frame: number
    const tick = (time: number) => {
      const elapsed = Math.min(1, Math.max(0, (time - start) / 620))
      setProgress(1 - (1 - elapsed) ** 3)
      if (elapsed < 1) frame = clock.raf(tick)
    }
    frame = clock.raf(tick)
    return () => clock.cancelRaf(frame)
  }, [entered, format, still])

  if (still || !format) return value
  const displayed = entered && progress === 1 ? value : format(entered ? progress : 0)
  return <span className="shot-amount">
    <span className="shot-amount-reserve">{value}</span>
    <span className="shot-amount-value" aria-hidden="true">{displayed}</span>
  </span>
}
