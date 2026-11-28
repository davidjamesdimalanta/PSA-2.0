export interface MepFunctionRow {
  name: string;
  detail: string;
}

export interface MepFunctionGroup {
  id: string;
  title: string;
  summary: string;
  functions: MepFunctionRow[];
}

export const mepScopeAreas = [
  {
    title: 'Finance',
    body: 'Use a prebuilt mining chart of accounts in the General Ledger to process journals, reconcile accounts, manage budgets, and close each period.',
    href: '/products/general-ledger',
    linkLabel: 'Review General Ledger',
  },
  {
    title: 'Project and lease costs',
    body: 'Code spending to projects and report by lease, site, program, or activity. Review project budgets, recorded transactions, and purchase order commitments before invoices arrive.',
    href: '/products/project-costing',
    linkLabel: 'Review Project Costing',
  },
  {
    title: 'Purchasing',
    body: 'Create purchase orders with supplier details, apply user approval limits aligned to delegation of authority, and record goods receipts against accounts or projects.',
    href: '/products/supply-chain',
    linkLabel: 'Review Supply Chain',
  },
  {
    title: 'Accounts Payable',
    body: 'Maintain supplier master records, enter invoices and credit notes, match invoices to approved purchase orders, handle multi-currency payables, and prepare payment runs.',
  },
  {
    title: 'Fixed Assets',
    body: 'Maintain an asset register with acquisition values, depreciation regimes, improvements, transfers, and disposals automatically posted to the General Ledger.',
  },
  {
    title: 'Standard reports',
    body: 'Review Trial Balance, aged payables, depreciation, project costs, and Goods Received Not Invoiced (GRNI) using included Pronto Xi, IBM Cognos, and Data Intelligence reports.',
    href: '/products/cognos-analytics',
    linkLabel: 'Review Cognos Analytics',
  },
] as const;

export const mepOrderToReportSteps = [
  {
    title: 'Create the purchase order',
    detail: 'Raise an order with the supplier, items, cost category, and lease or program project code, routed through agreed approval limits.',
  },
  {
    title: 'Record receipt of goods or services',
    detail: 'Confirm what arrived on site so purchasing records stay current and open commitments reflect remaining obligations.',
  },
  {
    title: 'Enter and match the supplier invoice',
    detail: 'Match the supplier invoice in Accounts Payable against the approved purchase order, or code direct expenses to the account or project.',
  },
  {
    title: 'Review project costs and supplier balances',
    detail: 'Inspect recorded costs alongside open purchase order commitments in project reports and reconcile unpaid supplier liabilities in Accounts Payable.',
  },
] as const;

/** All 46 source-verified MEP functions grouped across the 5 functional areas */
export const mepDetailedFunctions: MepFunctionGroup[] = [
  {
    id: 'mep-finance',
    title: 'Finance (General Ledger)',
    summary: 'Core accounting, mining chart of accounts, consolidation, and close controls.',
    functions: [
      { name: 'GL Account Enquiry', detail: 'View balances, transactions, and monthly movements with drill-down into Accounts Payable, Purchase Orders, and Projects.' },
      { name: 'Batch Audit Trail', detail: 'Review transaction batches and their complete audit records.' },
      { name: 'Mining Chart of Accounts', detail: 'Start from a prebuilt mining account structure with segments for activity-based costing and reporting.' },
      { name: 'Account Structure Management', detail: 'Create, convert, and merge General Ledger accounts as structures evolve.' },
      { name: 'Subledger Integration', detail: 'Map Accounts Payable, projects, and fixed assets to the General Ledger for automatic posting.' },
      { name: 'Bank and Tax Setup', detail: 'Configure local and foreign bank accounts and tax codes for automatic tax postings.' },
      { name: 'Journal Processing', detail: 'Post standard, prior-period, reversing, foreign currency, and distribution journals.' },
      { name: 'Cash and Bank Transactions', detail: 'Process manual cash journals, bank transfers, foreign bank revaluations, and reconciliations.' },
      { name: 'Period-End and Year-End Processing', detail: 'Control ledger locking, period roll forward, and retained earnings updates during close.' },
      { name: 'Budget Management', detail: 'Maintain multiple budgets for annual plans, quarterly forecasts, and historical comparisons.' },
      { name: 'Consolidation and Integrity Controls', detail: 'Support multi-company consolidation and verify that the General Ledger reconciles to its subledgers.' },
      { name: 'Standard GL Reporting', detail: 'Review Trial Balance, transaction reports, reconciliations, tax reports, and chart listings in Cognos and Data Intelligence.' },
    ],
  },
  {
    id: 'mep-fixed-assets',
    title: 'Fixed Assets',
    summary: 'Financial asset register, depreciation schedules, improvements, and GL posting.',
    functions: [
      { name: 'Asset Enquiry', detail: 'Review acquisition value, acquisition date, accumulated depreciation, and written down value.' },
      { name: 'Fixed Asset Register', detail: 'Add owned assets individually or in bulk, including through asset acquisition projects.' },
      { name: 'Depreciation Regimes', detail: 'Configure multiple book and tax depreciation regimes for statutory and management reporting.' },
      { name: 'Depreciation Methods', detail: 'Apply straight line, diminishing value, or usage-based depreciation rates.' },
      { name: 'GL Integration', detail: 'Map take-on, depreciation, revaluation, disposal, and transfer entries to post automatically to the General Ledger.' },
      { name: 'Depreciation Processing', detail: 'Run monthly depreciation in review or post mode with automatic register and ledger updates.' },
      { name: 'Depreciation Adjustments', detail: 'Post adjustments by asset and period while keeping the register and General Ledger aligned.' },
      { name: 'Asset Improvements', detail: 'Capitalize improvement costs onto existing assets and update financial records automatically.' },
      { name: 'Revaluations and Impairments', detail: 'Adjust asset values upward or downward, including impairments, with automatic GL posting.' },
      { name: 'Disposals and Transfers', detail: 'Record asset disposals and transfers across asset history and balance sheet movements.' },
      { name: 'Fixed Asset Reporting', detail: 'Review the asset register, transaction history, depreciation schedules, and General Ledger reconciliations.' },
    ],
  },
  {
    id: 'mep-ap',
    title: 'Accounts Payable',
    summary: 'Supplier master control, invoice matching, multi-currency payables, and payment runs.',
    functions: [
      { name: 'Supplier Enquiry', detail: 'View supplier details, transaction histories, and opening and closing balances.' },
      { name: 'Supplier Setup', detail: 'Maintain supplier addresses, contacts, payment terms, bank details, tax settings, and currency.' },
      { name: 'Trade Creditor Control Mapping', detail: 'Map supplier transactions to trade creditor control accounts recording liabilities in the General Ledger.' },
      { name: 'Invoice Entry', detail: 'Enter supplier invoices in prebuilt screens, matching approved purchase orders or coding to accounts and projects.' },
      { name: 'Credit Notes', detail: 'Record supplier credit notes and apply them directly against open invoices.' },
      { name: 'Supplier Payments', detail: 'Generate payment runs filtered by supplier group, days outstanding, and payment rules.' },
      { name: 'Multi-Currency Payables', detail: 'Manage foreign currency suppliers and revalue outstanding balances in local currency.' },
      { name: 'Supplier Journals', detail: 'Post journals between suppliers or between a supplier and the General Ledger for reconciliations and adjustments.' },
      { name: 'Payment Visibility and Control', detail: 'Review outstanding supplier liabilities and upcoming payment commitments before releasing cash.' },
      { name: 'Accounts Payable Reporting', detail: 'Review Supplier Aged Trial Balance, supplier transactions, payment commitments, and GL reconciliations.' },
    ],
  },
  {
    id: 'mep-projects',
    title: 'Projects',
    summary: 'Property, lease, and drill-program cost tracking with project-level budgets and commitments.',
    functions: [
      { name: 'Project Enquiry', detail: 'Review project status, parent structure, type, dates, and cost transactions including purchase orders and direct charges.' },
      { name: 'Project Reporting Fields', detail: 'Configure project description fields to filter and report spend by lease, site, program, or activity.' },
      { name: 'GL Integration', detail: 'Map project transactions directly to General Ledger accounts so project totals stay reconciled.' },
      { name: 'Project Budgets', detail: 'Maintain project budgets separately from GL budgets to support Authorization for Expenditure (AFE) and capital tracking.' },
      { name: 'Project Purchasing', detail: 'Raise, approve, receive, and cancel purchase orders against projects with approval limits and commitment tracking.' },
      { name: 'Project Reporting', detail: 'Review project listings, transaction histories, and project cost reports showing purchase order commitments.' },
    ],
  },
  {
    id: 'mep-purchasing',
    title: 'Purchasing',
    summary: 'Core purchase order creation, delegation limits, goods receipting, and order visibility.',
    functions: [
      { name: 'Purchase Order Enquiry', detail: 'Review order status, supplier, dates, quantities, prices, tax, and line-level details.' },
      { name: 'Approval Controls', detail: 'Configure user approval limits and workflows aligned to your delegation of authority policy.' },
      { name: 'Supplier Integration', detail: 'Share supplier master records seamlessly between Accounts Payable and Purchasing.' },
      { name: 'Purchase Order Entry', detail: 'Create purchase orders with supplier terms, due dates, quantities, unit prices, tax, and account or project codes.' },
      { name: 'Order Approval and Receipt', detail: 'Approve purchase orders and record goods receipts to track open commitments and invoice matching readiness.' },
      { name: 'Order Cancellation', detail: 'Cancel unapproved or superseded orders while retaining full order status history.' },
      { name: 'Purchasing Reports', detail: 'Review Purchase Order Listing, Outstanding Purchase Orders, and line reports by account or project code.' },
    ],
  },
];
