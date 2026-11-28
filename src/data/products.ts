export type ProductSceneKey =
  | 'competencies'
  | 'api'
  | 'cloud'
  | 'cognos'
  | 'mobile'
  | 'ridges'
  | 'mine-development'
  | 'mine-production'
  | 'convergence';

export interface ProductCapability {
  title: string;
  detail: string;
}

export interface ProductStep {
  title: string;
  detail: string;
}

export interface ProductFaq {
  question: string;
  answer: string;
}

export interface ProductSpec {
  slug: string;
  name: string;
  category: 'Core ERP module' | 'Approvals and automation' | 'Data and reporting';
  titleTag: string;
  metaDescription: string;
  h1: string;
  heroSummary: string;
  ctaLabel: string;
  scene: ProductSceneKey;
  heroTheme: 'light' | 'dark';
  businessProblemHeading: string;
  businessProblemBody: string[];
  boundaryHeading: string;
  boundaryText: string;
  capabilitiesHeading: string;
  capabilities: ProductCapability[];
  workflowHeading: string;
  workflowIntro: string;
  workflowSteps: ProductStep[];
  prerequisitesHeading: string;
  prerequisites: string[];
  faqs: ProductFaq[];
  relatedSlugs: string[];
  hasRotablesExplorer?: boolean;
}

export const products: ProductSpec[] = [
  {
    slug: 'project-costing',
    name: 'Project Costing',
    category: 'Core ERP module',
    titleTag: 'Mining Project Costing Software | Pronto Xi | PSA',
    metaDescription:
      'Compare project spend to budget, forecast cost to complete and move capital costs to fixed assets with Pronto Xi project costing.',
    h1: 'Mining project costing software: control spend across every project',
    heroSummary:
      'Track exploration programs, mine construction, and sustaining capital from approved budgets and open commitments to actual costs and fixed assets.',
    ctaLabel: 'Book a project costing demo',
    scene: 'mine-development',
    heroTheme: 'dark',
    businessProblemHeading: 'Keep capital budgets, commitments, and forecasts aligned to one ledger',
    businessProblemBody: [
      'Mining projects span drill campaigns, feasibility studies, plant builds, and sustaining capital. When purchase orders sit in procurement, invoices sit in payables, and forecasts sit in offline spreadsheets, project controls teams cannot see real exposure until budgets are already breached.',
      'Pronto Xi Project Costing manages parent-child hierarchies, Cost Breakdown Structures (CBS), purchase commitments, recorded actuals, and Cost to Complete forecasts inside the ERP, linking capital expenditure directly to the General Ledger and Fixed Assets.',
    ],
    boundaryHeading: 'Scope and system boundary',
    boundaryText:
      'Pronto Xi Project Costing controls internal cost-tracking (Type G) and capital asset-creation (Type A) financial execution. It does not replace dedicated critical-path construction scheduling software such as Primavera; external schedules integrate through Microsoft Project Export, and capital assets finalize and activate inside the Fixed Assets module.',
    capabilitiesHeading: 'Capabilities for capital and exploration project control',
    capabilities: [
      {
        title: 'Project hierarchies and consolidation',
        detail:
          'Group related work into parent, child, grandparent, and standalone structures so child budgets and costs roll up into consolidated mine-build or program reporting.',
      },
      {
        title: 'Cost Breakdown Structures (CBS)',
        detail:
          'Break major capital packages into sequence levels, activities, and cost elements with Excel import and structured CBS cost allocation.',
      },
      {
        title: 'Purchase commitments without double counting',
        detail:
          'Record commitments on project-coded purchase orders (including multi-project percentage or dollar splits) and reduce commitments automatically as goods receipt into actuals.',
      },
      {
        title: 'Integrated actual expenditure capture',
        detail:
          'Capture project actuals from PO receipts, direct supplier invoices, inventory issues, picking slips, labor timesheets, and journals reconciled to the General Ledger.',
      },
      {
        title: 'Cost to Complete and EAC forecasting',
        detail:
          'Maintain remaining cost estimates by cost category against a common reporting cut-off date so leadership compares Estimate at Completion against approved budgets.',
      },
      {
        title: 'Capital asset creation (Type A and Type G)',
        detail:
          'Accumulate construction or acquisition expenditure on Type A projects to generate Fixed Asset records upon completion, or post internal costs directly to GL accounts on Type G projects.',
      },
    ],
    workflowHeading: 'Set up and validate project costing before go-live',
    workflowIntro:
      'PSA configures project structures around how your finance and project controls teams report capital and exploration spend.',
    workflowSteps: [
      {
        title: 'Define project classifications and hierarchies',
        detail:
          'Establish structures for exploration, mine construction, capital equipment, and sustaining capital alongside cost categories, accounting rules, and CBS detail.',
      },
      {
        title: 'Configure budgets, commitments, and GL mapping',
        detail:
          'Load approved budgets, map purchasing commitments, configure labor and inventory issue rules, and verify General Ledger account postings.',
      },
      {
        title: 'Validate forecasts, cut-offs, and asset handover',
        detail:
          'Test project inquiries, budget vs. actual plus commitment reports, Cost to Complete updates, Type A Fixed Asset generation, and branch security before live cutover.',
      },
    ],
    prerequisitesHeading: 'What your team needs before starting',
    prerequisites: [
      'Defined project classifications (exploration, mine construction, capital equipment, sustaining capital), branch security, and parent-child hierarchies.',
      'Agreed cost categories, capitalization rules, and General Ledger account mappings.',
      'Approved project budgets and Excel Cost Breakdown Structures where CBS tracking applies.',
    ],
    faqs: [
      {
        question: 'How does Project Costing avoid double-counting commitments and actual spend?',
        answer:
          'Purchase order commitments are recorded before expenditure posts. As goods or services are receipted, those amounts move into actual project costs while automatically reducing the remaining open commitment.',
      },
      {
        question: 'Can one purchase order line be split across multiple mining projects?',
        answer:
          'Yes. Multi-project purchase allocation splits a single purchase order line across multiple projects by specified percentages or exact dollar amounts.',
      },
      {
        question: 'How do capital construction projects convert into Fixed Assets?',
        answer:
          'Type A Asset Creation projects accumulate eligible purchasing, labor, and inventory costs and generate a Fixed Asset record with derived values upon completion, which finance then finalizes and activates in the Fixed Assets module.',
      },
      {
        question: 'Can we consolidate multiple projects while keeping separate child budgets?',
        answer:
          'Yes. Parent, child, and grandparent hierarchies roll expenditure up for consolidated reporting while preserving distinct budgets, cost categories, and transaction histories on each child project.',
      },
    ],
    relatedSlugs: ['general-ledger', 'supply-chain', 'raps'],
  },
  {
    slug: 'general-ledger',
    name: 'General Ledger',
    category: 'Core ERP module',
    titleTag: 'Pronto Xi General Ledger for Mining Companies | PSA',
    metaDescription:
      'Multi-company accounting, budget vs actual analysis and audit trails for mining organizations. Drill from reports to source transactions.',
    h1: 'Pronto Xi General Ledger for mining finance teams',
    heroSummary:
      'Unify multi-entity accounting, statistical physicals for cost per tonne, shared site allocations, and period-close controls with full subledger drill-through.',
    ctaLabel: 'Book a general ledger demo',
    scene: 'competencies',
    heroTheme: 'light',
    businessProblemHeading: 'Close periods faster without losing transaction-level auditability',
    businessProblemBody: [
      'Mining finance teams consolidate remote operating sites, exploration subsidiaries, multi-currency suppliers, and joint ventures while answering executive questions on unit costs and variances. Spreadsheet consolidations obscure which work order, purchase order, or site overhead drove a number.',
      'Pronto Xi General Ledger receives integrated postings from procurement, inventory, maintenance, projects, and fixed assets. Finance can inspect balances, open purchase commitments, statistical quantities such as tonnes processed, and source batches from a single ledger.',
    ],
    boundaryHeading: 'Scope and system boundary',
    boundaryText:
      'General Ledger is the central financial accounting module within Pronto Xi. Operational transactions originate in their respective integrated subledgers (Supply Chain, EAM, Project Costing, Fixed Assets), and extended cross-departmental approval governance such as formal GL journal approval workflows is delivered through Tekton OS.',
    capabilitiesHeading: 'Financial controls built for multi-site mining operations',
    capabilities: [
      {
        title: 'GL account inquiries and source drill-through',
        detail:
          'Inspect opening balances, monthly movements, closing balances, and open purchase commitments, drilling directly into originating batches, journals, invoices, and orders.',
      },
      {
        title: 'Configurable financial reporting hierarchies',
        detail:
          'Build multiple corporate, site, and departmental management views across company, cost center, and natural account without altering the underlying Master Chart.',
      },
      {
        title: 'Statistical accounting and cost per tonne',
        detail:
          'Record non-financial physicals such as tonnes mined, tonnes processed, or operating hours via statistical journals to calculate unit costs alongside financial accounts.',
      },
      {
        title: 'Shared-cost allocations and site distributions',
        detail:
          'Distribute shared labor, power, camp services, and corporate or site overhead across consuming cost centers using repeatable distribution or masking journals.',
      },
      {
        title: 'Multi-entity, multi-currency, and consolidation',
        detail:
          'Maintain separate legal-entity ledgers, revalue foreign-currency balances, manage intercompany due-to/due-from eliminations, and translate subsidiary results for group reporting.',
      },
      {
        title: 'Period-close locking, bank reconciliation, and tax',
        detail:
          'Control open and closed accounting periods across GL and subledgers, restrict prior-period adjustments, match bank statements to cash movements, and map recoverable or non-recoverable tax codes.',
      },
    ],
    workflowHeading: 'Configure your General Ledger for financial control',
    workflowIntro:
      'PSA designs the chart of accounts and subledger mappings before migrating opening balances so corporate and site reporting stay aligned.',
    workflowSteps: [
      {
        title: 'Define financial hierarchies and chart dimensions',
        detail:
          'Establish legal entities, reporting currencies, cost centers, natural accounts, reporting periods, and budget versions across sites and corporate entities.',
      },
      {
        title: 'Configure subledger mappings and allocations',
        detail:
          'Set up control accounts, automatic subledger postings, shared-cost distribution rules, and statistical physical accounts; migrate and reconcile opening balances.',
      },
      {
        title: 'Test period close and train finance teams',
        detail:
          'Validate representative journals, commitment inquiries, budget comparisons, intercompany eliminations, and period-end procedures before go-live.',
      },
    ],
    prerequisitesHeading: 'What your team needs before starting',
    prerequisites: [
      'Defined Master Chart of Accounts segments (company, cost center, department, natural account) and financial-statement classifications.',
      'Agreed legal entities, reporting currencies, tax jurisdictions, and financial period calendars.',
      'Defined budget versions, shared-cost allocation drivers, and user authority separating journal preparers from finance reviewers.',
    ],
    faqs: [
      {
        question: 'Can General Ledger report mining physicals alongside financial costs?',
        answer:
          'Yes. Statistical accounts and statistical journals store non-financial quantities such as tonnes processed or operating hours so configured reports calculate unit metrics including cost per tonne.',
      },
      {
        question: 'Can we view corporate, site, and departmental rollups without rebuilding our chart of accounts?',
        answer:
          'Yes. Financial reporting hierarchies let finance maintain multiple management views over the same underlying Master Chart.',
      },
      {
        question: 'How are adjustments to closed accounting periods controlled?',
        answer:
          'Period-end controls govern open and closed periods across both the General Ledger and subledgers, restrict prior-period postings to authorized users, and flag closed-period adjustments for review.',
      },
      {
        question: 'Does General Ledger expose open purchase commitments before supplier invoices arrive?',
        answer:
          'Yes. GL account inquiries display approved purchase order commitments alongside posted actuals and trace each commitment back to its originating purchase order line.',
      },
    ],
    relatedSlugs: ['project-costing', 'cognos-analytics', 'ap-automation'],
  },
  {
    slug: 'supply-chain',
    name: 'Supply Chain',
    category: 'Core ERP module',
    titleTag: 'Mining Supply Chain & Inventory Software | Pronto Xi | PSA',
    metaDescription:
      'Control purchasing, stock and replenishment across remote mine sites with Pronto Xi Supply Chain. Every transaction flows straight to the general ledger.',
    h1: 'Pronto Xi Supply Chain: purchasing, inventory and supplier costs for mining',
    heroSummary:
      'Connect purchase orders, remote warehouse stock, work-order issues, and supplier payables directly to your General Ledger across every mine site.',
    ctaLabel: 'Book a supply chain demo',
    scene: 'api',
    heroTheme: 'light',
    businessProblemHeading: 'Eliminate blind spots between what is ordered, stocked, issued, and invoiced',
    businessProblemBody: [
      'Remote mine operations carry millions of dollars in critical spare parts, reagents, and consumables while managing long supplier lead times. Disconnected purchasing and warehouse tools cause duplicate orders, unallocated stock issues, and invoice matching delays.',
      'Pronto Xi Supply Chain unifies native Purchasing, Inventory, and Accounts Payable so every purchase order commitment, warehouse transfer, maintenance picking slip, and supplier invoice connects straight to projects, work orders, and General Ledger accounts.',
    ],
    boundaryHeading: 'Scope and system boundary',
    boundaryText:
      'Native Pronto Xi Supply Chain covers Purchasing, Inventory, and Accounts Payable. Multi-level delegated requisition approvals before PO creation require PSA RAPS, OCR supplier invoice capture and exception workflows require PSA Air (AP Automation), and linked attachment storage requires Document Register as separately scoped PSA extensions.',
    capabilitiesHeading: 'Integrated procurement, warehousing, and payables controls',
    capabilities: [
      {
        title: 'Purchase orders and native approval limits',
        detail:
          'Raise orders with supplier pricing, tax, and account or project codes, enforce user order approval limits, and maintain live open commitment records.',
      },
      {
        title: 'Project and maintenance purchasing links',
        detail:
          'Tie project-coded POs to capital cost categories (reducing commitments on receipt) and link parts or external service orders straight to EAM work orders.',
      },
      {
        title: 'Multi-site warehouse and inventory control',
        detail:
          'Track on-hand quantities, receipts, stock adjustments, and inter-warehouse transfers across mine sites, staging yards, and regional stores.',
      },
      {
        title: 'Work-order and project stock issues',
        detail:
          'Plan maintenance parts from equipment bills of materials, issue stock via picking slips to work orders or projects, process returns, and post exact material costs.',
      },
      {
        title: 'Accounts Payable and supplier payment runs',
        detail:
          'Maintain supplier master records, enter PO-matched or direct invoices and credit notes, revalue multi-currency balances, and generate filtered payment runs.',
      },
      {
        title: 'Payables reporting and GL reconciliation',
        detail:
          'Review aged supplier balances, Goods Received Not Invoiced (GRNI), payment commitments, and control-account reconciliations directly against the General Ledger.',
      },
    ],
    workflowHeading: 'Align records, controls, and extensions across sites',
    workflowIntro:
      'PSA configures Supply Chain around your warehouse structure, approval limits, and connections to maintenance and project costing.',
    workflowSteps: [
      {
        title: 'Define purchasing, warehouse, and coding rules',
        detail:
          'Establish supplier masters, site warehouses, stock item catalogs, order approval limits, and General Ledger, project, and maintenance coding rules.',
      },
      {
        title: 'Configure and validate end-to-end transaction flow',
        detail:
          'Test purchase orders, goods receipts, warehouse transfers, work-order picking slips, supplier invoices, and payment runs against open commitments and GL postings.',
      },
      {
        title: 'Confirm separately scoped extensions where required',
        detail:
          'Assess whether multi-level requisition routing (RAPS), automated invoice processing (PSA Air), or Document Register belong in your rollout scope.',
      },
    ],
    prerequisitesHeading: 'What your team needs before starting',
    prerequisites: [
      'Clean supplier master records (payment terms, bank details, currencies, tax rules) and multi-site warehouse hierarchy.',
      'Defined stock catalog items, equipment spare-parts lists, and account/project coding conventions.',
      'Agreed native PO approval limits and a clear scope decision on RAPS, PSA Air, or Document Register.',
    ],
    faqs: [
      {
        question: 'Which native modules make up Pronto Xi Supply Chain?',
        answer:
          'Native Pronto Xi Supply Chain brings Purchasing, Inventory, and Accounts Payable together on one database linked directly to the General Ledger.',
      },
      {
        question: 'Are RAPS requisition approvals and PSA Air invoice automation included automatically?',
        answer:
          'No. PSA RAPS and PSA Air are separately scoped PSA extensions with their own configuration, user access, and licensing.',
      },
      {
        question: 'How do stock issues connect to maintenance and capital projects?',
        answer:
          'Warehouse picking slips issue parts directly against EAM work orders or Project Costing records so inventory valuations drop while exact material costs post to the work order or project.',
      },
      {
        question: 'How does finance track received goods that have not yet been invoiced?',
        answer:
          'Purchasing and Accounts Payable reconcile goods receipts against matched supplier invoices, exposing Goods Received Not Invoiced (GRNI) liabilities clearly for period close.',
      },
    ],
    relatedSlugs: ['raps', 'ap-automation', 'enterprise-asset-management'],
  },
  {
    slug: 'enterprise-asset-management',
    name: 'Enterprise Asset Management',
    category: 'Core ERP module',
    titleTag: 'Mining Enterprise Asset Management (EAM) | Pronto Xi | PSA',
    metaDescription:
      'Plan maintenance, manage work orders and track parts and costs for every mining asset with Pronto Xi EAM, built into the core of the ERP.',
    h1: 'Enterprise asset management for mining equipment and plant',
    heroSummary:
      'Schedule preventive maintenance, manage work orders, allocate spare parts and technician labor, and capture true fleet and plant maintenance costs inside your ERP.',
    ctaLabel: 'Book an EAM demo',
    scene: 'mine-production',
    heroTheme: 'dark',
    businessProblemHeading: 'Connect maintenance execution directly to parts availability and financial cost',
    businessProblemBody: [
      'When CMMS tools run outside the ERP, maintenance planners order parts without seeing live warehouse stock, repair costs arrive weeks late in finance, and asset histories fragment across disconnected spreadsheets.',
      'Pronto Xi Enterprise Asset Management is built directly into the ERP core. Mobile equipment, fixed processing plants, utilities, and site infrastructure share live inventory, purchasing, timesheets, and General Ledger cost centers.',
    ],
    boundaryHeading: 'Scope and system boundary',
    boundaryText:
      'Native Pronto Xi EAM covers plant hierarchies, preventive maintenance schedules, condition monitor points, work requests, work orders, component changeout records, and fault/MTBF tracking. Specialized serialized rotable refurbishment cycles require PSA Rotables, operational plant records link to rather than replace Fixed Assets, and external scheduling uses Microsoft Project Export.',
    capabilitiesHeading: 'Core maintenance and reliability capabilities in Pronto Xi',
    capabilities: [
      {
        title: 'Plant registers and parent-child hierarchies',
        detail:
          'Maintain equipment master records (manufacturer, model, serial, warranty, location, condition) across primary and secondary hierarchies linked to Fixed Assets.',
      },
      {
        title: 'Work requests and work-order lifecycle control',
        detail:
          'Capture operator fault requests via guided wizards, convert approved requests to work orders, and manage statuses across Forecast, Planned, In Progress, Hold, and Complete.',
      },
      {
        title: 'Calendar, meter-based PM, and condition monitoring',
        detail:
          'Schedule preventive maintenance by calendar interval or operating meters (hours, kilometers) with supplier stock lead-time forecasting and monitor-point failure thresholds.',
      },
      {
        title: 'Spare parts, purchasing, and labor cost capture',
        detail:
          'Attach equipment bills of materials, issue inventory via picking slips, raise work-order POs for external services, and capture verified employee timesheet labor.',
      },
      {
        title: 'Equipment components and planned changeouts',
        detail:
          'Track serialized and non-serialized component installations, removals, and planned changeouts alongside rotable references.',
      },
      {
        title: 'Fault history, downtime, and financial posting',
        detail:
          'Capture multi-level fault codes, planned vs. unplanned downtime, and Mean Time Between Failures (MTBF), posting all work-order costs to cost centers, GL, and Project Costing.',
      },
    ],
    workflowHeading: 'Set up and validate mine-site maintenance processes',
    workflowIntro:
      'PSA works with maintenance leadership and finance to structure equipment hierarchies and cost categories before work orders go live.',
    workflowSteps: [
      {
        title: 'Establish equipment hierarchies and classifications',
        detail:
          'Build plant parent-child structures, locations, cost centers, responsibility codes, monitor points, fault codes, and preventive maintenance tasks.',
      },
      {
        title: 'Connect spare parts, purchasing, labor, and GL',
        detail:
          'Link equipment BOMs to site warehouses, define work-order purchasing rules and labor trade rates, and map maintenance cost categories to General Ledger accounts.',
      },
      {
        title: 'Validate schedules, work orders, and equipment history',
        detail:
          'Run end-to-end tests across fault requests, PM forecasts, picking slips, timesheets, condition readings, and maintenance cost reports before cutover.',
      },
    ],
    prerequisitesHeading: 'What your team needs before starting',
    prerequisites: [
      'Defined plant item register, parent-child equipment hierarchies, operating locations, and Fixed Asset references.',
      'Agreed work types, priority codes, multi-level fault codes, condition codes, and trade/responsibility classifications.',
      'Configured Inventory spare parts lists/BOMs, supplier records, and General Ledger cost-category mappings.',
    ],
    faqs: [
      {
        question: 'Can preventive maintenance factor in operating hours and parts lead times?',
        answer:
          'Yes. EAM schedules PM tasks by calendar dates or equipment meters such as operating hours and kilometers, and applies supplier lead times to forecast work orders earlier when parts must be sourced.',
      },
      {
        question: 'How are total maintenance costs captured on a work order?',
        answer:
          'Each work order accumulates inventory issue and return costs, external parts or service purchase orders, and technician labor posted from verified employee timesheets.',
      },
      {
        question: 'Does EAM track equipment reliability and downtime?',
        answer:
          'Yes. Completed work orders capture multi-level fault codes, compare planned versus actual downtime, and calculate Mean Time Between Failures (MTBF) against target intervals.',
      },
      {
        question: 'How do EAM plant items relate to financial Fixed Assets?',
        answer:
          'Operational plant records link to Fixed Asset records for financial visibility while remaining distinct so maintenance tracking and financial depreciation schedules each stay clean.',
      },
    ],
    relatedSlugs: ['rotables', 'supply-chain', 'document-register'],
  },
  {
    slug: 'tekton-os',
    name: 'Tekton OS',
    category: 'Approvals and automation',
    titleTag: 'Tekton OS | ERP Workflow & Governance Platform | PSA',
    metaDescription:
      'Tekton OS manages the approvals, requests and workflows around your ERP. Built by PSA, it works with Pronto Xi and the ERP you already run.',
    h1: 'Tekton OS: workflow and governance for the work around your ERP',
    heroSummary:
      'Digitize capital expenditure requests, new stock item approvals, contracts, and supplier onboarding in a governed BPM layer above your ERP.',
    ctaLabel: 'Book a Tekton OS demo',
    scene: 'cloud',
    heroTheme: 'light',
    businessProblemHeading: 'Govern cross-departmental approvals without polluting your ERP core',
    businessProblemBody: [
      'Critical mining governance processes (AFEs, new inventory catalog items, vendor onboarding, contracts, and GL journal reviews) span operations, procurement, legal, and finance. Running them over email destroys audit trails; hard-coding them inside an ERP makes future upgrades fragile and expensive.',
      'Built by PSA on Pega, Tekton OS sits above Pronto Xi or any ERP you already run. It orchestrates multi-step approvals, exceptions, escalations, linked supporting documents, and version-controlled audit trails across desktop and mobile web browsers.',
    ],
    boundaryHeading: 'Scope and system boundary',
    boundaryText:
      'Tekton OS does not replace your ERP; the ERP remains the system of record for core transactions and financial integrity. Tekton OS can also run standalone without ERP integration. Individual workflow applications (such as AFE, ANSI, GL Journal Approval, Contract Management, or Supplier Onboarding) are scoped per deployment.',
    capabilitiesHeading: 'Governed workflow applications and platform capabilities',
    capabilities: [
      {
        title: 'Approval for Expenditure (AFE)',
        detail:
          'Route capital expenditure requests with attached scopes and estimates through multi-level approval hierarchies governed by corporate authority policies.',
      },
      {
        title: 'Approval for New Stock Items (ANSI)',
        detail:
          'Protect inventory catalog quality by routing new item requests through maintenance, operations, and supply chain review before master records enter the ERP.',
      },
      {
        title: 'Contract management workflows',
        detail:
          'Coordinate contract drafting, stakeholder reviews, supporting documents, and commercial sign-offs across procurement, legal, and operations.',
      },
      {
        title: 'Supplier onboarding and governance',
        detail:
          'Collect, validate, and route vendor documentation through procurement, finance, and compliance checks prior to establishing active supplier records.',
      },
      {
        title: 'GenAI-assisted blueprinting and guided agents',
        detail:
          'Map workflow stages, roles, and routing rules rapidly with GenAI-assisted blueprinting and support conversational assistants that guide users through governed requests.',
      },
      {
        title: 'Open API integration and browser mobile access',
        detail:
          'Connect with Pronto Xi, Oracle, EAM, HRMS, and Supply Chain via XML/JSON web service APIs over SSL, accessible on laptops, tablets, and smartphones with full audit logs.',
      },
    ],
    workflowHeading: 'How PSA blueprints and deploys Tekton OS workflows',
    workflowIntro:
      'Every workflow begins from your documented governance rules before configuration and ERP integration begin.',
    workflowSteps: [
      {
        title: 'Blueprint stages, roles, and authority rules',
        detail:
          'Define process steps, financial thresholds, rejections, escalations, required documents, and outcomes using structured blueprinting.',
      },
      {
        title: 'Build workflows and API connections',
        detail:
          'Configure application logic, document links, and secure XML/JSON web service integrations to Pronto Xi or adjacent enterprise systems.',
      },
      {
        title: 'Validate audit trails and deploy to users',
        detail:
          'Test approval paths, exception escalations, and mobile web usability before releasing governed workflows to site and corporate teams.',
      },
    ],
    prerequisitesHeading: 'What your team needs before starting',
    prerequisites: [
      'Documented approval matrices, business rules, roles, and escalation policies for each target workflow.',
      'Defined XML/JSON web service interfaces over SSL where ERP or external system integration is required.',
      'Browser internet connectivity for field, site, and head-office users accessing workflows across devices.',
    ],
    faqs: [
      {
        question: 'Does Tekton OS replace our ERP?',
        answer:
          'No. Tekton OS sits above your ERP as a workflow, approvals, and governance layer while your ERP remains the system of record for financial and operational transactions.',
      },
      {
        question: 'Can Tekton OS operate standalone or with non-Pronto ERPs?',
        answer:
          'Yes. Tekton OS connects with Pronto Xi as well as other enterprise systems via standard XML/JSON APIs over SSL, and can digitize governance workflows standalone.',
      },
      {
        question: 'Why put approval workflows in Tekton OS instead of customizing the ERP?',
        answer:
          'Hard-coding cross-functional governance inside an ERP creates brittle customizations that slow upgrades. Separating governance keeps the ERP core clean while preserving version-controlled audit trails.',
      },
      {
        question: 'Can remote managers approve workflows from mobile devices?',
        answer:
          'Yes. Tekton OS runs in web browsers across laptops, tablets, and smartphones wherever internet connectivity is available.',
      },
    ],
    relatedSlugs: ['raps', 'ap-automation', 'project-costing'],
  },
  {
    slug: 'raps',
    name: 'Requisition Approval (RAPS)',
    category: 'Approvals and automation',
    titleTag: 'Requisition Approval Software (RAPS) for Pronto Xi | PSA',
    metaDescription:
      'RAPS routes purchase requisitions through budget checks and approval limits before they become POs, with approval to commit, contracts and delegation.',
    h1: 'RAPS: requisition approval and processing for Pronto Xi',
    heroSummary:
      'Enforce up to 12 delegation-of-authority levels, budget checks, and purchasing review inside Pronto Xi before a single purchase order is issued.',
    ctaLabel: 'Book a RAPS demo',
    scene: 'api',
    heroTheme: 'light',
    businessProblemHeading: 'Stop unauthorized site spend before commitments hit the ledger',
    businessProblemBody: [
      'In mining operations with FIFO rotations, remote warehouses, and urgent maintenance needs, informal purchase requests bypass purchasing review and surface only when unbudgeted supplier invoices arrive at Accounts Payable.',
      'Built natively inside Pronto Xi, PSA’s Requisition Approval and Processing Suite (RAPS) routes every purchase requisition through purchasing officer review, supplier quoting, budgeted/unbudgeted checks, and hierarchical delegation-of-authority approvals before converting to a supplier PO.',
    ],
    boundaryHeading: 'Scope and system boundary',
    boundaryText:
      'RAPS runs inside Pronto Xi and is a separately scoped enhancement outside base packages such as MEP or native Supply Chain. Opening attached supplier quotes and specifications directly from requisition or PO records requires Document Register to be configured, and remote-site offline-entry or synchronization needs are confirmed during scoping.',
    capabilitiesHeading: 'Pre-commitment procurement controls inside Pronto Xi',
    capabilities: [
      {
        title: 'Up to 12 hierarchical approval levels',
        detail:
          'Enforce dollar-based Delegation of Authority limits across sites and head office, letting approvers approve within limit, acknowledge onward, or reject with notes.',
      },
      {
        title: 'Budget and unbudgeted authority checks',
        detail:
          'Evaluate requisitions against budgets when enabled and automatically route unbudgeted requests to approvers holding unbudgeted spend authority.',
      },
      {
        title: 'Purchasing officer review and supplier quoting',
        detail:
          'Notify buyers immediately upon submission to check coding, solicit supplier quotes, and coordinate revisions before approvals and PO creation.',
      },
      {
        title: 'FIFO absence delegation and email approvals',
        detail:
          'Delegate approval limits for defined date ranges during roster breaks or leave with automatic expiry, backed by status notifications and email approval links.',
      },
      {
        title: 'Extended purchasing lifecycle controls',
        detail:
          'Extend requisition governance with quotation management, contracts, expediting, goods receipting, automatic replenishment, shipment costing, and freight/duties modules.',
      },
      {
        title: 'Complete audit log and Document Register link',
        detail:
          'Retain full revision and approval history on every requisition, with one-click access to attached quotes and specs when Document Register is configured.',
      },
    ],
    workflowHeading: 'Follow a requisition from request to supplier receipt',
    workflowIntro:
      'Every purchase passes through defined buying and financial authority gates before creating a commitment.',
    workflowSteps: [
      {
        title: 'Requisition initiation',
        detail:
          'The site or office requester submits a purchase requisition inside Pronto Xi; the assigned purchasing officer is notified automatically.',
      },
      {
        title: 'Purchasing review and supplier quote',
        detail:
          'The buyer reviews item coding, solicits supplier quotes where required, and resolves revisions with the requester.',
      },
      {
        title: 'Delegated approval routing',
        detail:
          'Approving officers review budget context and either approve within their dollar limit, reject with notes, or acknowledge and escalate to the next level.',
      },
      {
        title: 'Purchase order creation',
        detail:
          'Once fully approved, the purchasing officer converts the requisition into a Pronto Xi purchase order and emails it to the supplier.',
      },
      {
        title: 'Fulfillment and goods receipt',
        detail:
          'Upon delivery, warehouse or site staff record goods receipt or service confirmation against the PO in Pronto Xi.',
      },
    ],
    prerequisitesHeading: 'What your team needs before starting',
    prerequisites: [
      'Approved Delegation of Authority (DOA) policy, buyers, approvers, requisition categories, and budgeted/unbudgeted dollar limits.',
      'Confirmed multi-currency conversion rules for authority thresholds if purchasing across currencies.',
      'Assessment of remote-site connectivity, email approval devices, and whether Document Register is configured for attachments.',
    ],
    faqs: [
      {
        question: 'How many approval levels can RAPS enforce across sites and head office?',
        answer:
          'RAPS supports up to 12 hierarchical approval levels configured around your Delegation of Authority policy across mine sites and corporate offices.',
      },
      {
        question: 'How does RAPS handle FIFO rotations and approver leave?',
        answer:
          'Approvers or administrators can delegate authority for an exact date range so the delegate actions requests during roster breaks, with original authority resuming automatically afterward.',
      },
      {
        question: 'Can approvers check budget status and supplier quotes before approving?',
        answer:
          'Yes. Approvers view budget status with separate budgeted and unbudgeted limits enforced where enabled, and open linked quotes directly when Document Register is configured.',
      },
      {
        question: 'Does RAPS require third-party middleware to connect to Pronto Xi?',
        answer:
          'No. RAPS is built natively inside Pronto Xi and connects directly to Pronto Xi Purchasing and Inventory records.',
      },
    ],
    relatedSlugs: ['supply-chain', 'ap-automation', 'document-register'],
  },
  {
    slug: 'ap-automation',
    name: 'AP Automation (PSA Air)',
    category: 'Approvals and automation',
    titleTag: 'AP Automation for Pronto Xi | PSA Air Invoice Workflow | PSA',
    metaDescription:
      'PSA Air captures, validates, codes and routes supplier invoices for approval inside Pronto Xi, so AP teams handle exceptions instead of keying data.',
    h1: 'Accounts payable automation for Pronto Xi',
    heroSummary:
      'Capture supplier invoices with OCR, recognize General Ledger liabilities on day of receipt, and route coding and exceptions natively inside Pronto Xi.',
    ctaLabel: 'Book an AP automation demo',
    scene: 'mobile',
    heroTheme: 'light',
    businessProblemHeading: 'Eliminate unrecorded liabilities and stalled invoice exceptions',
    businessProblemBody: [
      'When supplier invoices wait in email inboxes for manual data entry and emailed approvals, month-end accruals rely on guesswork and AP clerks spend hours chasing mine-site buyers over quantity or price variances.',
      'Embedded natively inside Pronto Xi, PSA Air imports supplier invoices from your AP inbox, extracts details via OCR, posts received invoices on the same day (holding action-needed items so liabilities appear in the General Ledger while blocking payment), and routes structured exception workflows directly to the responsible team.',
    ],
    boundaryHeading: 'Scope and system boundary',
    boundaryText:
      'PSA Air is an embedded Pronto Xi add-on module scoped separately from native Accounts Payable, not a standalone external AP platform. It requires Exchange Mail Server integration (for automated AP inbox import) and Bank Integration (for supplier payment execution). PSA Air includes PSA DocReg (Document Register) for storing invoice PDFs and maintains separate controls for making an invoice payable versus releasing payment.',
    capabilitiesHeading: 'Embedded invoice capture, control, and exception handling',
    capabilities: [
      {
        title: 'Automated inbox import and OCR validation',
        detail:
          'Capture emailed supplier invoices automatically, extract header and line details using OCR, and verify extracted values side-by-side against the original PDF.',
      },
      {
        title: 'Same-day on-hold liability posting',
        detail:
          'Record invoices in Pronto Xi Accounts Payable on the day they arrive, placing exception items on hold so GL liabilities are visible immediately while payment remains blocked.',
      },
      {
        title: 'PO matching, coding, and exception workflows',
        detail:
          'Route PO and non-PO invoices through automated validation, financial coding, departmental email alerts, and finance review.',
      },
      {
        title: 'Included paperless PDF storage (PSA DocReg)',
        detail:
          'Attach every original vendor invoice PDF directly against its Pronto Xi transaction for one-click audit retrieval and dispute resolution.',
      },
      {
        title: 'Multi-currency and multi-tax compliance',
        detail:
          'Process multi-currency supplier invoices and payments alongside multiple VAT, regional, and state tax configurations.',
      },
      {
        title: 'Role-based security and time-stamped audit trails',
        detail:
          'Use native Pronto Xi user permissions and log every capture, coding change, exception response, and approval with time-stamped traceability.',
      },
    ],
    workflowHeading: 'Follow the controlled invoice handoffs',
    workflowIntro:
      'PSA Air separates liability recording, operational exception resolution, payability authorization, and cash payment release.',
    workflowSteps: [
      {
        title: 'Capture and validate invoice details',
        detail:
          'Auto-import the emailed supplier invoice, extract fields through OCR, and confirm accuracy against the original PDF.',
      },
      {
        title: 'Record action-needed invoices on hold',
        detail:
          'Post exception invoices into Pronto Xi Accounts Payable on hold so the General Ledger reflects the liability while payment stays blocked.',
      },
      {
        title: 'Resolve the departmental exception',
        detail:
          'Send email alerts directing site, maintenance, or purchasing owners to inspect discrepancies (such as missing receipts or price variance) and respond.',
      },
      {
        title: 'Return resolution and documentation to finance',
        detail:
          'Route the resolved departmental response and supporting notes back into the Accounts Payable queue.',
      },
      {
        title: 'Authorize payability and release payment separately',
        detail:
          'Finance completes final review, releases the hold to make the invoice payable, and executes supplier payment through separate payment controls.',
      },
    ],
    prerequisitesHeading: 'What your team needs before starting',
    prerequisites: [
      'Active Pronto Xi environment with Accounts Payable and General Ledger configured.',
      'Exchange Mail Server integration for automated AP inbox import and Bank Integration for supplier payments.',
      'Defined rules for PO and non-PO invoice coding, variance thresholds, and departmental exception owners.',
    ],
    faqs: [
      {
        question: 'Is PSA Air a separate third-party AP application?',
        answer:
          'No. PSA Air is built natively inside Pronto Xi without external third-party AP software or separate external platform licenses.',
      },
      {
        question: 'Which external integrations does PSA Air require?',
        answer:
          'PSA Air requires Exchange Mail Server integration to auto-import emailed supplier invoices and Bank Integration for supplier payment execution.',
      },
      {
        question: 'How does PSA Air improve month-end liability visibility?',
        answer:
          'Invoices enter Pronto Xi Accounts Payable on the day of receipt, and unresolved items sit on hold so the General Ledger captures full liabilities immediately while preventing premature payment.',
      },
      {
        question: 'Are original invoice PDFs stored inside Pronto Xi?',
        answer:
          'Yes. PSA Air includes PSA DocReg (Document Register) to store every original vendor invoice PDF directly against its Pronto Xi transaction.',
      },
    ],
    relatedSlugs: ['raps', 'document-register', 'general-ledger'],
  },
  {
    slug: 'rotables',
    name: 'Rotables management',
    category: 'Core ERP module',
    titleTag: 'Rotables & Component Changeout Tracking | Pronto Xi | PSA',
    metaDescription:
      'Track repairable components by serial number through changeout, repair and return to stock, with costs tied to the asset and work order in Pronto Xi.',
    h1: 'Rotables management for mining equipment components',
    heroSummary:
      'Track high-value serialized engines, pumps, and gearboxes through changeout, internal or vendor repair, and return to serviceable stock inside Pronto Xi.',
    ctaLabel: 'Book a rotables demo',
    scene: 'mine-production',
    heroTheme: 'dark',
    hasRotablesExplorer: true,
    businessProblemHeading: 'Never lose sight of a six-figure repairable component again',
    businessProblemBody: [
      'Haul truck engines, transmissions, hydraulic pumps, and processing-plant gearboxes cycle repeatedly between operating equipment, site warehouses, rebuild workshops, and external repair vendors. Without serialized lifecycle tracking in the ERP, sites buy duplicate spares while serviceable or repairable units sit untracked.',
      'PSA Rotables extends Pronto Xi Inventory and Enterprise Asset Management to govern both halves of every changeout: issuing the replacement serialized component onto the equipment and tracking the removed assembly through return, repair, quality inspection, and reuse.',
    ],
    boundaryHeading: 'Scope and system boundary',
    boundaryText:
      'PSA Rotables is a Pronto Xi enhancement built on top of Pronto Xi Inventory and maintenance workflows, specifically designed for serialized, repairable components across repeated service lifecycles rather than single-use consumables. External vendor repair handoffs are confirmed and configured with PSA during scoping.',
    capabilitiesHeading: 'Serialized visibility across equipment, warehouses, and repairers',
    capabilities: [
      {
        title: 'Serialized component master records',
        detail:
          'Establish serialized inventory items with classifications and component attributes for high-value repairable assemblies across mobile fleet and plant equipment.',
      },
      {
        title: 'Complete component lifecycle history',
        detail:
          'Retain every installation, removal, maintenance work order, repair job, date, and equipment meter reading against each individual serial number.',
      },
      {
        title: 'Dual-journey changeout visibility',
        detail:
          'Track both the serviceable rotable fitted onto the asset and the removed assembly moving into inspection and refurbishment simultaneously.',
      },
      {
        title: 'Internal workshop and external vendor repair routes',
        detail:
          'Connect return pick slips, internal repair jobs with issued parts, or external repairer purchase orders back into warehouse stock receipts.',
      },
      {
        title: 'Live location and status visibility for spares planning',
        detail:
          'Give maintenance planners, stores, and finance one view of components installed, under repair, awaiting inspection, or ready for issue before buying spares.',
      },
    ],
    workflowHeading: 'The rotable changeout and refurbishment cycle',
    workflowIntro:
      'Explore both internal workshop and external vendor repair paths in the interactive diagram below, or follow the four operational stages.',
    workflowSteps: [
      {
        title: 'Maintenance work order and swap-out',
        detail:
          'Raise a maintenance work order and materials requisition, issue the serviceable serialized replacement from spare-parts stock via picking slip, and install it on the equipment.',
      },
      {
        title: 'Rotable return receipt',
        detail:
          'Generate a return pick slip for the removed serialized component and transfer it into the repairs warehouse with full asset and meter history recorded.',
      },
      {
        title: 'Inspection and repair execution',
        detail:
          'Inspect condition and route either to an internal workshop repair job (issuing rebuild parts) or to an external repair vendor.',
      },
      {
        title: 'QA sign-off and return to serviceable stock',
        detail:
          'Complete quality inspection and transfer the refurbished serialized component back to available spare-parts inventory ready for its next changeout.',
      },
    ],
    prerequisitesHeading: 'What your team needs before starting',
    prerequisites: [
      'Active Pronto Xi environment with Inventory and Enterprise Asset Management maintenance workflows in place.',
      'Defined rotable component list, serial-number naming standards, and asset/inventory classifications.',
      'Agreed changeout, return, quality inspection, and off-site external repairer handoff procedures.',
    ],
    faqs: [
      {
        question: 'What distinguishes a rotable from a regular spare part?',
        answer:
          'A rotable is a high-value repairable assembly (such as an engine, gearbox, or slurry pump) tracked individually by serial number across repeated install, remove, and rebuild cycles, unlike a consumable part that is used once and discarded.',
      },
      {
        question: 'Must rotable repairs happen in our internal workshop?',
        answer:
          'No. PSA Rotables supports both internal workshop repair jobs and external off-site repair vendors, with vendor handoffs aligned during scoping.',
      },
      {
        question: 'How does rotable tracking reduce unnecessary inventory spend?',
        answer:
          'Because planners, stores, and finance see exact component status (installed, under repair, in QA, or available) by serial number, teams verify repairable stock before authorizing new capital spares purchases.',
      },
    ],
    relatedSlugs: ['enterprise-asset-management', 'supply-chain', 'document-register'],
  },
  {
    slug: 'global-upload',
    name: 'Global Upload',
    category: 'Core ERP module',
    titleTag: 'Global Upload: Bulk Excel Data Import for Pronto Xi | PSA',
    metaDescription:
      'Prepare data in Excel and load it into Pronto Xi with validation. Import stock, supplier, plant and project records, or update prices and counts in bulk.',
    h1: 'Global Upload: bulk data import and updates for Pronto Xi',
    heroSummary:
      'Prepare master records and recurring price updates in Excel, preview field mappings, validate errors, and bulk load directly into Pronto Xi.',
    ctaLabel: 'Book a Global Upload demo',
    scene: 'competencies',
    heroTheme: 'light',
    businessProblemHeading: 'Load and maintain thousands of ERP records without manual re-keying',
    businessProblemBody: [
      'Mine implementations, warehouse catalog cleanups, and recurring supplier price changes involve thousands of inventory, supplier, GL, fixed asset, and project records. Keying updates one screen at a time drains finance and supply chain staff and introduces transcription errors.',
      'Global Upload is an integrated Pronto Xi utility that pairs familiar Excel/CSV preparation with template-controlled Insert and Update actions, sample-row mapping previews, error reporting, and role-based template permissions.',
    ],
    boundaryHeading: 'Scope and system boundary',
    boundaryText:
      'Global Upload is a structured Pronto Xi spreadsheet-to-ERP batch import and update utility. It is not an approval workflow engine (use Tekton OS ANSI for new stock item approvals) and not a data-warehouse replication tool (use Pronto iQ Livelink).',
    capabilitiesHeading: 'Controlled batch loading and maintenance across Pronto Xi',
    capabilities: [
      {
        title: 'Implementation and master-data batch loads',
        detail:
          'Load inventory items, supplier masters, General Ledger accounts, fixed assets, and project listings cleanly using configured Pronto Xi templates.',
      },
      {
        title: 'Bulk data cleansing and record updates',
        detail:
          'Export existing Pronto Xi records for structured review in Excel and reload corrected fields via controlled Update templates.',
      },
      {
        title: 'Recurring supplier price and catalog maintenance',
        detail:
          'Run repeatable spreadsheet uploads to update supplier last-buy prices, contract pricing, and inventory catalogs without manual line edits.',
      },
      {
        title: 'Insert/Update control and pre-load CSV preview',
        detail:
          'Enforce template-defined Insert or Update actions and preview sample CSV rows against Pronto Xi field mappings before executing a batch.',
      },
      {
        title: 'Error feedback and data-owner permissions',
        detail:
          'Review clear completion feedback pinpointing failed records for targeted correction, while restricting specific templates to authorized data owners.',
      },
    ],
    workflowHeading: 'Move clean datasets from Excel into Pronto Xi',
    workflowIntro:
      'Every upload follows a repeatable three-step validation process under role-based permissions.',
    workflowSteps: [
      {
        title: 'Select the upload template and action',
        detail:
          'Choose the configured Pronto Xi dataset template and verify whether the template executes an Insert (create new) or Update (revise existing) action.',
      },
      {
        title: 'Prepare CSV and preview field mappings',
        detail:
          'Populate mapped columns in Excel/CSV, verify row counts, and inspect sample-row previews against Pronto Xi field mappings where supported.',
      },
      {
        title: 'Run batch upload and verify completion results',
        detail:
          'Execute the upload, review completion feedback to fix any flagged rows, and confirm updated master or pricing records directly in Pronto Xi.',
      },
    ],
    prerequisitesHeading: 'What your team needs before starting',
    prerequisites: [
      'Identified target datasets (inventory, suppliers, GL codes, fixed assets, projects, or supplier pricing) and assigned data owners.',
      'Configured Pronto Xi upload templates, column mappings, and CSV formatting standards.',
      'Defined menu and template access permissions restricting each upload action to its data owner.',
    ],
    faqs: [
      {
        question: 'Which Pronto Xi records can Global Upload load or revise?',
        answer:
          'Global Upload supports inventory items, suppliers, General Ledger codes, fixed assets, project listings, supplier last-buy prices, contracts, and inventory catalogs.',
      },
      {
        question: 'Can Global Upload update existing records as well as insert new ones?',
        answer:
          'Yes. Each configured template specifies either an Insert action for new records or an Update action to revise exported and corrected existing records.',
      },
      {
        question: 'How does Global Upload prevent bad data from corrupting records?',
        answer:
          'Supported templates preview sample CSV rows against target field mappings before execution, and post-upload completion reports isolate failed records for correction and re-upload.',
      },
    ],
    relatedSlugs: ['supply-chain', 'tekton-os', 'general-ledger'],
  },
  {
    slug: 'document-register',
    name: 'Document Register',
    category: 'Approvals and automation',
    titleTag: 'Document Register for Pronto Xi | Document Management | PSA',
    metaDescription:
      'Store invoices, contracts, quotes and approvals against the Pronto Xi records they belong to, so every transaction has its paperwork one click away.',
    h1: 'Document Register: documents attached to every Pronto Xi record',
    heroSummary:
      'Link quotes, contracts, safety sheets, delivery dockets, and original invoices directly to Pronto Xi transactions and assemble payment and work packets automatically.',
    ctaLabel: 'Book a Document Register demo',
    scene: 'cloud',
    heroTheme: 'light',
    businessProblemHeading: 'Put supporting paperwork one click from every audit and field decision',
    businessProblemBody: [
      'During financial audits, warranty claims, and maintenance shift handovers, teams waste hours hunting through shared folders and personal inboxes for supplier quotes, signed delivery dockets, safety sheets, and original invoice PDFs.',
      'Integrated directly with Pronto Xi cloud storage, Document Register (PSA DocReg) attaches every supporting file to the exact requisition, purchase order, invoice, payment, or maintenance work order it belongs to.',
    ],
    boundaryHeading: 'Scope and system boundary',
    boundaryText:
      'Document Register uses cloud storage integrated natively inside Pronto Xi rather than operating as a standalone external document platform. Automated storage of incoming vendor invoice PDFs pairs specifically with PSA Air (AP Automation), and viewing linked quotes inside requisition workflows requires RAPS.',
    capabilitiesHeading: 'Transaction-linked files and automated packet assembly',
    capabilities: [
      {
        title: 'Direct transaction-level document storage',
        detail:
          'Attach quotes, contracts, specifications, correspondence, and delivery paperwork directly to Pronto Xi requisitions, POs, invoices, and work orders.',
      },
      {
        title: 'Automated AP payment pack assembly',
        detail:
          'Compile remittance advice, original invoice PDFs, linked purchase orders, approval records, and requisition quotes into one complete payment pack for finance sign-off.',
      },
      {
        title: 'Automated maintenance work packets',
        detail:
          'Bundle picking slips, POs for ordered parts, safety documents, and technician instructions automatically when printing single or batch work orders.',
      },
      {
        title: 'Mobile site photo and docket capture',
        detail:
          'Upload photos of damaged deliveries, signed delivery dockets, and field files straight from mobile devices onto the relevant purchase order or work order.',
      },
      {
        title: 'Original invoice retrieval with PSA Air',
        detail:
          'Preserve original supplier invoice PDFs permanently on AP records to speed charge investigations, warranty claims, and external audits.',
      },
    ],
    workflowHeading: 'Set up the documents and packs your teams rely on',
    workflowIntro:
      'PSA configures Document Register around the exact records finance, purchasing, and maintenance print and audit every week.',
    workflowSteps: [
      {
        title: 'Map ERP records to required document types',
        detail:
          'Identify which Pronto Xi purchasing, finance, and maintenance transactions require linked files (quotes, delivery dockets, safety sheets, instructions).',
      },
      {
        title: 'Configure cloud storage, mobile capture, and packet rules',
        detail:
          'Connect Pronto Xi cloud storage, enable desktop and mobile upload paths, and define the automatic assembly rules for payment packs and work packets.',
      },
    ],
    prerequisitesHeading: 'What your team needs before starting',
    prerequisites: [
      'Pronto Xi environment connected to cloud storage for Document Register.',
      'Defined inventory of ERP transaction types and required supporting documents across purchasing, AP, and maintenance.',
      'Agreed contents for automated payment packs and work packets (plus PSA Air where automated invoice PDF capture applies).',
    ],
    faqs: [
      {
        question: 'Where are Document Register files stored and opened?',
        answer:
          'Files reside in cloud storage linked directly to Pronto Xi and open in one click from the associated requisition, purchase order, invoice, payment, or work order screen.',
      },
      {
        question: 'What goes into an automated payment pack?',
        answer:
          'Document Register assembles remittance advice, original invoice PDFs, related purchase orders, approval records, and supporting quotes attached to the requisition or PO.',
      },
      {
        question: 'How does Document Register support maintenance technicians on site?',
        answer:
          'When printing single or batch work orders, it automatically bundles picking slips, purchase orders for outstanding parts, safety documents, and technician instructions into one work packet.',
      },
    ],
    relatedSlugs: ['ap-automation', 'raps', 'enterprise-asset-management'],
  },
  {
    slug: 'cognos-analytics',
    name: 'IBM Cognos Analytics',
    category: 'Data and reporting',
    titleTag: 'IBM Cognos Analytics for Pronto Xi | Mining Reporting | PSA',
    metaDescription:
      'Turn Pronto Xi data into dashboards and reports with IBM Cognos Analytics, the technology behind Pronto’s integrated business intelligence.',
    h1: 'IBM Cognos Analytics reporting for Pronto Xi',
    heroSummary:
      'Combine Pronto Xi financial and operational data with PSA MineOps management reports, operational dashboards, and configured drill-through paths.',
    ctaLabel: 'Book a Cognos Analytics demo',
    scene: 'cognos',
    heroTheme: 'light',
    businessProblemHeading: 'Turn live ERP records into clear departmental and executive reporting',
    businessProblemBody: [
      'Mining executives, controllers, and maintenance managers spend days each month exporting trial balances, inventory valuations, and work-order tables into static spreadsheets that break the moment someone asks what caused a variance.',
      'IBM Cognos Analytics is the integrated business intelligence engine inside Pronto Xi. PSA builds on standard Pronto Xi reports with PSA MineOps management reporting and PSA Operational Dashboards tailored to your mine cost hierarchy and KPIs.',
    ],
    boundaryHeading: 'Scope and system boundary',
    boundaryText:
      'Standard Pronto Xi reports depend on your release, licensed modules, and reporting entitlements. PSA MineOps and PSA Operational Dashboards are PSA reporting solutions configured within your agreed project scope. Pronto iQ Livelink is not required for direct Cognos reporting against Pronto Xi.',
    capabilitiesHeading: 'Integrated mining intelligence across finance and operations',
    capabilities: [
      {
        title: 'Standard Pronto Xi financial and operational reports',
        detail:
          'Run stock quantities and valuations, Trial Balances, and supplier aging reports directly against live Pronto Xi transactions.',
      },
      {
        title: 'PSA MineOps management reporting',
        detail:
          'Bring mining, processing, and site G&A departmental costs together with physical measures, budgets, forecasts, and operating margin in one consolidated view.',
      },
      {
        title: 'PSA Operational Dashboards',
        detail:
          'Monitor planned vs. unplanned maintenance spend and downtime, procurement activity, warehouse holdings, and supplier aging using tailored filters.',
      },
      {
        title: 'Configured drill-through to transaction detail',
        detail:
          'Move from high-level KPI summaries straight down to the underlying accounts, assets, purchase orders, or invoices driving an exception.',
      },
      {
        title: 'Custom report authoring and scheduled delivery',
        detail:
          'Author structured layouts with prompts and calculations, then distribute recurring management packs automatically on an agreed review schedule.',
      },
    ],
    workflowHeading: 'Align your reporting hierarchy and definitions with PSA',
    workflowIntro:
      'PSA configures Cognos reporting around the exact financial and operational questions your leadership team reviews each period.',
    workflowSteps: [
      {
        title: 'Review current reports and management questions',
        detail:
          'Bring your existing mine cost packs, variance tables, and operational reviews so PSA maps required outputs to Pronto Xi source tables.',
      },
      {
        title: 'Confirm cost hierarchies and physical KPI definitions',
        detail:
          'Agree departmental structures, statistical physical measures, budget and forecast definitions, and data refresh schedules.',
      },
      {
        title: 'Configure dashboards, drill paths, and authoring access',
        detail:
          'Deliver configured MineOps reports and operational dashboards, validate drill-through accuracy, and train internal authors to extend reports consistently.',
      },
    ],
    prerequisitesHeading: 'What your team needs before starting',
    prerequisites: [
      'Active Pronto Xi environment with IBM Cognos Analytics reporting entitlements.',
      'Agreed cost hierarchies, physical KPI definitions, and budget/forecast structures.',
      'Defined data freshness expectations distinguishing live transactional reports from scheduled dashboard datasets.',
    ],
    faqs: [
      {
        question: 'Do we need Pronto iQ Livelink to run Cognos Analytics on Pronto Xi?',
        answer:
          'No. Cognos integrates directly with Pronto Xi for transactional and operational reporting. Livelink is a separate option when you want to replicate ERP tables into an external reporting warehouse.',
      },
      {
        question: 'Can Cognos report mining physicals alongside departmental costs?',
        answer:
          'Yes. PSA MineOps brings mining, processing, and site G&A costs together with physical measures and operational KPIs based on your configured cost hierarchy and source data.',
      },
      {
        question: 'Does every dashboard refresh continuously in real time?',
        answer:
          'Reports connected directly to live Pronto Xi transactions access current data when run, while dashboard datasets, cached views, and warehouse sources follow their configured refresh schedules.',
      },
      {
        question: 'Can our internal team create and maintain its own Cognos reports?',
        answer:
          'Yes, with appropriate authoring entitlements and training. PSA establishes reusable models and base designs so internal teams keep definitions consistent.',
      },
    ],
    relatedSlugs: ['data-intelligence', 'pronto-iq-livelink', 'general-ledger'],
  },
  {
    slug: 'pronto-iq-livelink',
    name: 'Pronto iQ Livelink',
    category: 'Data and reporting',
    titleTag: 'Pronto iQ Livelink: Pronto Xi Data Warehouse Sync | PSA',
    metaDescription:
      'Replicate Pronto Xi tables to your data warehouse with change data capture, so finance and site teams can analyze cost, purchasing and maintenance data.',
    h1: 'Pronto iQ Livelink: keep Pronto Xi data current in your data warehouse',
    heroSummary:
      'Replicate selected Pronto Xi tables into a dedicated reporting warehouse with change data capture so analytics run without loading your live ERP.',
    ctaLabel: 'Discuss Livelink with PSA',
    scene: 'api',
    heroTheme: 'light',
    businessProblemHeading: 'Feed enterprise analytics without relying on brittle nightly extracts',
    businessProblemBody: [
      'Mining companies running enterprise data platforms often pull ERP data through fragile overnight exports or point heavy Power BI queries directly at production ERP tables, slowing daily site transactions.',
      'Pronto iQ Livelink uses change data capture (CDC) to replicate selected Pronto Xi tables into a separate reporting warehouse such as Microsoft SQL Server, keeping analytical data in step with ERP updates while protecting operational ERP performance.',
    ],
    boundaryHeading: 'Scope and system boundary',
    boundaryText:
      'Pronto iQ Livelink handles change-data-capture replication of selected Pronto Xi tables to a supported warehouse platform. Downstream Power BI, Cognos, or other analytics models and visual refresh schedules are configured separately as part of your analytics architecture.',
    capabilitiesHeading: 'Reliable ERP data replication for modern mining data stacks',
    capabilities: [
      {
        title: 'Change data capture (CDC) replication',
        detail:
          'After initial table load, capture incremental Pronto Xi changes automatically so warehouse tables stay aligned with ERP activity without relying solely on scheduled dumps.',
      },
      {
        title: 'Workload separation on a dedicated warehouse',
        detail:
          'Run heavy analytical queries against replicated warehouse tables while Pronto Xi remains dedicated to daily purchasing, inventory, maintenance, and finance transactions.',
      },
      {
        title: 'Microsoft SQL Server and analytics readiness',
        detail:
          'Replicate selected Pronto Xi tables to supported warehouse destinations such as Microsoft SQL Server to supply Power BI, Cognos, and broader corporate analytics.',
      },
    ],
    workflowHeading: 'Plan your Pronto Xi reporting warehouse architecture',
    workflowIntro:
      'PSA works with your IT and analytics leads to scope exact table selection, warehouse targets, and refresh cadence.',
    workflowSteps: [
      {
        title: 'Identify source tables and reporting workloads',
        detail:
          'Select the Pronto Xi finance, purchasing, project, inventory, and maintenance tables required by your downstream analytical models.',
      },
      {
        title: 'Configure warehouse destination and initial load',
        detail:
          'Connect Pronto iQ Livelink to your supported target warehouse (such as Microsoft SQL Server) and complete the baseline table load.',
      },
      {
        title: 'Enable continuous change capture and connect BI',
        detail:
          'Activate CDC replication and align Power BI, Cognos, or corporate warehouse refresh schedules around your team’s reporting cadence.',
      },
    ],
    prerequisitesHeading: 'What your team needs before starting',
    prerequisites: [
      'Active Pronto Xi environment and defined list of source tables required for downstream analytics.',
      'Supported target data warehouse environment (such as Microsoft SQL Server) managed by IT.',
      'Agreed downstream data model and visual refresh plan for Power BI, Cognos, or other BI tools.',
    ],
    faqs: [
      {
        question: 'How does Pronto iQ Livelink protect live Pronto Xi performance?',
        answer:
          'Livelink replicates changes to a separate warehouse so analytical and BI workloads query the replicated database while Pronto Xi continues recording operational transactions.',
      },
      {
        question: 'Can Livelink feed Microsoft Power BI as well as Cognos?',
        answer:
          'Yes. Replicating selected Pronto Xi tables into a warehouse such as Microsoft SQL Server gives Power BI, Cognos, and other analytics platforms a clean, dedicated ERP data source.',
      },
      {
        question: 'Does Livelink automatically build our Power BI dashboards?',
        answer:
          'No. Livelink keeps the replicated warehouse tables current; semantic data models, dashboards, and visual refresh schedules are configured separately for each analytics tool.',
      },
    ],
    relatedSlugs: ['cognos-analytics', 'data-intelligence', 'general-ledger'],
  },
  {
    slug: 'data-intelligence',
    name: 'Data Intelligence',
    category: 'Data and reporting',
    titleTag: 'Data Intelligence for Pronto Xi | Mining Data Views | PSA',
    metaDescription:
      'Build reusable Pronto Xi views for mine-site cost, purchasing and inventory reviews, or start from PSA’s library of mining views. Export to Excel.',
    h1: 'Data Intelligence: build Pronto Xi views around mine-site questions',
    heroSummary:
      'Combine related Pronto Xi tables, calculations, and targeted filters into reusable native working grids, then inspect results live or export a snapshot to Excel.',
    ctaLabel: 'Discuss your data views',
    scene: 'ridges',
    heroTheme: 'dark',
    businessProblemHeading: 'Stop rebuilding the same ad-hoc ERP spreadsheets every period',
    businessProblemBody: [
      'Finance analysts, buyers, and inventory controllers regularly pull the same combinations of Pronto Xi tables to check open orders, stock exceptions, and project transactions, manually re-joining and re-filtering exports in Excel every week.',
      'Pronto Xi Data Intelligence provides a guided wizard to join related ERP tables (via DI Objects), add calculated review fields, save repeatable reporting projects, and export clean snapshots to Excel whenever deeper spreadsheet analysis is needed.',
    ],
    boundaryHeading: 'Scope and system boundary',
    boundaryText:
      'Data Intelligence builds native working data grids and Excel snapshots inside Pronto Xi. For executive visual dashboards and scheduled management packs, use IBM Cognos Analytics; for external enterprise data-warehouse replication, use Pronto iQ Livelink.',
    capabilitiesHeading: 'Build, filter, save, and reuse ERP working views',
    capabilities: [
      {
        title: 'Guided wizard for tailored Pronto Xi grids',
        detail:
          'Select exact fields from Pronto Xi tables, rename column headings, and format output cleanly without writing custom ERP code.',
      },
      {
        title: 'Multi-table joins and calculated review fields',
        detail:
          'Combine related Pronto Xi tables through DI Objects and add calculated fields to derive operational and financial review metrics directly in the view.',
      },
      {
        title: 'Fixed filters and interactive runtime prompts',
        detail:
          'Lock views to relevant record sets or prompt users at runtime for site, period, supplier, or project values across recurring inquiries.',
      },
      {
        title: 'Saved projects shared across team members',
        detail:
          'Save, maintain, export, and import Data Intelligence project definitions so finance and site teams run identical views consistently.',
      },
      {
        title: 'One-click Excel snapshot export',
        detail:
          'Inspect live results inside Pronto Xi’s native grid or export a clean snapshot straight to Microsoft Excel for management packs and reconciliations.',
      },
    ],
    workflowHeading: 'Build reusable working views from real site questions',
    workflowIntro:
      'Bring the recurring spreadsheets your team rebuilds each period so PSA helps convert them into governed Pronto Xi views.',
    workflowSteps: [
      {
        title: 'Identify recurring review questions and source fields',
        detail:
          'Document the exact Pronto Xi tables, calculations, and filter prompts behind your finance, purchasing, and inventory reviews.',
      },
      {
        title: 'Configure DI views or adapt PSA mining views',
        detail:
          'Start from relevant PSA mining views or construct custom DI Objects with joined tables, clean labels, and runtime prompts.',
      },
      {
        title: 'Save, share, and export as needed',
        detail:
          'Deploy saved reporting projects to authorized Pronto Xi users for repeatable in-ERP inspection and clean Excel exports.',
      },
    ],
    prerequisitesHeading: 'What your team needs before starting',
    prerequisites: [
      'Active Pronto Xi environment with Data Intelligence access configured for authorized analysts and operational reviewers.',
      'Sample recurring Excel workbooks or site questions identifying required fields, calculations, and filters.',
    ],
    faqs: [
      {
        question: 'When should we use Data Intelligence versus IBM Cognos Analytics?',
        answer:
          'Use Data Intelligence for repeatable native Pronto Xi working grids, ad-hoc operational inquiries, and clean Excel snapshots. Use IBM Cognos Analytics for interactive visual dashboards, MineOps management reports, and scheduled distribution.',
      },
      {
        question: 'Can a Data Intelligence view be shared with other Pronto Xi users?',
        answer:
          'Yes. Saved reporting projects can be maintained centrally and exported or imported so multiple users run the exact same fields, calculations, and filters.',
      },
      {
        question: 'Can Data Intelligence join multiple Pronto Xi tables in one view?',
        answer:
          'Yes. DI Objects support table joins and calculated fields so related cost, purchasing, and inventory details appear together in a single grid.',
      },
    ],
    relatedSlugs: ['cognos-analytics', 'pronto-iq-livelink', 'global-upload'],
  },
];

export const productMap = new Map(products.map((p) => [p.slug, p]));
