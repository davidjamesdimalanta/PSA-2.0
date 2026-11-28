import { ProntoGrid, ProntoTabStrip, ProntoTitle } from './pronto-chrome'

const resolveInvoiceRow = 'CA9958'

type QueueState = 'unresolved' | 'resolved' | 'assigned' | 'accepted'

export function APValidateInvoices({ queue, selected = false, beforeBody }: {
  queue: QueueState
  selected?: boolean
  beforeBody?: React.ReactNode
}) {
  const supplierResolved = queue !== 'unresolved'
  const assigned = queue === 'assigned' || queue === 'accepted'
  const rows = [
    { key: 'PO7073', cells: ['BP0001', 'Boreal Parts Co.', 'MINE', 'PO7073', '22-SEP-2026'] },
    { key: 'PO7075', cells: ['SD0001', 'Summit Drilling', 'MINE', 'PO7075', '22-SEP-2026'] },
    { key: resolveInvoiceRow, cells: [
      supplierResolved ? 'X0001USD' : 'MISFI7087', supplierResolved ? 'Caterpillar USA' : '—',
      assigned ? 'MINE' : '—', supplierResolved ? 'PO-48216' : 'PO7087', '22-SEP-2026',
    ] },
    ...['PO3294', 'PO9958', 'PO9959'].map(po => ({
      key: po, cells: ['X0001USD', 'Caterpillar USA', 'MINE', po, '11-MAR-2025'],
    })),
  ]
  return <>
    <ProntoTitle title="Validate Invoices" target="resolve-title" />
    <ProntoTabStrip>{['Find', 'Correct', 'Accept', 'Reject', 'View Invoice', 'Map'].map(label =>
      <span key={label} className={label === 'Find' ? 'is-current' : undefined}
        data-target={label === 'Correct' ? 'resolve-correct' : label === 'Accept' ? 'process-accept' : undefined}>{label}</span>
    )}</ProntoTabStrip>
    <div className="ap-resolve-body">
      <ProntoGrid className="ap-resolve-grid" rowClass="ap-resolve-row" headClass="ap-resolve-head"
        columns={['Supplier', 'Supplier name', 'Dept', 'PO #', 'Invoice date']}
        columnWidths="1.1fr 2.05fr .65fr 1.75fr 1.85fr"
        rows={rows.map(row => {
          const invoice = row.key === resolveInvoiceRow
          return {
            ...row, target: invoice ? 'resolve-invoice' : undefined,
            className: invoice && queue !== 'accepted' ? 'ap-resolve-flagged' : 'ap-resolve-valid',
            selected: invoice && selected,
            cells: invoice && queue === 'resolved' ? row.cells.map((cell, index) =>
              index === 2 ? <span data-target="process-dept">{cell}</span> : cell) : row.cells,
          }
        })} />
      {beforeBody}
    </div>
  </>
}
