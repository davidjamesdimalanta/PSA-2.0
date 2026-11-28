export interface StageSummary {
  slug: 'exploration' | 'development' | 'production';
  label: string;
  headline: string;
  shortDescription: string;
  recommendedSolution: string;
  recommendedHref: string;
  stageHref: string;
  keyQuestions: string[];
}

export const miningStages: StageSummary[] = [
  {
    slug: 'exploration',
    label: 'Exploration',
    headline: 'Track drill programs, leases, and commitments before capital expands',
    shortDescription:
      'Replace fragmented spreadsheets with one system connecting budgets, purchase orders, supplier invoices, and property-level cost reporting.',
    recommendedSolution: 'Mining Exploration Platform (MEP)',
    recommendedHref: '/products/mep',
    stageHref: '/stages/exploration',
    keyQuestions: [
      'How much have we spent on each property, lease, or drill program?',
      'What have we ordered that has not yet been invoiced?',
      'Can finance reconcile supplier liabilities directly to project costs?',
    ],
  },
  {
    slug: 'development',
    label: 'Development and construction',
    headline: 'Control mine-build capital across WBS budgets, commitments, and EAC forecasts',
    shortDescription:
      'Keep owner-side construction costs traceable across work packages while preparing equipment hierarchies, spare-parts catalogs, and asset records for handover.',
    recommendedSolution: 'Pronto for Mining with Project Costing',
    recommendedHref: '/mining-erp',
    stageHref: '/stages/development',
    keyQuestions: [
      'What has each work package spent versus committed against approved capital budgets?',
      'What is the current Cost to Complete and Estimate at Completion for the build?',
      'Are equipment registers, stores catalogs, and asset records ready before commissioning?',
    ],
  },
  {
    slug: 'production',
    label: 'Production',
    headline: 'Run fleet maintenance, remote stores, purchasing, and corporate close on one ledger',
    shortDescription:
      'Connect mobile fleet and plant work orders, serialized rotables, multi-site inventory, and statistical physicals directly into corporate financial reporting.',
    recommendedSolution: 'Pronto for Mining',
    recommendedHref: '/mining-erp',
    stageHref: '/stages/production',
    keyQuestions: [
      'What is our real processing and maintenance cost per tonne across cost centers?',
      'Where is every serialized rotable component across trucks, workshops, and repairers?',
      'Do mine-site receipts, stock issues, and work orders post cleanly into corporate close?',
    ],
  },
];

export const explorationControls = [
  {
    title: 'Track costs by property and program',
    detail: 'Allocate drilling, assay services, surveys, and field logistics directly to the property, lease, or campaign they support so finance and geologists work from the same cost records.',
    module: 'Provided through MEP Project Costing.',
    href: '/products/project-costing',
  },
  {
    title: 'Review budgets and purchase commitments',
    detail: 'Set program budgets and code purchase orders by project and cost category. Open commitments expose obligations still outstanding on orders before supplier invoices arrive.',
    module: 'Provided through MEP Project Costing and Purchasing.',
    href: '/products/project-costing',
  },
  {
    title: 'Manage supplier invoices and payments',
    detail: 'Maintain supplier details, invoices, credit notes, and aged balances in Accounts Payable. Match invoices to approved purchase orders or code direct charges to projects.',
    module: 'Provided through MEP Accounts Payable and Purchasing.',
    href: '/products/supply-chain',
  },
  {
    title: 'Maintain financial records and period controls',
    detail: 'Process journals, reconcile bank accounts, manage foreign currency entries, enforce period locking, and retain batch audit trails in the General Ledger.',
    module: 'Provided through MEP General Ledger and Accounts Payable.',
    href: '/products/general-ledger',
  },
  {
    title: 'Account for equipment and owned assets',
    detail: 'Keep a financial register of owned equipment with acquisition values, depreciation schedules, improvements, transfers, and disposals linked to the General Ledger.',
    module: 'Provided through MEP Fixed Assets.',
  },
  {
    title: 'Review financial and project reports',
    detail: 'Inspect recorded costs and open purchase commitments by property or activity alongside Trial Balance, aged payables, and GRNI reports.',
    module: 'Provided through MEP standard reporting.',
    href: '/products/cognos-analytics',
  },
] as const;

export const explorationDrillExample = [
  {
    title: 'Program budget and structure',
    detail: 'Create a project record for the drilling campaign (for example, campaign EX-26) with agreed cost categories for drilling, assays, and camp logistics.',
  },
  {
    title: 'Approved purchase order commitment',
    detail: 'Raise and approve a purchase order coded to the campaign project. The open commitment immediately becomes visible against the program budget.',
  },
  {
    title: 'Goods or service receipt',
    detail: 'Record drill-meter confirmation or camp supplies receipt in Purchasing so site and finance share the same delivery record.',
  },
  {
    title: 'Supplier invoice and reconciled report',
    detail: 'Match the supplier invoice in Accounts Payable. Actual campaign spend updates, supplier liability posts to the General Ledger, and payment prepares under finance controls.',
  },
] as const;

export const developmentCostMeasures = [
  {
    measure: 'Approved budget',
    meaning: 'The authorized capital spending plan assigned to a discipline, area, or work package.',
  },
  {
    measure: 'Actual costs',
    meaning: 'Expenditure recorded against the project as of the agreed reporting cut-off date from receipts, direct invoices, stock issues, labor, and journals.',
  },
  {
    measure: 'Outstanding commitments',
    meaning: 'Amounts still unreceipted on approved purchase orders. Commitments reduce automatically as goods or services are receipted to avoid double counting.',
  },
  {
    measure: 'Cost to Complete (CTC)',
    meaning: 'The estimated cost of all remaining work required to finish a package, including work not yet placed on purchase orders.',
  },
  {
    measure: 'Estimate at Completion (EAC)',
    meaning: 'Expected final capital expenditure combining recorded costs and forecast remaining work, compared directly against approved budget.',
  },
] as const;

export const developmentWorkPackageSteps = [
  {
    title: 'Structure the WBS and capital budget',
    detail: 'Establish the work breakdown structure for a capital area (such as a crushing circuit) across disciplines, work packages, and cost categories with approved budgets and AFE governance.',
  },
  {
    title: 'Issue project-coded purchase orders',
    detail: 'Code equipment, contractor, and material orders to the relevant work package or split across multiple packages using agreed percentages or amounts.',
  },
  {
    title: 'Capture actuals and reduce commitments',
    detail: 'Record goods receipts, supplier invoices, inventory issues, and approved accruals against a common reporting cut-off date without double counting obligations.',
  },
  {
    title: 'Update Cost to Complete and EAC forecasts',
    detail: 'Combine actual spend, open commitments, and current engineering input for unplaced remaining work so project leadership investigates forecast overruns early.',
  },
  {
    title: 'Prepare financial assets and maintenance records',
    detail: 'Accumulate capital construction costs on Type A projects toward Fixed Asset creation while building EAM equipment hierarchies and spare-parts catalogs ahead of commissioning.',
  },
] as const;

export const productionPillars = [
  {
    title: 'Plant and mobile fleet maintenance',
    detail: 'Run parent-child equipment hierarchies, calendar and meter-based preventive maintenance, fault history, planned vs. unplanned downtime, and work-order costing directly inside Pronto Xi EAM.',
    href: '/products/enterprise-asset-management',
    linkLabel: 'Explore Enterprise Asset Management',
  },
  {
    title: 'Serialized rotables and repair loops',
    detail: 'Track high-value engines, pumps, and gearboxes by serial number through swap-out, return pick slips, internal workshop or external vendor refurbishment, and return to serviceable stock.',
    href: '/products/rotables',
    linkLabel: 'Explore Rotables management',
  },
  {
    title: 'Remote stores, replenishment, and procurement',
    detail: 'Connect equipment spare-parts lists, multi-warehouse inventory transfers, requisition approvals in RAPS, and automated invoice exception handling in PSA Air across remote sites.',
    href: '/products/supply-chain',
    linkLabel: 'Explore Supply Chain',
  },
  {
    title: 'Cost per tonne and multi-entity corporate close',
    detail: 'Combine statistical physicals (tonnes mined, tonnes milled, operating hours) with departmental cost allocations, intercompany eliminations, and MineOps reporting in Cognos.',
    href: '/products/general-ledger',
    linkLabel: 'Explore General Ledger',
  },
] as const;

export const productionWorkedEvent = [
  {
    title: 'Preventive trigger or fault request',
    detail: 'A haul truck reaches its operating-hour PM interval or an operator logs a fault work request in Pronto Xi EAM.',
  },
  {
    title: 'Work order, spare parts, and rotable issue',
    detail: 'Maintenance plans the work order, issues stock items from the site warehouse via picking slip, and swaps a serialized rotable assembly.',
  },
  {
    title: 'External service purchasing and labor capture',
    detail: 'Any specialist vendor repair or non-stock part raises a work-order purchase order (governed by RAPS where configured), while technician hours post from verified timesheets.',
  },
  {
    title: 'Automatic cost allocation and unit-cost visibility',
    detail: 'Material, labor, and vendor charges roll straight from the work order into cost centers, General Ledger, and MineOps maintenance-spend and cost-per-tonne reports.',
  },
] as const;
