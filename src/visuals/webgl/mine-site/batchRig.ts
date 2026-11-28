import * as THREE from 'three'
import {Linework,type Ink,type InkMaterials} from './linework'
import {addPaintedLinework,appendFaceColors} from './paletteLinework'

/** Runtime adapter. The unbatched createModel result remains the authoring boundary. */
export function batchRigRuntime(root:THREE.Group,materials:InkMaterials,spacing:number) {
  if(root.userData.runtimeBatch)return
  root.updateMatrixWorld(true)
  const inverse=root.matrixWorld.clone().invert(),work=new Linework(spacing),vertex=new THREE.Vector3()
  const primitives:(THREE.Mesh|THREE.LineSegments|THREE.Points)[]=[]
  const owner=(object:THREE.Object3D,key:string)=>{let node:THREE.Object3D|null=object;while(node&&node!==root){if(typeof node.userData[key]==='string')return node.userData[key] as string;node=node.parent}return null}
  const moving=(object:THREE.Object3D)=>{let node:THREE.Object3D|null=object;while(node&&node!==root){if(node.userData.followHead||node.userData.partId==='feed.head')return true;node=node.parent}return false}
  root.traverse(object=>{
    if(object instanceof THREE.Group&&object.userData.partId){const bounds=new THREE.Box3().setFromObject(object);object.userData.authoringBounds={min:bounds.min.toArray(),max:bounds.max.toArray()}}
    if((object instanceof THREE.Mesh||object instanceof THREE.LineSegments||object instanceof THREE.Points)&&!moving(object))primitives.push(object)
  })
  for(const object of primitives){
    const ink=object.userData.ink as Ink,kind=object.userData.primitive as 'faces'|'lines'|'dots'
    if(!ink||!kind)throw new Error('Rig runtime batching requires declared ink and primitive bindings')
    const target=work.layers[ink][kind],positions=object.geometry.getAttribute('position'),matrix=inverse.clone().multiply(object.matrixWorld)
    const ranges=work.ranges[ink][kind]??=[]
    ranges.push({partId:owner(object,'partId'),featureId:owner(object,'featureId'),hostPartId:owner(object,'hostPartId'),sourcePath:object.name,start:target.length/3,count:positions.count})
    for(let i=0;i<positions.count;i++){vertex.fromBufferAttribute(positions,i).applyMatrix4(matrix);target.push(vertex.x,vertex.y,vertex.z)}
    if(kind==='faces'){
      appendFaceColors(work.layers[ink],object.geometry)
      const normals=object.geometry.getAttribute('normal'),normalMatrix=new THREE.Matrix3().getNormalMatrix(matrix)
      for(let i=0;i<normals.count;i++){vertex.fromBufferAttribute(normals,i).applyMatrix3(normalMatrix).normalize();work.layers[ink].faceNormals.push(vertex.x,vertex.y,vertex.z)}
    }
  }
  // Remove after traversal; retained logical owners are mapped to actual batched ranges.
  for(const object of primitives){object.removeFromParent();object.geometry.dispose()}
  addPaintedLinework(root,work,materials)
  root.userData.runtimeBatch={version:1,mode:'static ink buffers with physical-part/host-feature ranges',staticPrimitives:primitives.length,dynamicParts:['feed.head','feed.guide.far','feed.guide.near','feed.carriage','feed.chuck'],authoring:'createModel before this adapter',geometryCorrespondence:'requires exact range/vertex review; no anatomy acceptance'}
}
