import { Suspense, lazy, useEffect, useState } from 'react';
import { capabilities, groups as capabilityGroups, type Capability } from '../visuals/services/capabilities';

const DotMorph = lazy(() => import('../visuals/services/DotMorph'));

export default function ServicesCapabilityStudio() {
  const [selected, setSelected] = useState<Capability>(capabilities[0]);
  const [replayCount, setReplayCount] = useState(0);
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  return (
    <div className="services-studio">
      <div className="services-list">
        {capabilityGroups.map((group) => (
          <div key={group.title} className="services-group">
            <h3>{group.title}</h3>
            <ul className="services-items">
              {group.items.map((item) => {
                const isActive = item.id === selected.id;
                return (
                  <li key={item.id}>
                    <button
                      type="button"
                      className={`service-row${isActive ? ' is-active' : ''}`}
                      aria-current={isActive ? 'true' : undefined}
                      onClick={() => {
                        if (isActive) setReplayCount((c) => c + 1);
                        else setSelected(item);
                      }}
                    >
                      <span className="service-row-title">{item.title}</span>
                      <span className="service-row-desc">{item.description}</span>
                    </button>
                  </li>
                );
              })}
            </ul>
          </div>
        ))}
      </div>

      <div className="services-stage">
        <div className="services-canvas-wrap">
          {mounted && (
            <Suspense fallback={<div className="services-fallback" aria-hidden="true" />}>
              <DotMorph capability={selected} replay={replayCount} surface="dark" />
            </Suspense>
          )}
        </div>
        <div className="services-stage-meta">
          <div className="stack-sm">
            <h3>{selected.title}</h3>
            <p>{selected.description}</p>
          </div>
          <button
            type="button"
            className="motion-toggle motion-toggle--inverse"
            onClick={() => setReplayCount((c) => c + 1)}
          >
            Replay diagram
          </button>
        </div>
      </div>

      <style>{`
        .services-studio {
          display: grid;
          grid-template-columns: minmax(0, 1fr) minmax(0, 1.05fr);
          gap: clamp(2rem, 4vw, 4rem);
          align-items: start;
        }
        .services-list {
          display: flex;
          flex-direction: column;
          gap: 2.25rem;
        }
        .services-group h3 {
          padding-block-end: 0.75rem;
          border-block-end: 1px solid var(--border-subtle);
          margin-block-end: 0.25rem;
        }
        .services-items {
          list-style: none;
          padding: 0;
          margin: 0;
        }
        .service-row {
          display: flex;
          flex-direction: column;
          gap: 0.3rem;
          inline-size: 100%;
          padding-block: 1rem;
          padding-inline: 0.85rem;
          border: 0;
          border-block-end: 1px solid var(--border-subtle);
          border-inline-start: 3px solid transparent;
          background: transparent;
          text-align: start;
          cursor: pointer;
          transition:
            background-color var(--dur-fast) var(--ease-out-expo),
            border-color var(--dur-fast) var(--ease-out-expo);
        }
        .service-row:hover {
          background-color: var(--bg-surface);
        }
        .service-row.is-active {
          background-color: var(--bg-surface);
          border-inline-start-color: var(--accent);
        }
        .service-row-title {
          font-size: var(--text-body);
          font-weight: 700;
          color: var(--ink-primary);
        }
        .service-row-desc {
          font-size: var(--text-sm);
          color: var(--ink-secondary);
          line-height: 1.45;
        }
        .services-stage {
          position: sticky;
          inset-block-start: calc(var(--header-height) + 2rem);
          background-color: var(--bg-inverse);
          color: var(--ink-on-inverse);
          border: 1px solid var(--border-subtle);
        }
        .services-canvas-wrap {
          aspect-ratio: 4 / 3;
          inline-size: 100%;
          position: relative;
        }
        .services-canvas-wrap .service-dot-field {
          inline-size: 100%;
          block-size: 100%;
        }
        .services-fallback {
          inline-size: 100%;
          block-size: 100%;
          background-color: var(--bg-inverse);
        }
        .services-stage-meta {
          padding: 1.5rem;
          border-block-start: 1px solid var(--border-inverse);
          display: flex;
          flex-wrap: wrap;
          align-items: flex-start;
          justify-content: space-between;
          gap: 1rem;
        }
        .services-stage-meta p {
          font-size: var(--text-sm);
          color: var(--ink-on-inverse-muted);
        }
        @media (max-width: 960px) {
          .services-studio {
            grid-template-columns: 1fr;
          }
          .services-stage {
            position: static;
            order: -1;
          }
        }
      `}</style>
    </div>
  );
}
