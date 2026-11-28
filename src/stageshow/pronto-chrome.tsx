/// <reference types="vite/client" />
import heart from './assets/pronto-heart.svg?url'
import settings from './assets/pronto-settings.svg?url'
import close from './assets/pronto-close.svg?url'

type Props={title:string; tabs:string[]}
export function ProntoChrome({title,tabs}:Props){return <div className="pronto-chrome"><div className="pronto-chrome__title"><span>{title}</span><div className="pronto-chrome__actions" aria-hidden="true"><img src={heart} alt=""/><img src={settings} alt=""/><img src={close} alt=""/></div></div><div className="pronto-chrome__tabs">{tabs.map((tab,i)=><span key={tab} className={i===0?'pronto-chrome__tab is-current':'pronto-chrome__tab'}>{tab}</span>)}</div></div>}
