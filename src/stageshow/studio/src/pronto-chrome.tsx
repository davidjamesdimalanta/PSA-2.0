/// <reference types="vite/client" />
import type { CSSProperties, ReactNode } from 'react'
const heart = 'data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iMTUuMzMzNCIgaGVpZ2h0PSIxOCIgdmlld0JveD0iLTEgLTEgMTUuMzMzNCAxOCIgZmlsbD0ibm9uZSIgeG1sbnM9Imh0dHA6Ly93d3cudzMub3JnLzIwMDAvc3ZnIj4KPGcgaWQ9Imx1Y2lkZS9oZWFydCI+CjxwYXRoIGlkPSJWZWN0b3IiIGQ9Ik0wIDYuMDA1NDlDMS4zNjMxMmUtMDUgNS4yNjM2MiAwLjIyNTA2MiA0LjUzOTIxIDAuNjQ1NDIyIDMuOTI3OTNDMS4wNjU3OCAzLjMxNjY1IDEuNjYxNjggMi44NDcyNiAyLjM1NDQxIDIuNTgxNzZDMy4wNDcxMyAyLjMxNjI1IDMuODA0MSAyLjI2NzEyIDQuNTI1MzQgMi40NDA4NUM1LjI0NjU4IDIuNjE0NTkgNS44OTgxNSAzLjAwMzAxIDYuMzk0IDMuNTU0ODJDNi40Mjg5MiAzLjU5MjE3IDYuNDcxMTUgMy42MjE5NCA2LjUxODA1IDMuNjQyMjlDNi41NjQ5NSAzLjY2MjY0IDYuNjE1NTQgMy42NzMxNSA2LjY2NjY3IDMuNjczMTVDNi43MTc4IDMuNjczMTUgNi43NjgzOCAzLjY2MjY0IDYuODE1MjggMy42NDIyOUM2Ljg2MjE5IDMuNjIxOTQgNi45MDQ0MSAzLjU5MjE3IDYuOTM5MzMgMy41NTQ4MkM3LjQzMzYzIDIuOTk5NDIgOC4wODUzNSAyLjYwNzczIDguODA3NzYgMi40MzE4OUM5LjUzMDE2IDIuMjU2MDUgMTAuMjg5IDIuMzA0MzkgMTAuOTgzMiAyLjU3MDQ4QzExLjY3NzUgMi44MzY1NyAxMi4yNzQzIDMuMzA3NzkgMTIuNjk0MSAzLjkyMTQyQzEzLjExMzkgNC41MzUwNiAxMy4zMzY5IDUuMjYyIDEzLjMzMzMgNi4wMDU0OUMxMy4zMzMzIDcuNTMyMTYgMTIuMzMzMyA4LjY3MjE2IDExLjMzMzMgOS42NzIxNkw3LjY3MiAxMy4yMTQyQzcuNTQ3NzggMTMuMzU2OCA3LjM5NDYyIDEzLjQ3MTQgNy4yMjI3IDEzLjU1MDRDNy4wNTA3OCAxMy42MjkzIDYuODY0MDMgMTMuNjcwNyA2LjY3NDg2IDEzLjY3MTlDNi40ODU2OSAxMy42NzMxIDYuMjk4NDMgMTMuNjM0IDYuMTI1NTIgMTMuNTU3M0M1Ljk1MjYyIDEzLjQ4MDYgNS43OTgwMiAxMy4zNjc5IDUuNjcyIDEzLjIyNjhMMiA5LjY3MjE2QzEgOC42NzIxNiAwIDcuNTM4ODIgMCA2LjAwNTQ5WiIgc3Ryb2tlLXdpZHRoPSIxLjMzMzMzIiBzdHJva2UtbGluZWNhcD0icm91bmQiIHN0cm9rZS1saW5lam9pbj0icm91bmQiIHN0cm9rZT0iIzVFNUU1RiIvPgo8L2c+Cjwvc3ZnPgo='
const settings = 'data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iMTMuOTQxOCIgaGVpZ2h0PSIxOCIgdmlld0JveD0iLTEgLTEgMTMuOTQxOCAxOCIgZmlsbD0ibm9uZSIgeG1sbnM9Imh0dHA6Ly93d3cudzMub3JnLzIwMDAvc3ZnIj4KPGcgaWQ9Imx1Y2lkZS9zZXR0aW5ncyI+CjxwYXRoIGlkPSJWZWN0b3IiIGQ9Ik00LjQxODI0IDIuNzU3NjdDNC40NTQ5NyAyLjM3MTIzIDQuNjM0NDYgMi4wMTIzNiA0LjkyMTY0IDEuNzUxMTlDNS4yMDg4MiAxLjQ5MDAxIDUuNTgzMDYgMS4zNDUyOCA1Ljk3MTI0IDEuMzQ1MjhDNi4zNTk0MiAxLjM0NTI4IDYuNzMzNjYgMS40OTAwMSA3LjAyMDg0IDEuNzUxMTlDNy4zMDgwMiAyLjAxMjM2IDcuNDg3NTEgMi4zNzEyMyA3LjUyNDI0IDIuNzU3NjdDNy41NDYzMiAzLjAwNzMgNy42MjgyMSAzLjI0Nzk1IDcuNzYzIDMuNDU5MjNDNy44OTc3OCAzLjY3MDUxIDguMDgxNDggMy44NDYyMSA4LjI5ODU1IDMuOTcxNDVDOC41MTU2MiA0LjA5NjcgOC43NTk2NyA0LjE2NzggOS4wMTAwNCA0LjE3ODc1QzkuMjYwNDEgNC4xODk2OSA5LjUwOTczIDQuMTQwMTYgOS43MzY5MSA0LjAzNDMzQzEwLjA4OTYgMy44NzQxOSAxMC40ODk0IDMuODUxMDEgMTAuODU4MiAzLjk2OTMyQzExLjIyNzEgNC4wODc2NCAxMS41Mzg4IDQuMzM4OTcgMTEuNzMyNiA0LjY3NDRDMTEuOTI2NCA1LjAwOTg0IDExLjk4ODQgNS40MDUzOCAxMS45MDY3IDUuNzg0MDVDMTEuODI0OSA2LjE2MjcxIDExLjYwNTIgNi40OTc0MSAxMS4yOTAyIDYuNzIzQzExLjA4NTIgNi44NjY5IDEwLjkxNzggNy4wNTgwNyAxMC44MDIyIDcuMjgwMzVDMTAuNjg2NiA3LjUwMjYzIDEwLjYyNjMgNy43NDk0NyAxMC42MjYzIDhDMTAuNjI2MyA4LjI1MDUzIDEwLjY4NjYgOC40OTczNyAxMC44MDIyIDguNzE5NjVDMTAuOTE3OCA4Ljk0MTkzIDExLjA4NTIgOS4xMzMxIDExLjI5MDIgOS4yNzdDMTEuNjA1MiA5LjUwMjU5IDExLjgyNDkgOS44MzcyOSAxMS45MDY3IDEwLjIxNkMxMS45ODg0IDEwLjU5NDYgMTEuOTI2NCAxMC45OTAyIDExLjczMjYgMTEuMzI1NkMxMS41Mzg4IDExLjY2MSAxMS4yMjcxIDExLjkxMjQgMTAuODU4MiAxMi4wMzA3QzEwLjQ4OTQgMTIuMTQ5IDEwLjA4OTYgMTIuMTI1OCA5LjczNjkxIDExLjk2NTdDOS41MDk3MyAxMS44NTk4IDkuMjYwNDEgMTEuODEwMyA5LjAxMDA0IDExLjgyMTNDOC43NTk2NyAxMS44MzIyIDguNTE1NjIgMTEuOTAzMyA4LjI5ODU1IDEyLjAyODVDOC4wODE0OCAxMi4xNTM4IDcuODk3NzggMTIuMzI5NSA3Ljc2MyAxMi41NDA4QzcuNjI4MjEgMTIuNzUyMSA3LjU0NjMyIDEyLjk5MjcgNy41MjQyNCAxMy4yNDIzQzcuNDg3NTEgMTMuNjI4OCA3LjMwODAyIDEzLjk4NzYgNy4wMjA4NCAxNC4yNDg4QzYuNzMzNjYgMTQuNTEgNi4zNTk0MiAxNC42NTQ3IDUuOTcxMjQgMTQuNjU0N0M1LjU4MzA2IDE0LjY1NDcgNS4yMDg4MiAxNC41MSA0LjkyMTY0IDE0LjI0ODhDNC42MzQ0NiAxMy45ODc2IDQuNDU0OTcgMTMuNjI4OCA0LjQxODI0IDEzLjI0MjNDNC4zOTYyIDEyLjk5MjYgNC4zMTQzIDEyLjc1MTkgNC4xNzk0OCAxMi41NDA1QzQuMDQ0NjYgMTIuMzI5MiAzLjg2MDg5IDEyLjE1MzQgMy42NDM3MyAxMi4wMjgxQzMuNDI2NTcgMTEuOTAyOSAzLjE4MjQyIDExLjgzMTggMi45MzE5NiAxMS44MjA5QzIuNjgxNSAxMS44MTAxIDIuNDMyMTEgMTEuODU5NyAyLjIwNDkxIDExLjk2NTdDMS44NTIxNyAxMi4xMjU4IDEuNDUyNDYgMTIuMTQ5IDEuMDgzNTcgMTIuMDMwN0MwLjcxNDY4OSAxMS45MTI0IDAuNDAzMDIxIDExLjY2MSAwLjIwOTIyOCAxMS4zMjU2QzAuMDE1NDM1NiAxMC45OTAyIC0wLjA0NjYxNzUgMTAuNTk0NiAwLjAzNTE0NjEgMTAuMjE2QzAuMTE2OTEgOS44MzcyOSAwLjMzNjY0IDkuNTAyNTkgMC42NTE1NzMgOS4yNzdDMC44NTY2NTMgOS4xMzMxIDEuMDI0MDYgOC45NDE5MyAxLjEzOTYzIDguNzE5NjVDMS4yNTUyIDguNDk3MzcgMS4zMTU1NCA4LjI1MDUzIDEuMzE1NTQgOEMxLjMxNTU0IDcuNzQ5NDcgMS4yNTUyIDcuNTAyNjMgMS4xMzk2MyA3LjI4MDM1QzEuMDI0MDYgNy4wNTgwNyAwLjg1NjY1MyA2Ljg2NjkgMC42NTE1NzMgNi43MjNDMC4zMzcwODIgNi40OTczIDAuMTE3NzQgNi4xNjI3MyAwLjAzNjE3MzcgNS43ODQzMkMtMC4wNDUzOTIzIDUuNDA1OTEgMC4wMTY2NDUxIDUuMDEwNjkgMC4yMTAyMjkgNC42NzU0OEMwLjQwMzgxMyA0LjM0MDI2IDAuNzE1MTE0IDQuMDg4OTkgMS4wODM2MyAzLjk3MDQ5QzEuNDUyMTUgMy44NTIgMS44NTE1NiAzLjg3NDc2IDIuMjA0MjQgNC4wMzQzM0MyLjQzMTQxIDQuMTQwMTYgMi42ODA3NCA0LjE4OTY5IDIuOTMxMTEgNC4xNzg3NUMzLjE4MTQ4IDQuMTY3OCAzLjQyNTUzIDQuMDk2NyAzLjY0MjYgMy45NzE0NUMzLjg1OTY3IDMuODQ2MjEgNC4wNDMzNyAzLjY3MDUxIDQuMTc4MTUgMy40NTkyM0M0LjMxMjkzIDMuMjQ3OTUgNC4zOTQ4MyAzLjAwNzMgNC40MTY5MSAyLjc1NzY3TTcuOTcwOTEgOC4wMDAzM0M3Ljk3MDkxIDkuMTA0OSA3LjA3NTQ4IDEwLjAwMDMgNS45NzA5MSAxMC4wMDAzQzQuODY2MzQgMTAuMDAwMyAzLjk3MDkxIDkuMTA0OSAzLjk3MDkxIDguMDAwMzNDMy45NzA5MSA2Ljg5NTc2IDQuODY2MzQgNi4wMDAzMyA1Ljk3MDkxIDYuMDAwMzNDNy4wNzU0OCA2LjAwMDMzIDcuOTcwOTEgNi44OTU3NiA3Ljk3MDkxIDguMDAwMzNaIiBzdHJva2Utd2lkdGg9IjEuMzMzMzMiIHN0cm9rZS1saW5lY2FwPSJyb3VuZCIgc3Ryb2tlLWxpbmVqb2luPSJyb3VuZCIgc3Ryb2tlPSIjNUU1RTVGIi8+CjwvZz4KPC9zdmc+Cg=='
const close = 'data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iMTAiIGhlaWdodD0iMTgiIHZpZXdCb3g9Ii0xIC0xIDEwIDE4IiBmaWxsPSJub25lIiB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciPgo8ZyBpZD0ibHVjaWRlL3giPgo8cGF0aCBpZD0iVmVjdG9yIiBkPSJNOCA0TDQgOE00IDhMMCAxMk00IDhMMCA0TTQgOEw4IDEyIiBzdHJva2Utd2lkdGg9IjEuMzMzMzMiIHN0cm9rZS1saW5lY2FwPSJyb3VuZCIgc3Ryb2tlLWxpbmVqb2luPSJyb3VuZCIgc3Ryb2tlPSIjNUU1RTVGIi8+CjwvZz4KPC9zdmc+Cg=='
import './pronto-chrome.css'

export function ProntoTitle({title,className='',target,closeTarget,options='all'}:{
  title:ReactNode;className?:string;target?:string;closeTarget?:string;options?:'all'|'close'|'none'
}) {
  return <div className={'pronto-chrome__title '+className} data-target={target}>
    <span className="pronto-chrome__label">{title}</span>
    {options !== 'none' &&
    <div className="pronto-chrome__actions" aria-hidden="true">
      {options === 'all' && <><span><img src={heart} alt=""/></span><span><img src={settings} alt=""/></span></>}
      <span data-target={closeTarget}><img src={close} alt=""/></span>
    </div>}
  </div>
}

type Props={title:ReactNode; tabs?:string[]; activeTab?:string; targets?:Record<string,string>}
export function ProntoTabStrip({children,className='',target,visible}:{children:ReactNode;className?:string;target?:string;visible?:boolean}) {
  return <div className={'pronto-chrome__tabs '+className} data-target={target} data-show={visible||undefined}>{children}</div>
}
export function ProntoTabs({tabs,activeTab,targets={},className=''}:{tabs:string[];activeTab?:string;targets?:Record<string,string>;className?:string}) {
  return <ProntoTabStrip className={className}>{tabs.map((tab,i)=><span key={tab} data-target={targets[tab]} className={(activeTab===undefined?i===0:tab===activeTab)?'pronto-chrome__tab is-current':'pronto-chrome__tab'}>{tab}</span>)}</ProntoTabStrip>
}
export function ProntoChrome({title,tabs=[],activeTab,targets={}}:Props) {
  return <div className="pronto-chrome" data-figma-master={tabs.length?'3746:40659':'3746:40661'}>
    <ProntoTitle title={title}/>
    {tabs.length>0&&<ProntoTabs tabs={tabs} activeTab={activeTab} targets={targets}/>}
  </div>
}

export function ProntoField({label,value,indicator,target,cursor,state=value===undefined||value===''?'empty':'filled',error,errorTarget}:{
  label:string;value?:ReactNode;indicator?:ReactNode;target?:string;cursor?:string
  state?:'empty'|'filled'|'active'|'disabled';error?:string;errorTarget?:string
}) {
  return <div className="pronto-field" data-figma-master="4598:30753" data-field-state={state} data-invalid={!!error||undefined}>
    <span>{label}</span>
    <div className="pronto-field__value" data-target={target} data-cursor={cursor} aria-disabled={state==='disabled'||undefined}>
      <span>{value}</span>{indicator && <span className="pronto-field__indicator" aria-hidden="true">{indicator}</span>}
    </div>
    {error && <div className="pronto-field__error" data-target={errorTarget}>{error}</div>}
  </div>
}

export function ProntoDialogTitle({className,title,target,closeTarget}:{className:string;title:ReactNode;target?:string;closeTarget?:string}) {
  return <div className={className} data-target={target}>
    {title}<span className="pronto-dialog-close" aria-hidden="true" data-target={closeTarget}>×</span>
  </div>
}

export type GridRow = {
  key: string | number
  cells: ReactNode[]
  target?: string
  selected?: boolean
  focused?: boolean
  tone?: 'over-budget' | 'under-budget'
  className?: string
  attributes?: Record<`data-${string}`, string | number | boolean | undefined>
}
type GridProps = {
  className:string
  rowClass:string
  headClass:string
  columns:ReactNode[]
  rows:GridRow[]
  columnWidths?:string
  wrapRow?:(row:ReactNode,index:number)=>ReactNode
  target?:string
}
function ProntoGridLine({className,cells,style,row,index}:{className:string;cells:ReactNode[];style?:CSSProperties;row?:GridRow;index?:number}) {
  return <div className={className+' pronto-grid__row'} style={style} {...row?.attributes} data-target={row?.target} data-selected={row?.selected||undefined} data-focus={row?.focused||undefined} data-tone={row?.tone} data-stripe={index!==undefined&&index%2===1||undefined}>
    {cells.map((cell,i)=><span key={i}>{cell}</span>)}
  </div>
}
export function ProntoGrid({className,rowClass,headClass,columns,rows,columnWidths,wrapRow,target}:GridProps) {
  const style=columnWidths?{gridTemplateColumns:columnWidths}:undefined
  return <div className={className+' pronto-grid'} data-columns={columns.length} data-target={target} data-figma-master="3746:40772">
    <ProntoGridLine className={rowClass+' '+headClass+' pronto-grid__heading'} cells={columns} style={style}/>
    {rows.map((row,i)=>{
      const element=<ProntoGridLine key={row.key} className={row.className?rowClass+' '+row.className:rowClass} cells={row.cells} style={style} row={row} index={i}/>
      return wrapRow?wrapRow(element,i):element
    })}
  </div>
}

const viewActions = ['Duplicate view','Set default view','Rename view','Delete view','Reset rows & columns','Manage columns','Export data','Report']
export function ProntoViewManager({className,open,exportTarget,compact=false}:{className:string;open:boolean;exportTarget:string;compact?:boolean}) {
  return <div className={className} data-open={open||undefined} data-figma-master="3977:8665">
    <div className="pronto-view-heading">View manager <b aria-hidden="true">×</b></div>
    {viewActions.map((action,i)=>compact&&(i===2||i===3)?null:<span className="pronto-view-item" key={action} aria-disabled={i===2||i===3||undefined} data-target={i===6?exportTarget:undefined}>{action}</span>)}
  </div>
}
