// IDs refer to the placed objects in the imported Studio scene. These are
// static anchors at the top center of each object's world-space bounds.
const sourceByTarget = new Map([
  ['western-drill-bench', '5661:22501'],
  ['core-yard', '5661:24792'],
  ['stores-delivery', '5661:27053'],
  ['lab-sample-pickup', '5661:27311'],
  ['warehouse-supplies', '5661:25267'],
  ['core-archive', '5661:25684'],
  ['forklift-01', '5661:27224'],
  ['forklift-02', '5661:26064'],
])

export function annotationSource(target: string) {
  return sourceByTarget.get(target) ?? target
}
