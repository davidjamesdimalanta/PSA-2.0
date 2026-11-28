import type {MineSiteConfig} from '../config/validateMineSiteConfig'

export function sourceItemForLayout<T extends {id:string;x:number;y:number}>(item:T, layout:MineSiteConfig['siteLayout']):T {
  if(layout!=='hi-fi') return item
  const positions:Record<string,[number,number]>={'5661:24730':[4137,1284], '5661:25097':[5436,1290]}
  const position=positions[item.id]
  return position?{...item,x:position[0],y:position[1]}:item
}

