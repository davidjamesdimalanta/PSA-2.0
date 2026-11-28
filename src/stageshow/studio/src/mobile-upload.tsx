import imageFile from './assets/docreg-image-file.svg?url'
import { Phone } from '../kit/phone'
import { Stage } from '../kit/stage'
import { DocumentRegisterFolder } from './document-register-folder'
import { Fly } from '../kit/motion/Fly'
import { EMPTY, type Rect } from '../kit/measure'
import type { Act } from '../kit/act'
import './mobile-upload.css'

type State = { record:string; recordOpen:boolean; captured:boolean; folderOpen: boolean; uploaded: boolean; flying: boolean; landing: boolean; from: Rect; to: Rect }

async function captureAndUpload(a: Act<State>) {
  await a.wait(650)
  a.mark('work-order')
  await a.enter('work-order')
  await a.click()
  await a.type('record','123',{interval:120})
  await a.wait(300)
  await a.move('open-work-order')
  await a.click()
  await a.set({recordOpen:true})
  await a.wait(600)
  a.mark('capture-photo')
  await a.move('capture-photo')
  await a.click()
  await a.set({captured:true})
  await play(a)
}

async function play(a: Act<State>) {
  await a.wait(900)
  a.mark('upload-photo')
  await a.enter({at:'upload-photo',x:.5,y:.5})
  await a.click()
  await a.wait(350)
  const from=a.rect('photo-origin'), to=a.rect('photo-destination')
  await a.set({folderOpen:true,flying:true,from,to})
  await a.wait(650)
  await a.set({uploaded:true,landing:true})
  await a.wait(180)
  await a.set({flying:false})
  await a.wait(2600)
}

function PhotoCard({name, added=false}:{name:string;added?:boolean}) {
  return <div className="mu-file" data-added={added||undefined}>{added?<span className="mu-file-photo" data-target="photo-destination"><img src={imageFile} alt=""/></span>:<span className="mu-file-icon">JPG</span>}<span>{name}</span></div>
}

export function MobileUploadDraft({withCapture=false}:{withCapture?:boolean}) {
  return <Stage<State> width={720} height={620} compact={{below:600,width:358,height:620}} initial={{record:withCapture?'':'123',recordOpen:!withCapture,captured:!withCapture,folderOpen:false,uploaded:false,flying:false,landing:false,from:EMPTY,to:EMPTY}} poster={{record:'123',recordOpen:true,captured:true,folderOpen:true,uploaded:true,flying:false,landing:false,from:EMPTY,to:EMPTY}} script={withCapture?captureAndUpload:play} play="once" cursor={{at:withCapture?{wide:{x:260,y:355},compact:{x:290,y:355}}:'upload-photo',style:'touch',ripple:true}} className="mu-stage" fidelity="realistic">{s=><div className="mu-scene" data-folder-open={s.folderOpen||undefined} data-landing={s.landing||undefined}>
    <div className="mu-phone" data-figma-master="3558:6516"><Phone width={280} frame="bezel"><div className="mu-phone-screen">{!s.captured?<div className="mu-record">
      <strong>Document Register</strong>
      <label>Work order</label>
      <div className="mu-record-field" data-target="work-order" data-cursor="ibeam">{s.record}</div>
      <button data-target="open-work-order">Open</button>
      {s.recordOpen&&<div className="mu-record-folder"><strong>WO / 123</strong><button data-target="capture-photo">Take picture</button></div>}
    </div>:<><div className="mu-image"><img src={imageFile} alt=""/></div><div className="mu-photo"><strong>WO-123-photo.jpg</strong><span>JPG</span><div className="mu-photo-image" data-target="photo-origin" data-flying={s.flying||undefined}><img src={imageFile} alt=""/></div></div><button data-target="upload-photo" data-cursor="hand">Upload</button></>}</div></Phone></div>
    <div className="mu-folder"><DocumentRegisterFolder layout="mobile" path="/WO/123" reference="4226:24587" showBack><PhotoCard name="Inspection.jpg"/><div className="mu-arrival" data-show={s.uploaded||undefined}><PhotoCard name="WO-123-photo.jpg" added/></div></DocumentRegisterFolder></div>
    <Fly from={s.from} to={s.to} go={s.flying} duration={650} className="mu-fly"><div className="mu-flying-photo"><img src={imageFile} alt=""/></div></Fly>
  </div>}</Stage>
}
