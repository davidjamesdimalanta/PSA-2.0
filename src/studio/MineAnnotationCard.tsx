import type { ExplorationAnnotation } from './explorationTrack'

type Props = {
  record: ExplorationAnnotation
  anchor?: { index: number; compact: boolean }
  pin?: number
}

export function MineAnnotationCard({ record, anchor, pin }: Props) {
  const Title = anchor ? 'strong' : 'h4'
  return <div className="mine-site-annotation"
    data-annotation-target={anchor ? record.target : undefined}
    data-annotation-index={anchor?.index}
    style={anchor ? {visibility:'hidden',position:'absolute',display:anchor.compact?'none':undefined} : undefined}>
    <Title className="mine-site-annotation-title">
      {pin !== undefined && <span className="development-record-pin" aria-hidden="true">{pin}</span>}
      {record.title}
    </Title>
    {anchor && <span data-annotation-offscreen hidden style={{marginBottom:8,color:'#c7d1d6'}}>Outside view</span>}
    <dl className="mine-site-annotation-fields">
      {record.fields.map(([label,value])=><div key={label}><dt>{label}</dt><dd>{value}</dd></div>)}
    </dl>
  </div>
}
