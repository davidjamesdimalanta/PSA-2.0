import { apGalleryLayout } from '../../ap-gallery-layout'
import type { Act } from '../kit/act'
import { Stage } from '../kit/stage'
import { APValidateInvoices } from './ap-validate-invoices'
import { APInvoicePreview } from './ap-invoice-preview'
import { ProntoField, ProntoTitle } from './pronto-chrome'
const validIcon = 'data:image/svg+xml;base64,PHN2ZyBwcmVzZXJ2ZUFzcGVjdFJhdGlvPSJub25lIiBvdmVyZmxvdz0idmlzaWJsZSIgc3R5bGU9ImRpc3BsYXk6IGJsb2NrOyIgd2lkdGg9IjEwLjAwMDEiIGhlaWdodD0iOC42ODg1NyIgdmlld0JveD0iMCAwIDEwLjAwMDEgOC42ODg1NyIgZmlsbD0ibm9uZSIgeG1sbnM9Imh0dHA6Ly93d3cudzMub3JnLzIwMDAvc3ZnIj4KPHBhdGggaWQ9IlZlY3RvciIgZD0iTTEuMDAwMDIgNC40NzU0NUwzLjc1NDEyIDcuNjg4NTdMOS4wMDAwMiAxLjAwMDA0IiBzdHJva2Utd2lkdGg9IjIiIHN0cm9rZS1saW5lY2FwPSJyb3VuZCIgc3Ryb2tlLWxpbmVqb2luPSJyb3VuZCIgc3Ryb2tlPSIjMTE3QzU0Ii8+Cjwvc3ZnPgo='
const invalidIcon = 'data:image/svg+xml;base64,PHN2ZyBwcmVzZXJ2ZUFzcGVjdFJhdGlvPSJub25lIiBvdmVyZmxvdz0idmlzaWJsZSIgc3R5bGU9ImRpc3BsYXk6IGJsb2NrOyIgd2lkdGg9IjEwIiBoZWlnaHQ9IjEwIiB2aWV3Qm94PSIwIDAgMTAgMTAiIGZpbGw9Im5vbmUiIHhtbG5zPSJodHRwOi8vd3d3LnczLm9yZy8yMDAwL3N2ZyI+CjxwYXRoIGlkPSJWZWN0b3IiIGQ9Ik0xIDFMOSA5TTkgMUwxIDkiIHN0cm9rZS13aWR0aD0iMiIgc3Ryb2tlLWxpbmVjYXA9InJvdW5kIiBzdHJva2UtbGluZWpvaW49InJvdW5kIiBzdHJva2U9IiMxQjI3MzAiLz4KPC9zdmc+Cg=='
const warningIcon = 'data:image/svg+xml;base64,PHN2ZyBwcmVzZXJ2ZUFzcGVjdFJhdGlvPSJub25lIiBvdmVyZmxvdz0idmlzaWJsZSIgc3R5bGU9ImRpc3BsYXk6IGJsb2NrOyIgd2lkdGg9IjI0IiBoZWlnaHQ9IjI0IiB2aWV3Qm94PSIwIDAgMjQgMjQiIGZpbGw9Im5vbmUiIHhtbG5zPSJodHRwOi8vd3d3LnczLm9yZy8yMDAwL3N2ZyI+CjxnIGlkPSJBbGVydCBJY29uIj4KPGcgaWQ9IlZlY3RvciI+CjxwYXRoIGQ9Ik0xMiAyMkMxNy41MjI4IDIyIDIyIDE3LjUyMjggMjIgMTJDMjIgNi40NzcxNSAxNy41MjI4IDIgMTIgMkM2LjQ3NzE1IDIgMiA2LjQ3NzE1IDIgMTJDMiAxNy41MjI4IDYuNDc3MTUgMjIgMTIgMjJaIiBmaWxsPSIjOUQzNDQ0Ii8+CjxwYXRoIGQ9Ik0xMiA4VjEyTTEyIDE2SDEyLjAxTTIyIDEyQzIyIDE3LjUyMjggMTcuNTIyOCAyMiAxMiAyMkM2LjQ3NzE1IDIyIDIgMTcuNTIyOCAyIDEyQzIgNi40NzcxNSA2LjQ3NzE1IDIgMTIgMkMxNy41MjI4IDIgMjIgNi40NzcxNSAyMiAxMloiIHN0cm9rZS13aWR0aD0iMiIgc3Ryb2tlLWxpbmVjYXA9InJvdW5kIiBzdHJva2UtbGluZWpvaW49InJvdW5kIiBzdHJva2U9IndoaXRlIi8+CjwvZz4KPC9nPgo8L3N2Zz4K'
import './hero-ap-resolve.css'

const invoice = 'CA9958'
const supplier = 'Caterpillar USA'
const amount = '2,850.00'
const order = 'PO-48216'
const note = 'Confirmed PO-48216 against the delivery record.'
type Phase = 'validate' | 'selected' | 'missing' | 'focused' | 'corrected' | 'accepted' | 'notes' | 'drafting' | 'drafted' | 'saved' | 'returned'
type State = { phase: Phase; enteredOrder: string; draft: string }

const initial: State = { phase: 'validate', enteredOrder: '', draft: '' }
const poster: State = { phase: 'returned', enteredOrder: order, draft: note }

async function resolveInvoice(act: Act<State>) {
  async function press(target: string, x = .5, y = .5) {
    await act.move({ at: target, x, y }, { duration: 460 })
    await act.wait(90)
    await act.click()
  }

  await act.wait(650)
  await press('resolve-invoice', .62)
  await act.set({ phase: 'selected' })
  await act.wait(700)
  await press('resolve-correct')
  act.mark('missing')
  await act.set({ phase: 'missing' })
  await act.wait(800)
  await press('resolve-po', .22)
  await act.set({ phase: 'focused' })
  await act.type('enteredOrder', order, { interval: 65 })
  act.mark('corrected')
  await act.set({ phase: 'corrected' })
  await act.wait(650)
  await press('resolve-accept')
  await act.set({ phase: 'accepted' })
  await act.wait(180)
  await act.set({ phase: 'notes' })
  await press('resolve-note', .055, .10)
  await act.set({ phase: 'drafting' })
  await act.type('draft', note, { interval: 30 })
  await act.set({ phase: 'drafted' })
  await act.wait(400)
  await press('resolve-save', .83)
  act.mark('saved')
  await act.set({ phase: 'saved' })
  await act.wait(1750)
  await press('resolve-close', .82)
  act.mark('validate-returned')
  await act.set({ phase: 'returned' })
}

function Warning({ children }: { children: string }) {
  return <div className="ap-resolve-warning"><img src={warningIcon} alt="" />{children}</div>
}

function ResolveScene({ phase, enteredOrder, draft }: State) {
  const validate = phase === 'validate' || phase === 'selected' || phase === 'returned'
  const correcting = ['missing', 'focused', 'corrected', 'accepted'].includes(phase)
  const missing = phase === 'missing' || phase === 'focused'
  const saved = phase === 'saved'
  return <div className="ap-resolve-scene" data-phase={phase}>
    {validate ? <APValidateInvoices queue={phase === 'returned' ? 'resolved' : 'unresolved'}
      selected={phase !== 'validate'} beforeBody={phase === 'selected' &&
        <div className="ap-resolve-mapping"><span>Mapping info</span><Warning>Check Supplier Codes</Warning></div>} />
      : correcting ? <>
      <ProntoTitle title="Correct Invoice" />
      <div className="ap-resolve-body ap-resolve-correction">
        <div className="ap-resolve-fields">
          <div className="ap-resolve-field-heading">Captured details</div>
          {[['Supplier',supplier],['Invoice',invoice],['Amount',amount]].map(([label,value]) =>
            <ProntoField key={label} label={label} value={value} indicator={<img src={validIcon} alt="" />} />
          )}
          <ProntoField label="PO #" value={enteredOrder || '--'} target="resolve-po" cursor="ibeam" state={phase==='focused'?'active':missing?'empty':'filled'} indicator={<img src={missing?invalidIcon:validIcon} alt="" />} />
          <div className="ap-resolve-validation" data-missing={missing}><Warning>Missing PO #</Warning></div>
          <div className="ap-resolve-actions"><span data-target="resolve-accept">Accept</span><span>Reject</span></div>
        </div>
        <APInvoicePreview invoice={invoice} amount={amount} missing={missing} showValidation />
      </div>
    </> : <>
      <ProntoTitle title={<>Invoice Notes:<small className="ap-resolve-note-compact">{invoice}, {supplier}</small><span className="ap-resolve-note-desktop"> {invoice}, {supplier}</span></>} />
      <div className="ap-resolve-body ap-resolve-note-editor">
        <div className="ap-resolve-note-label">Invoice notes</div>
        <div className="ap-resolve-note-input" data-target="resolve-note" data-cursor="ibeam"
          data-editing={phase === 'drafting'} data-saved={saved}>{draft}</div>
        <div className="ap-resolve-actions">
          <span className="ap-resolve-saved" data-saved={saved}><img src={validIcon} alt="" />Note saved</span>
          <span className="ap-resolve-save" data-target="resolve-save" data-saved={saved}>Save</span>
          <span className="ap-resolve-close" data-target={saved ? 'resolve-close' : undefined}>{saved ? 'Close' : 'Cancel'}</span>
        </div>
      </div>
    </>}
  </div>
}

export function APResolveHero() {
  return <div className="ap-resolve-host" role="img" aria-label="Validate invoice CA9958, correct the missing purchase order, then save a note recording the correction.">
    <Stage<State> {...apGalleryLayout}
      initial={initial} poster={poster} cursor={{ at: { x: 24, y: 44 }, idle: 2200 }} script={resolveInvoice} play="once" fill fidelity="standard">
      {state => <ResolveScene {...state} />}
    </Stage>
  </div>
}
