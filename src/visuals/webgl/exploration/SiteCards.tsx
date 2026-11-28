import type { RefObject } from "react";
import {
  annotationsFor,
  financialStage,
  project,
  purchaseOrders,
  invoices,
  money,
  recordedCosts,
  outstandingCommitments,
} from "./campaignRecords";
export function SiteCards({
  progress,
  host,
  visible,
}: {
  progress: number;
  host: RefObject<HTMLDivElement | null>;
  visible: boolean;
}) {
  const stage = financialStage(progress),
    annotations = annotationsFor(progress);
  return (
    <div
      className="site-card-layer"
      data-financial-stage={stage}
      ref={host}
      style={{ visibility: visible ? "visible" : "hidden" }}
    >
      <svg className="site-card-leader" aria-hidden="true">
        {annotations.map((a) => (
          <g key={a.id}>
            <path data-site-leader={a.id} />
            <circle data-site-pin={a.id} r="3" />
          </g>
        ))}
      </svg>
      {annotations.map((a) => {
        const po = purchaseOrders.find((r) => r.id === a.id),
          invoice = invoices.find((r) => r.id === a.id);
        return (
          <aside
            key={a.id}
            className={`site-glass-card card-${a.kind}`}
            data-site-card={a.id}
            data-example-record={a.id}
          >
            <div className="site-card-identity">
              <i />
              <strong>{a.id}</strong>
              <span>
                {a.kind === "project"
                  ? "Exploration program"
                  : a.kind === "po"
                    ? "Purchase order"
                    : "Supplier invoice"}
              </span>
            </div>
            {a.kind === "project" ? (
              <>
                <h4>Exploration property</h4>
                <div className="site-project-total">
                  <span>Recorded costs</span>
                  <strong data-project-total={stage === 3 ? recordedCosts : ""}>
                    {stage === 3 ? money(recordedCosts) : "—"}
                  </strong>
                </div>
                <dl className="site-financial-summary">
                  <div>
                    <dt>Budget</dt>
                    <dd>{money(project.budget)}</dd>
                  </div>
                  {stage === 3 && (
                    <div>
                      <dt>Outstanding commitments</dt>
                      <dd>{money(outstandingCommitments)}</dd>
                    </div>
                  )}
                </dl>
              </>
            ) : po ? (
              <>
                <h4>{po.name}</h4>
                <div className="site-card-value">
                  <span>{project.id}</span>
                  <strong>{money(po.amount)}</strong>
                </div>
              </>
            ) : invoice ? (
              <>
                <h4>{invoice.name}</h4>
                <div className="site-card-value">
                  <span>
                    {invoice.po} <small>· {project.id}</small>
                  </span>
                  <strong>{money(invoice.amount)}</strong>
                </div>
              </>
            ) : null}
            <i className="site-card-notch" aria-hidden="true" />
          </aside>
        );
      })}
      <span className="site-example-note">Illustrative records · CAD</span>
    </div>
  );
}
