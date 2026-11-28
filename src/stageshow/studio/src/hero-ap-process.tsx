import { apGalleryLayout } from '../../ap-gallery-layout'
import type { Act } from '../kit/act'
import { Stage } from '../kit/stage'
import { APValidateInvoices } from './ap-validate-invoices'
import { ProntoGrid, ProntoTabStrip, ProntoTitle } from './pronto-chrome'
import './hero-ap-resolve.css'
import './hero-ap-process.css'

type Phase = 'returned' | 'departments' | 'selected' | 'assigned' | 'accepted'
type State = { phase: Phase }

const departments = [
  ['CFIN', 'Corporate Finance'], ['EXPL', 'Exploration'], ['FINC', 'Finance'],
  ['MIMA', 'Mine Maintenance'], ['MINE', 'Mining'], ['MIOP', 'Mine Operations'], ['MITS', 'Mine Tech Services'],
]

async function processInvoice(act: Act<State>) {
  async function press(target: string, x = .8) {
    await act.move({ at: target, x, y: .6 }, { duration: 540 })
    await act.wait(120)
    await act.click()
  }

  await act.wait(1300)
  await press('process-dept')
  act.mark('departments')
  await act.set({ phase: 'departments' })
  await act.wait(700)
  await press('process-mining')
  await act.set({ phase: 'selected' })
  await press('process-select')
  act.mark('department-assigned')
  await act.set({ phase: 'assigned' })
  await act.wait(1100)
  await press('process-accept')
  act.mark('accepted')
  await act.set({ phase: 'accepted' })
}

function ProcessScene({ phase }: State) {
  const choosing = phase === 'departments' || phase === 'selected'
  return <div className="ap-resolve-scene ap-process-scene" data-phase={phase}>
    {choosing ? <>
      <ProntoTitle title="Departments" />
      <ProntoTabStrip><span className="is-current">Find</span><span data-target="process-select">Select</span></ProntoTabStrip>
      <div className="ap-resolve-body">
        <ProntoGrid className="ap-process-departments" rowClass="ap-process-department-row"
          headClass="ap-process-department-head" columns={['Dept', 'Department']} columnWidths="92px 1fr"
          rows={departments.map(cells => ({
            key: cells[0], cells, target: cells[0] === 'MINE' ? 'process-mining' : undefined,
            selected: cells[0] === 'MINE' && phase === 'selected',
          }))} />
      </div>
    </> : <APValidateInvoices queue={phase === 'accepted' ? 'accepted' : phase === 'assigned' ? 'assigned' : 'resolved'}
      selected={phase !== 'accepted'} />}
  </div>
}

export function APProcessHero() {
  return <div className="ap-resolve-host ap-process-host" role="img" aria-label="In Validate Invoices, Accounts Payable assigns the Mining department code and clicks Accept. All invoices are then green.">
    <Stage<State> {...apGalleryLayout}
      initial={{ phase: 'returned' }} poster={{ phase: 'accepted' }} script={processInvoice} play="once"
      cursor={{ at: { x: 22, y: 45 }, idle: 2900 }} fill fidelity="standard">
      {state => <ProcessScene {...state} />}
    </Stage>
  </div>
}
