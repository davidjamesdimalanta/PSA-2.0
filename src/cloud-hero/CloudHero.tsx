import { lazy, Suspense } from 'react'

const CloudCardField = lazy(() => import('./preset/scenes/CloudCardField').catch(() => ({
  default: () => null,
})))

export function CloudHero() {
  return (
    <div aria-hidden="true" style={{ position: 'absolute', inset: 0, overflow: 'hidden' }}>
      <Suspense fallback={null}>
        <CloudCardField />
      </Suspense>
    </div>
  )
}
