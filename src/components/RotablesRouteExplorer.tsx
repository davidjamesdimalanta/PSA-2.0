import { useState } from 'react';

type RepairRoute = 'both' | 'internal' | 'vendor';

interface FlowStage {
  id: string;
  title: string;
  steps: { title: string; detail: string }[];
  outcome: string;
  branch: 'shared' | 'internal' | 'vendor';
}

const stages: FlowStage[] = [
  {
    id: 'changeout',
    title: 'Maintenance work order and component swap-out',
    branch: 'shared',
    steps: [
      { title: 'Maintenance work order', detail: 'Raise work order on haul truck TR001 and request serviceable engine.' },
      { title: 'Issue replacement rotable', detail: 'Issue serialized engine E00B from spare-parts warehouse via picking slip.' },
      { title: 'Component changeout', detail: 'Fit E00B into TR001 and remove worn engine E00A with meter reading recorded.' },
    ],
    outcome: 'E00B installed on TR001, E00A removed for return',
  },
  {
    id: 'return',
    title: 'Return receipt and condition inspection',
    branch: 'shared',
    steps: [
      { title: 'Record rotable return', detail: 'Generate return pick slip transferring E00A to the repairs warehouse.' },
      { title: 'Inspect and select repair path', detail: 'Assess wear condition and assign E00A to internal workshop or external vendor.' },
    ],
    outcome: 'E00A logged in repairs warehouse with full asset history',
  },
  {
    id: 'internal',
    title: 'Internal workshop repair route',
    branch: 'internal',
    steps: [
      { title: 'Internal repair job', detail: 'Open workshop rebuild work order tied to serial E00A and issue rebuild parts.' },
      { title: 'Repair complete', detail: 'Record technician labor hours, rebuild parts cost, and workshop sign-off.' },
    ],
    outcome: 'Internal rebuild costs linked to serial E00A',
  },
  {
    id: 'vendor',
    title: 'External repair vendor route',
    branch: 'vendor',
    steps: [
      { title: 'Send for external repair', detail: 'Raise repair purchase order and dispatch serial E00A to specialist vendor.' },
      { title: 'Vendor return receipt', detail: 'Receive refurbished E00A back on site and match external repair invoice to PO.' },
    ],
    outcome: 'External repair PO costs linked to serial E00A',
  },
  {
    id: 'reuse',
    title: 'Quality inspection, stock availability, and reuse',
    branch: 'shared',
    steps: [
      { title: 'QA and inspection', detail: 'Verify mechanical readiness and compliance sign-off before releasing component.' },
      { title: 'Available inventory', detail: 'Transfer E00A back into serviceable spare-parts stock visible to planners.' },
      { title: 'Ready for reissue', detail: 'Allocate E00A to the next scheduled changeout without purchasing a duplicate spare.' },
    ],
    outcome: 'E00A serviceable in stock with complete serial history',
  },
];

export default function RotablesRouteExplorer() {
  const [route, setRoute] = useState<RepairRoute>('both');

  const isStageActive = (branch: FlowStage['branch']) =>
    branch === 'shared' || route === 'both' || route === branch;

  return (
    <div className="rotables-explorer">
      <div className="rotables-controls" role="radiogroup" aria-label="Select rotable repair route">
        {(
          [
            ['both', 'Both repair routes'],
            ['internal', 'Internal workshop'],
            ['vendor', 'External vendor'],
          ] as const
        ).map(([value, label]) => (
          <label key={value} className={`rotables-segment${route === value ? ' is-selected' : ''}`}>
            <input
              type="radio"
              name="rotables-route"
              value={value}
              checked={route === value}
              onChange={() => setRoute(value)}
              className="visually-hidden"
            />
            <span>{label}</span>
          </label>
        ))}
      </div>

      <div className="rotables-diagram">
        {stages.map((stage) => {
          const active = isStageActive(stage.branch);
          return (
            <section
              key={stage.id}
              className={`rotables-stage${active ? ' is-active' : ' is-muted'}`}
              aria-label={stage.title}
            >
              <div className="rotables-stage-head">
                <h3>{stage.title}</h3>
              </div>
              <div className="rotables-steps">
                {stage.steps.map((step) => (
                  <div key={step.title} className="rotables-step">
                    <p className="rotables-step-title">{step.title}</p>
                    <p className="rotables-step-detail">{step.detail}</p>
                  </div>
                ))}
              </div>
              <div className="rotables-outcome">
                <span className="rotables-outcome-label">Outcome</span>
                <span>{stage.outcome}</span>
              </div>
            </section>
          );
        })}
      </div>

      <style>{`
        .rotables-explorer {
          display: flex;
          flex-direction: column;
          gap: 1.75rem;
        }
        .rotables-controls {
          display: inline-flex;
          flex-wrap: wrap;
          border: 1px solid var(--border-inverse);
          inline-size: fit-content;
        }
        .rotables-segment {
          min-block-size: 2.75rem;
          padding-inline: 1.15rem;
          display: inline-flex;
          align-items: center;
          font-size: var(--text-sm);
          font-weight: 700;
          color: var(--ink-on-inverse-muted);
          cursor: pointer;
          border-inline-end: 1px solid var(--border-inverse);
          transition:
            background-color var(--dur-fast) var(--ease-out-expo),
            color var(--dur-fast) var(--ease-out-expo);
        }
        .rotables-segment:last-child {
          border-inline-end: 0;
        }
        .rotables-segment.is-selected {
          background-color: var(--accent-on-inverse);
          color: var(--psa-blue-dark);
        }
        .rotables-segment:has(input:focus-visible) {
          outline: 2px solid var(--accent-on-inverse);
          outline-offset: 2px;
        }
        .rotables-diagram {
          display: grid;
          gap: 1.25rem;
        }
        .rotables-stage {
          border: 1px solid var(--border-inverse);
          background-color: var(--bg-inverse-elevated);
          transition: opacity var(--dur-base) var(--ease-out-expo), border-color var(--dur-base) var(--ease-out-expo);
        }
        .rotables-stage.is-active {
          opacity: 1;
          border-color: var(--accent-on-inverse);
        }
        .rotables-stage.is-muted {
          opacity: 0.42;
        }
        .rotables-stage-head {
          padding: 1rem 1.25rem;
          border-block-end: 1px solid var(--border-inverse);
        }
        .rotables-steps {
          display: grid;
          grid-template-columns: repeat(auto-fit, minmax(15rem, 1fr));
        }
        .rotables-step {
          padding: 1.15rem 1.25rem;
          border-inline-end: 1px solid var(--border-inverse);
          display: flex;
          flex-direction: column;
          gap: 0.35rem;
        }
        .rotables-step:last-child {
          border-inline-end: 0;
        }
        .rotables-step-title {
          font-size: var(--text-body);
          font-weight: 700;
          color: var(--ink-on-inverse);
        }
        .rotables-step-detail {
          font-size: var(--text-sm);
          color: var(--ink-on-inverse-muted);
          line-height: 1.48;
        }
        .rotables-outcome {
          padding: 0.85rem 1.25rem;
          border-block-start: 1px solid var(--border-inverse);
          display: flex;
          flex-wrap: wrap;
          gap: 0.75rem 1.5rem;
          font-size: var(--text-sm);
          color: var(--ink-on-inverse);
        }
        .rotables-outcome-label {
          font-weight: 700;
          color: var(--accent-on-inverse);
        }
        @media (max-width: 720px) {
          .rotables-step {
            border-inline-end: 0;
            border-block-end: 1px solid var(--border-inverse);
          }
          .rotables-step:last-child {
            border-block-end: 0;
          }
        }
      `}</style>
    </div>
  );
}
