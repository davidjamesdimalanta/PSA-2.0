import { apGalleryLayout } from '../../ap-gallery-layout'
import { Paperclip } from 'lucide-react'
import type { Act } from '../kit/act'
import type { Rect } from '../kit/measure'
import { Fly } from '../kit/motion/Fly'
import { Stage } from '../kit/stage'
import { ProntoField, ProntoTitle } from './pronto-chrome'
import { APInvoicePreview } from './ap-invoice-preview'
const ocrIcon = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAADEAAAAxCAYAAABznEEcAAACMElEQVR4nN1Zy00DMRB9NjmjpAM6oAQQBRCgAAIVQAOQiAoAcQYq4NdAgAroACkNEHHiAkaWHGnleNeesZ1N/KQ9JNr5vB372R4L3Pxg1SFRACQKgEShJLoAXgGogOfJvB+DHjFeL4REH8BWYAL63UEkiV1ivMMQEhvEJKYABPigVjKoEhSMATxH+rgD8Eh4/5dD4tx8adezYyqhxysX3wAOGmKc+RzYJGKGRS6sUUmEftFcZAXHqMMMViWrlWUbfHxU5pVKQULUlFPUBBgBGCIepwCuA0nM5SMD1cDlXDs6QRqMCFWYy8euhDJqU8WkxpmyNF6rGBUXAWvF1JePcGzFtcNbAPtmHdgzMuiCipyUtr1wVGQdwH1TPi4SMUn4YCcZQmLpdrG+BBXHaWoSrSyWMrG/mO0HGzkqMfCcCY5LqMRf4phYtDr57MUyqFNRE1tYhOzfPvuF7GKpyWRVLZnB58qrE0pQJ0EcOrHq1moHMKmKSbQDlZKcRFrEqpDK0Yul9lpzLHZdXz4dTy921mu9CghmNwxmk7w62Tnbir4vn05AL9Z3/u1WDvtcTBtIuvIhdzuadD0m8Souibvgxm5H3Zh2fSFhyvoJYBN8vAF4j7B3tmxcUA3/vZintd6s5BglViWqLau1n3t9oNqyKjFs+c5u5KtebCW0bh8t8M7O2YuVAb1PH77Ah2BUchJSCcod2ph432ZDMeI92JWIPU8sBSRWD6IEEqoEErBRBIl/ACavZb+p5m4AAAAASUVORK5CYII='
import './hero-ap-inbox.css'

const invoices = [
  { supplier: 'Boreal Parts Co.', id: 'INV-5208', order: 'PO-1042', amount: '$2,850.00' },
  { supplier: 'Summit Drilling', id: 'INV-5214', order: 'PO-1089', amount: '$6,420.00' },
  { supplier: 'Northline Logistics', id: 'INV-5221', order: 'PO-1103', amount: '$1,180.00' },
  { supplier: 'Cedar Safety Supply', id: 'INV-5236', order: 'PO-1127', amount: '$946.50' },
  { supplier: 'Granite Fuel Services', id: 'INV-5242', order: 'PO-1151', amount: '$4,725.00' },
]

type State = {
  inbox: number
  capture: number
  fields: number
  phase: 'settled' | 'leaving' | 'queued' | 'received' | 'flying' | 'capturing'
  flight: { from: Rect; to: Rect } | null
}

const initial: State = { inbox: invoices.length - 1, capture: invoices.length - 1, fields: 4, phase: 'settled', flight: null }
const flightDuration = 650

async function sequence(act: Act<State>) {
  for (let index = 0; index < invoices.length; index++) {
    await act.wait(1550)
    const previous = (index + invoices.length - 1) % invoices.length
    const filled = { capture: previous, fields: 4, flight: null }
    act.mark('oldest-invoice-exits')
    act.put({ ...filled, inbox: previous, phase: 'leaving' })
    await act.wait(280)
    act.put({ ...filled, inbox: index, phase: 'queued' })
    await act.wait(80)
    act.mark('invoice-arrives')
    act.put({ ...filled, inbox: index, phase: 'received' })
    await act.wait(520)
    const flight = { from: act.rect('inbox-attachment'), to: act.rect('capture-icon') }
    act.put({ ...filled, inbox: index, phase: 'received', flight })
    await act.wait(120)
    act.mark('invoice-handoff')
    act.put({ ...filled, inbox: index, phase: 'flying', flight })
    await act.wait(flightDuration + 30)
    act.mark('ocr-populates')
    for (let fields = 0; fields < 4; fields++) {
      act.put({ inbox: index, capture: index, fields, phase: 'capturing', flight: null })
      await act.wait(fields === 0 ? 250 : 160)
    }
    act.put({ inbox: index, capture: index, fields: 4, phase: 'settled', flight: null })
  }
}

function OcrIcon({ target, visible = true }: { target?: string; visible?: boolean }) {
  return <span className="ap-inbox-icon" data-target={target} data-visible={visible}>
    <img src={ocrIcon} alt="" />
  </span>
}

function Scene({ state }: { state: State }) {
  const invoice = invoices[state.capture]
  const fields = [
    ['Supplier', invoice.supplier],
    ['Invoice', invoice.id],
    ['PO #', invoice.order],
    ['Amount', invoice.amount],
  ]
  return <div className="ap-inbox-scene" data-phase={state.phase}>
    <div className="ap-inbox-mail" style={{ '--ap-inbox-rows': invoices.length } as React.CSSProperties}>
      <ProntoTitle title="Inbox" options="none" />
      <div className="ap-inbox-messages">
        {invoices.map((_, offset) => {
          const message = invoices[(state.inbox - offset + invoices.length) % invoices.length]
          const leaves = state.phase === 'leaving' && offset === invoices.length - 1
          const queued = state.phase === 'queued' && offset === 0
          return <div className="ap-inbox-row" key={message.id} data-collapsed={queued}
            data-edge={leaves ? 'bottom' : 'top'}>
            <div className="ap-inbox-message" data-new={offset === 0}>
              <Paperclip size={14} aria-hidden="true" />
              <strong>{message.supplier}</strong>
              <span>{message.id}.pdf</span>
              {offset === 0 && <OcrIcon target="inbox-attachment" visible={state.phase === 'received'} />}
            </div>
          </div>
        })}
      </div>
    </div>
    <div className="ap-inbox-capture">
      <div className="ap-inbox-capture-title">
        <ProntoTitle title="Invoice Capture: PSA Air" options="none" />
        <OcrIcon target="capture-icon" visible={state.phase !== 'received' && state.phase !== 'flying'} />
      </div>
      <div className="ap-inbox-body">
        <div className="ap-inbox-fields">
          {fields.map(([label, value], index) => <ProntoField key={label} label={label}
            state={state.phase === 'capturing' && index === state.fields - 1 ? 'active' : state.fields > index ? 'filled' : 'empty'}
            value={<span className="ap-inbox-value" data-visible={state.fields > index}>{value}</span>}
          />)}
        </div>
        <div className="ap-inbox-paper" key={invoice.id}>
          <APInvoicePreview invoice={invoice.id} amount={invoice.amount} scanning={state.phase === 'capturing'} />
        </div>
      </div>
    </div>
    {state.flight && <Fly {...state.flight} duration={flightDuration} go={state.phase === 'flying'}><OcrIcon /></Fly>}
  </div>
}

export function APInboxHero() {
  return <div className="ap-inbox-host" role="img" aria-label="Supplier invoices arrive in an inbox. Each attachment moves to PSA Air, where OCR fills the supplier, invoice number, purchase order and amount.">
    <Stage<State> {...apGalleryLayout}
      initial={initial} poster={initial} script={sequence} play="loop" fill fidelity="standard">
      {state => <Scene state={state} />}
    </Stage>
  </div>
}
