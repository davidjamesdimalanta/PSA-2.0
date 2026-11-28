// Entries follow the source gallery order. A missing id is a source placement
// with no matching local draft. Existing walkthrough captures keep their URLs.
export type PageShot = {
  title: string
  id?: string
  node?: string
  evidence?: string
  master?: string
  drawing?: string
}

export const pageShots: Record<string, PageShot[]> = {
  'raps-flow': [
    {id:'raps-line',drawing:'9260-41',title:'Hero'},
    {id:'raps-purchase-request',drawing:'9260-2',title:'Purchase request',node:'6165-181541'},
    {id:'raps-submit',drawing:'9258-98',title:'Next action',node:'6165-181541'},
    {id:'raps-approver',drawing:'9256-2',title:'Approval authority',node:'6165-181541',evidence:'Reference needed: delegated limit and the authority decision'},
    {id:'raps-approved',master:'3331-28026',title:'Approved request',node:'6165-181911',evidence:'Illustrative approval result. Reference needed: actual approved state and approval history'},
    {id:'raps-result',master:'3331-28071',title:'Purchase order',node:'6165-181911',evidence:'Reference needed: the configured approval-to-purchase-order outcome'},
  ],
  'air-capture': [
    {id:'air-details',master:'3085-17311',title:'Review captured details'},
    {id:'air-validation',master:'3085-17311',title:'Correct validation issues',evidence:'Reference needed: a demonstrated correction and its validation result'},
  ],
  'air-review': [
    {id:'air-posting',master:'3085-17313',title:'Track on-hold liabilities',evidence:'Reference needed: ledger recognition or posting confirmation for the on-hold liability'},
    {id:'air-route',drawing:'9262-2',title:'Assign departmental action'},
    {id:'air-alerts',master:'3085-17316',title:'Configure email alerts'},
    {id:'air-resolve',drawing:'9264-2',title:'Resolve site exceptions',node:'6165-174688'},
    {id:'air-read-action',drawing:'9264-58',title:'Read the required action',node:'6165-174688'},
    {id:'air-process',drawing:'9264-110',title:'Return for finance review',node:'6165-174688'},
  ],
  development: [
    {id:'construction-budget',master:'5565-34737',title:'Structure and budget'},
    {id:'construction-commitments',master:'5565-34945',title:'Purchase commitments'},
    {id:'construction-costs',master:'5565-35158',title:'Recorded costs'},
    {id:'construction-forecast',master:'5565-35363',title:'Forecast review',node:'6589-466192'},
    {id:'construction-handover',master:'5565-35558',title:'Asset handover',node:'6589-466192'},
  ],
  'doc-evidence': [
    {id:'docreg-order',master:'3085-17319',title:'Purchase order'},
    {id:'docreg-purchasing',master:'3085-17320',title:'Order documents'},
    {id:'docreg-invoice',drawing:'9249-89',title:'Original invoice',node:'6165-176915',evidence:'Reference needed: exact invoice-to-PDF retrieval path'},
  ],
  'doc-packets': [
    {id:'docreg-payment-concept',master:'4807-31608',title:'Payment pack',evidence:'Illustrative pack from the Figma master. Reference needed: completed pack in the product'},
    {id:'docreg-maintenance',master:'3554-6480',title:'Work packet',node:'6165-177245',evidence:'Illustrative packet from the Figma master. Reference needed: completed print output in the product'},
  ],
  'doc-mobile': [
    {id:'docreg-mobile-flow',master:'3558-6570',title:'Mobile upload',evidence:'Reference needed: native camera or attachment picker and the resulting upload confirmation'},
  ],
  'upload-flow': [
    {id:'upload-template',master:'3085-17324',title:'Upload template',node:'6165-178935'},
    {id:'upload-mapping',master:'3085-17325',title:'Stock mapping',node:'6165-178935'},
    {id:'upload-file',drawing:'9267-171',title:'CSV selection',node:'6165-179473'},
    {id:'upload-preview',master:'3085-17327',title:'File preview',node:'6165-179473'},
    {id:'upload-result',master:'3085-17328',title:'Upload result',node:'6165-179626'},
    {id:'upload-stock',drawing:'9254-2',title:'Inventory verification',node:'6165-179626'},
  ],
  'upload-task': [
    {id:'upload-task',master:'3085-17330',title:'Update Last Buy Price',evidence:'Reference needed: successful update and confirmation. The configured dialog is shown'},
  ],
  gl: [
    {id:'gl',master:'3085-17308',title:'Cost and budget comparison'},
    {id:'gl-account',master:'3085-17309',title:'Account enquiry',evidence:'Reference needed: the link between the variance and account enquiry'},
  ],
  pronto: [{id:'work-request',node:'4221-71034',title:'Review work requests in Pronto Xi'}],
  rotables: [
    {id:'rotable-inventory',master:'4598-30754',title:'Identify and Control Your Rotable Components'},
    {id:'rotable-changes',master:'4598-31126',title:'Work Order',node:'6165-199893'},
    {id:'rotable-history',master:'4598-30907',title:'Serial History',node:'6165-199893'},
  ],
  tekton: [
    {id:'tekton-afe',master:'5334-31893',title:'AFE — Approval for Expenditure',node:'6940-55595'},
    {id:'tekton-stock',master:'5334-31953',title:'ANSI — Approval for New Stock Items',node:'6940-55843'},
    {id:'tekton-contract',master:'5334-32017',title:'Contract Management',node:'6940-55973'},
    {id:'tekton-supplier',master:'5334-32081',title:'Supplier Onboarding',node:'6940-56103'},
  ],
  'cognos-mine': [
    {id:'mineops',master:'4064-11185',title:'Consolidated Reporting'},
    {id:'departmental',master:'4070-12947',title:'Departmental Performance'},
    {id:'variance',master:'4070-13315',title:'Variance Detail'},
  ],
  'cognos-maintenance': [
    {id:'maintenance',master:'4070-11875',title:'Maintenance Management'},
    {id:'procurement',master:'4064-11661',title:'Procurement'},
    {id:'warehousing',master:'4070-12270',title:'Warehousing and Inventory'},
  ],
  'cognos-ap': [{id:'ap',master:'4070-12631',title:'Accounts Payable and Suppliers'}],
  inventory: [
    {id:'inventory-valuation',master:'4066-11079',title:'Inventory Valuation',evidence:'Reference needed: the result after applying a different report prompt'},
    {id:'supplier-ageing',master:'4066-11669',title:'Supplier Ageing'},
  ],
  di: [
    {id:'di-grid',master:'3492-6967',title:'Tailored Data Grids',evidence:'Reference needed: a demonstrated column customization. This draft switches to a saved view'},
    {id:'di-filter',master:'3977-8721',title:'Targeted Filters'},
    {id:'di-project-export',drawing:'9257-2',title:'Excel Export',evidence:'Uses the recorded project-list export. Reference needed: the exact trial-balance export outcome'},
  ],
}
