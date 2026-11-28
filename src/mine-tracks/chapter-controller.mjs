import motionDefaults from "./walkthrough-motion.json" with { type: "json" }

/** Map document positions to equally spaced stops on the authored camera route. */
function chapterPosition(starts, position) {
  if (starts.length < 2 || position <= starts[0]) return 0
  for (let index = 1; index < starts.length; index++) {
    if (position < starts[index]) {
      return index - 1 + (position - starts[index - 1]) / Math.max(1, starts[index] - starts[index - 1])
    }
  }
  return starts.length - 1
}

export function createChapterController(chapters, track) {
  let starts = []
  let end = 0
  return {
    measure(trackTop = track.getBoundingClientRect().top, firstPoint) {
      const boxes = chapters.map(chapter => chapter.getBoundingClientRect())
      starts = boxes.map(box => box.top - trackTop)
      if (firstPoint) starts[0] = firstPoint.getBoundingClientRect().top - trackTop
      end = (boxes.at(-1)?.bottom ?? trackTop) - trackTop
    },
    position(offset) { return chapterPosition(starts, offset) },
    offset(position) {
      const start = Math.floor(position)
      const from = starts[start]
      return from + ((starts[start + 1] ?? from) - from) * (position - start)
    },
    start(index) { return starts[index] },
    end() { return end },
  }
}

/** Camera stops are integer positions. Only crossing their trigger band starts motion. */
export function chapterPresentation(position, motion = motionDefaults, direction = 1) {
  const step = Math.round(position)
  const approaching = (position - step) * direction <= 0
  const threshold = approaching ? motion.entry ?? motionDefaults.entry : motion.exit ?? motionDefaults.exit
  const inside = Math.abs(position - step) <= threshold + 1e-9
  return { step, opacity: Number(inside) }
}

export function createChapterPresentation() {
  let step, target, started, fromAlpha, fromRise
  let previousPosition, direction = 1
  let opacity = 0, rise = 0
  return (position, motion, reduced = false, now = performance.now()) => {
    if (previousPosition !== undefined && position !== previousPosition) direction = Math.sign(position - previousPosition)
    previousPosition = position
    const next = chapterPresentation(position, motion, direction)
    const changedStep = step !== next.step
    // A jump selects the sampled chapter directly, discarding stale motion.
    if (changedStep) {
      step = next.step
      opacity = 0
      rise = 0
      target = undefined
    }

    function sample() {
      const t = reduced ? 1 : Math.min(1, (now - started) / 400)
      const eased = t * t * (3 - 2 * t)
      opacity = fromAlpha + (target - fromAlpha) * eased
      rise = target ? fromRise * (1 - eased) : fromRise
      return t < 1 && fromAlpha !== target
    }

    let animating = target !== undefined && sample()
    const finishingEntrance = target === 1 && animating
    if (target !== next.opacity && !finishingEntrance) {
      target = next.opacity
      fromAlpha = opacity
      fromRise = target && opacity === 0 ? 12 : rise
      started = now
      animating = sample()
    }
    return { step, opacity, rise, animating }
  }
}

export function createAnnotationPresentation() {
  const present = createChapterPresentation()
  return (position, motion, reduced, now) => {
    const distance = motion?.annotation ?? motionDefaults.annotation
    return present(position, {entry: distance, exit: distance}, reduced, now)
  }
}
