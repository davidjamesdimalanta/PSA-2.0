import { Suspense, lazy, useEffect, useRef, useState } from 'react';
import type { SiteEdition } from '../data/site';
import { resolveEditionHref } from '../data/site';
import { miningStages } from '../data/stages';

const MineSite = lazy(() => import('../visuals/webgl/scenes/MineSite'));
const DevelopmentMineSite = lazy(() => import('../visuals/webgl/scenes/DevelopmentMineSite'));
const ProductionMineSite = lazy(() => import('../visuals/webgl/scenes/ProductionMineSite'));

interface StageMineShowcaseProps {
  edition: SiteEdition;
}

export default function StageMineShowcase({ edition }: StageMineShowcaseProps) {
  const [activeIndex, setActiveIndex] = useState(0);
  const [paused, setPaused] = useState(false);
  const [mounted, setMounted] = useState(false);
  const tabRefs = useRef<(HTMLButtonElement | null)[]>([]);
  const panelContainerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    setMounted(true);
  }, []);

  const currentStage = miningStages[activeIndex];

  // Sync tab selection if browser Find-in-page reveals a hidden="until-found" panel
  useEffect(() => {
    const container = panelContainerRef.current;
    if (!container) return;
    const onBeforeMatch = (event: Event) => {
      const target = event.target as HTMLElement | null;
      const idx = target?.dataset.stageIndex;
      if (idx !== undefined) {
        setActiveIndex(Number(idx));
      }
    };
    container.addEventListener('beforematch', onBeforeMatch);
    return () => container.removeEventListener('beforematch', onBeforeMatch);
  }, []);

  const handleKeyDown = (event: React.KeyboardEvent<HTMLDivElement>) => {
    // Fallback keyboard roving focus when native focusgroup is unsupported
    if (Object.hasOwn(HTMLElement.prototype, 'focusGroup')) return;
    const count = miningStages.length;
    let next = activeIndex;
    if (event.key === 'ArrowRight') next = (activeIndex + 1) % count;
    else if (event.key === 'ArrowLeft') next = (activeIndex - 1 + count) % count;
    else if (event.key === 'Home') next = 0;
    else if (event.key === 'End') next = count - 1;
    else return;
    event.preventDefault();
    setActiveIndex(next);
    tabRefs.current[next]?.focus();
  };

  const renderMineCanvas = () => {
    if (currentStage.slug === 'exploration') {
      return <MineSite paused={paused} cameraEnabled={false} />;
    }
    if (currentStage.slug === 'development') {
      return <DevelopmentMineSite />;
    }
    return <ProductionMineSite />;
  };

  return (
    <div className="stage-showcase">
      <div
        className="tabs-bar"
        role="tablist"
        aria-label="Mining operation stages"
        onKeyDown={handleKeyDown}
        {...({ focusgroup: 'tablist nomemory' } as Record<string, string>)}
      >
        {miningStages.map((stage, index) => {
          const selected = index === activeIndex;
          return (
            <button
              key={stage.slug}
              ref={(node) => {
                tabRefs.current[index] = node;
              }}
              id={`stage-tab-${stage.slug}`}
              type="button"
              role="tab"
              className="tab-button"
              aria-selected={selected}
              tabIndex={selected ? 0 : -1}
              onClick={() => setActiveIndex(index)}
              {...(selected ? ({ focusgroupstart: '' } as Record<string, string>) : {})}
            >
              {stage.label}
            </button>
          );
        })}
      </div>

      <div className="stage-showcase-grid">
        <div className="stage-visual-frame" aria-label={`3D isometric model of a mine in ${currentStage.label}`}>
          {mounted && (
            <Suspense
              fallback={
                <div className="stage-visual-fallback" aria-hidden="true">
                  Loading 3D mine scene
                </div>
              }
            >
              {renderMineCanvas()}
            </Suspense>
          )}
          {currentStage.slug === 'exploration' && (
            <div className="stage-visual-control">
              <button
                type="button"
                className="motion-toggle motion-toggle--inverse"
                onClick={() => setPaused((v) => !v)}
              >
                {paused ? 'Play scene' : 'Pause scene'}
              </button>
            </div>
          )}
        </div>

        <div ref={panelContainerRef} className="tabs-panels">
          {miningStages.map((stage, index) => {
            const isSelected = index === activeIndex;
            const stageUrl = resolveEditionHref(stage.stageHref, edition);
            const recUrl = resolveEditionHref(stage.recommendedHref, edition);
            return (
              <div
                key={stage.slug}
                role="tabpanel"
                aria-labelledby={`stage-tab-${stage.slug}`}
                className="tab-panel"
                data-stage-index={index}
                tabIndex={isSelected ? 0 : undefined}
                hidden={!isSelected ? ('until-found' as unknown as boolean) : undefined}
              >
                <div className="tab-panel-inner stack-md">
                  <h3>{stage.headline}</h3>
                  <p>{stage.shortDescription}</p>
                  <ul className="plain-list">
                    {stage.keyQuestions.map((question) => (
                      <li key={question}>{question}</li>
                    ))}
                  </ul>
                  <div className="stage-recommendation">
                    <p className="stage-recommendation-label">
                      Core recommendation:{' '}
                      <a href={recUrl} className="text-link">
                        {stage.recommendedSolution}
                      </a>
                    </p>
                  </div>
                  <div>
                    <a href={stageUrl} className="btn-primary btn-primary--inverse">
                      <span>Explore {stage.label.toLowerCase()}</span>
                      <svg width="16" height="16" viewBox="0 0 16 16" fill="none" aria-hidden="true">
                        <path d="M3 8h10M9 4l4 4-4 4" stroke="currentColor" strokeWidth="1.75" strokeLinecap="square" />
                      </svg>
                    </a>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      <style>{`
        .stage-showcase {
          display: flex;
          flex-direction: column;
          gap: 2.25rem;
        }
        .stage-showcase-grid {
          display: grid;
          grid-template-columns: minmax(0, 1.25fr) minmax(0, 0.95fr);
          gap: clamp(2rem, 4vw, 4rem);
          align-items: center;
        }
        .stage-visual-frame {
          position: relative;
          aspect-ratio: 16 / 10;
          inline-size: 100%;
          border: 1px solid var(--border-inverse);
          background-color: #0f1820;
          overflow: clip;
        }
        .stage-visual-frame > div {
          inline-size: 100%;
          block-size: 100%;
        }
        .stage-visual-fallback {
          display: grid;
          place-items: center;
          inline-size: 100%;
          block-size: 100%;
          font-size: var(--text-sm);
          color: var(--ink-on-inverse-muted);
        }
        .stage-visual-control {
          position: absolute;
          inset-block-end: 0.85rem;
          inset-inline-end: 0.85rem;
          z-index: 2;
        }
        .stage-recommendation {
          padding-block: 1rem;
          border-block: 1px solid var(--border-inverse);
        }
        .stage-recommendation-label {
          font-size: var(--text-sm);
        }
        @media (max-width: 960px) {
          .stage-showcase-grid {
            grid-template-columns: 1fr;
          }
        }
      `}</style>
    </div>
  );
}
