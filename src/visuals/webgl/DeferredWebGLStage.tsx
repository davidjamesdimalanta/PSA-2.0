import {
  lazy,
  Suspense,
  type ComponentType,
  type ReactNode,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react'

type WebGLModule = { default: ComponentType }

type DeferredWebGLStageProps = {
  className?: string
  fallback: ReactNode
  label: string
  loader?: () => Promise<WebGLModule>
  rootMargin?: string
}

/** Loads each Three.js scene only when its stage approaches the viewport. */
export function DeferredWebGLStage({
  className = '',
  fallback,
  label,
  loader,
  rootMargin = '360px',
}: DeferredWebGLStageProps) {
  const stageRef = useRef<HTMLDivElement>(null)
  const [shouldMount, setShouldMount] = useState(false)
  const InteractiveStage = useMemo(
    () => (loader ? lazy(loader) : null),
    [loader],
  )

  useEffect(() => {
    if (!loader || !stageRef.current) return

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) return
        setShouldMount(true)
        observer.disconnect()
      },
      { rootMargin },
    )

    observer.observe(stageRef.current)
    return () => observer.disconnect()
  }, [loader, rootMargin])

  return (
    <div
      ref={stageRef}
      className={`webgl-stage ${className}`.trim()}
      data-webgl-slot="deferred"
      role="img"
      aria-label={label}
    >
      {shouldMount && InteractiveStage ? (
        <Suspense fallback={fallback}>
          <InteractiveStage />
        </Suspense>
      ) : fallback}
    </div>
  )
}
