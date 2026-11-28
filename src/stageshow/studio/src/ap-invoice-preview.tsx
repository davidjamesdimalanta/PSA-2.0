const marker = 'data:image/svg+xml;base64,PHN2ZyBwcmVzZXJ2ZUFzcGVjdFJhdGlvPSJub25lIiBvdmVyZmxvdz0idmlzaWJsZSIgc3R5bGU9ImRpc3BsYXk6IGJsb2NrOyIgd2lkdGg9IjQ4IiBoZWlnaHQ9IjQ4IiB2aWV3Qm94PSIwIDAgNDggNDgiIGZpbGw9Im5vbmUiIHhtbG5zPSJodHRwOi8vd3d3LnczLm9yZy8yMDAwL3N2ZyI+CjxnIGlkPSJsdWNpZGUvbWFwLXBpbi14LWluc2lkZSI+CjxnIGlkPSJWZWN0b3IiPgo8cGF0aCBkPSJNMjUuMjAyIDQzLjU5OEMyOC45MjIgNDAuMzg2IDQwIDI5Ljk4NiA0MCAyMEM0MCAxNS43NTY1IDM4LjMxNDMgMTEuNjg2OSAzNS4zMTM3IDguNjg2MjlDMzIuMzEzMSA1LjY4NTcxIDI4LjI0MzUgNCAyNCA0QzE5Ljc1NjUgNCAxNS42ODY5IDUuNjg1NzEgMTIuNjg2MyA4LjY4NjI5QzkuNjg1NzEgMTEuNjg2OSA4IDE1Ljc1NjUgOCAyMEM4IDI5Ljk4NiAxOS4wNzggNDAuMzg2IDIyLjc5OCA0My41OThDMjMuMTQ0NiA0My44NTg2IDIzLjU2NjQgNDMuOTk5NSAyNCA0My45OTk1QzI0LjQzMzYgNDMuOTk5NSAyNC44NTU0IDQzLjg1ODYgMjUuMjAyIDQzLjU5OFoiIGZpbGw9IiM5RDM0NDQiLz4KPHBhdGggZD0iTTI5IDE1TDE5IDI1TTE5IDE1TDI5IDI1TTQwIDIwQzQwIDI5Ljk4NiAyOC45MjIgNDAuMzg2IDI1LjIwMiA0My41OThDMjQuODU1NCA0My44NTg2IDI0LjQzMzYgNDMuOTk5NSAyNCA0My45OTk1QzIzLjU2NjQgNDMuOTk5NSAyMy4xNDQ2IDQzLjg1ODYgMjIuNzk4IDQzLjU5OEMxOS4wNzggNDAuMzg2IDggMjkuOTg2IDggMjBDOCAxNS43NTY1IDkuNjg1NzEgMTEuNjg2OSAxMi42ODYzIDguNjg2MjlDMTUuNjg2OSA1LjY4NTcxIDE5Ljc1NjUgNCAyNCA0QzI4LjI0MzUgNCAzMi4zMTMxIDUuNjg1NzEgMzUuMzEzNyA4LjY4NjI5QzM4LjMxNDMgMTEuNjg2OSA0MCAxNS43NTY1IDQwIDIwWiIgc3Ryb2tlLXdpZHRoPSI0IiBzdHJva2UtbGluZWNhcD0icm91bmQiIHN0cm9rZS1saW5lam9pbj0icm91bmQiIHN0cm9rZT0id2hpdGUiLz4KPC9nPgo8L2c+Cjwvc3ZnPgo='
import './ap-invoice-preview.css'

export function APInvoicePreview({ invoice, amount, missing = false, scanning = false, showValidation = false }: { invoice: string; amount: string; missing?: boolean; scanning?: boolean; showValidation?: boolean }) {
  return <div className="ap-invoice-preview" data-scanning={scanning}>
    <div className="ap-invoice-paper">
      <div className="ap-invoice-letterhead" aria-hidden="true"><i /><b /></div>
      <strong className="ap-invoice-heading">Invoice</strong>
      <span className="ap-invoice-number">{invoice}</span>
      <div className="ap-invoice-address" aria-hidden="true"><i /><i /><i /></div>
      {(missing || showValidation) && <img className="ap-invoice-marker" data-missing={missing} src={marker} alt="" />}
      <div className="ap-invoice-lines" aria-hidden="true"><i /><b /><i /><b /><i /><b /></div>
      <div className="ap-invoice-scan" aria-hidden="true" />
      <div className="ap-invoice-total"><span>Total</span><strong>{amount}</strong></div>
    </div>
  </div>
}
