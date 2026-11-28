import type { ReactNode } from 'react'
import { Window } from '../kit/window'

type FolderProps = {
  layout:'order' | 'payment' | 'mobile'
  path:string
  reference:string
  showBack?:boolean
  returnTarget?:string
  children:ReactNode
  footer?:ReactNode
}
const layouts = {
  order:{window:'cd-folder',head:'cd-folder-head',path:'cd-folder-path',tools:'cd-folder-tools',search:'cd-search',back:'cd-folder-back',button:'cd-folder-button',files:'cd-files'},
  payment:{window:'cd-payment-window',head:'cd-payment-head',path:'cd-payment-path',tools:'cd-payment-tools',search:'cd-payment-search',back:'cd-payment-back',button:'cd-payment-button',files:'cd-payment-files'},
  mobile:{window:undefined,head:'mu-folder-head',path:'mu-path',tools:'mu-tools',search:undefined,back:undefined,button:undefined,files:'mu-files'},
}
export function DocumentRegisterFolder({layout,path,reference,showBack=false,returnTarget,children,footer}:FolderProps) {
  const names=layouts[layout]
  const tabs=['Document Register',...(returnTarget?[<span key="pronto" data-target={returnTarget}>Pronto Xi</span>]:[])]
  const content=<>
    <div className={names.head}><strong>Document Register</strong></div>
    <div className={names.path}>{path}</div>
    <div className={names.tools}>
      <span className={names.search}>Search files…</span>
      {showBack&&<span className={names.back}>‹ Back</span>}
      <span className={names.button}>Upload New File</span>
      <span className={names.button}>New Folder</span>
    </div>
    <div className={names.files}>{children}</div>
    {footer}
  </>
  return <Window className={names.window} tabs={tabs} url="Document Register">
    <div className={layout==='mobile'?'mu-folder-body':'dr-folder-body'} data-figma-reference={reference}>{content}</div>
  </Window>
}
