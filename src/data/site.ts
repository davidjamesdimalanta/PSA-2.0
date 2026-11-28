export type SiteEdition = 'full' | 'journey';

export const company = {
  name: 'PSA',
  legalName: 'Pronto Solutions Alliance Inc.',
  phone: '1 (888) 501 6055',
  phoneHref: 'tel:+18885016055',
  email: 'info@psainc.ca',
  linkedIn: 'https://www.linkedin.com/company/699607',
  privacyUrl: 'https://www.psainc.ca/privacy-policy',
  copyright: '© 2026 Pronto Solutions Alliance Inc.',
  footerSummary:
    'PSA implements and extends Pronto Xi ERP for mining companies across Canada, the United States, and international operations.',
} as const;

export const offices = [
  { city: 'Toronto', street: '197 Yonge Street', locality: 'Unit 201, Toronto, ON M5B 0C1' },
  { city: 'Vancouver', street: '885 West Georgia Street', locality: '20th Floor, Vancouver, BC V6C 3E8' },
  { city: 'Charlotte', street: '15720 Brixham Hill Avenue #300', locality: 'Charlotte, NC 28277' },
  { city: 'Reno', street: '1 East Liberty', locality: 'Suite 600, Reno, NV 89501' },
  { city: 'Phoenix', street: '2390 East Camelback Road', locality: 'Suite 130, Phoenix, AZ 85016' },
  { city: 'Minneapolis', street: '80 South 8th Street, Suite 900', locality: 'Minneapolis, MN 55402' },
  { city: 'Whitby', street: '310 Centre St S', locality: 'Whitby, ON L1N 4V9' },
] as const;

export const customerNames = [
  'The Metals Company',
  'Origin Mining Company',
  'West Red Lake Gold Mines',
  'TRX Gold',
  'Golconda Gold',
  'Southern Cross Gold Consolidated',
  'Foran',
  'Artemis Gold Inc',
  'Predictive Discovery',
  'Hycroft Mining Corporation',
  'Bunker Hill Mining',
  'Barrick',
  'Corica',
  'Solidus Resources LLC',
  'Khoemacau Copper Mining',
  'Moxico Resources',
  'Emiral',
  'Montage Gold',
  'Silver Storm Mining',
  'H-E Parts International',
  'MMG',
  'Green Technology Metals',
  'First Quantum Minerals',
  'Frontier Lithium',
  'NextSource Materials',
  'Kabanga Nickel',
  'Skeena Resources',
  'Syrah Resources',
] as const;

export interface NavItem {
  label: string;
  href: string;
  description?: string;
}

export interface NavGroup {
  title: string;
  items: NavItem[];
}

export interface TopNavEntry {
  id: string;
  label: string;
  href?: string;
  columns?: number;
  groups?: NavGroup[];
}

export const fullEditionNav: TopNavEntry[] = [
  {
    id: 'mining-stages',
    label: 'Mining stages',
    columns: 1,
    groups: [
      {
        title: 'By stage of mining',
        items: [
          {
            label: 'ERP for mining exploration',
            href: '/stages/exploration',
            description: 'Property costs, purchase commitments, and MEP starting fit',
          },
          {
            label: 'Development and construction',
            href: '/stages/development',
            description: 'Capital WBS, Cost to Complete, EAC, and readiness for handover',
          },
          {
            label: 'Production operations',
            href: '/stages/production',
            description: 'Maintenance, stores, purchasing, and corporate finance in one ledger',
          },
        ],
      },
    ],
  },
  {
    id: 'products',
    label: 'Products',
    columns: 3,
    groups: [
      {
        title: 'Mining suite',
        items: [
          {
            label: 'Mining ERP',
            href: '/mining-erp',
            description: 'PSA mining ERP built on Pronto Xi',
          },
          {
            label: 'Pronto Xi ERP',
            href: '/pronto-xi',
            description: 'Core ERP platform and deployment architecture',
          },
          {
            label: 'Mining Exploration Platform (MEP)',
            href: '/products/mep',
            description: 'Preconfigured cloud ERP for exploration teams',
          },
          {
            label: 'ERP for mining exploration',
            href: '/stages/exploration',
            description: 'Stage requirements and financial controls',
          },
        ],
      },
      {
        title: 'Core ERP modules',
        items: [
          {
            label: 'General Ledger',
            href: '/products/general-ledger',
            description: 'Multi-entity accounting, physicals, and audit trails',
          },
          {
            label: 'Project Costing',
            href: '/products/project-costing',
            description: 'Budgets, commitments, forecasts, and capital assets',
          },
          {
            label: 'Supply Chain',
            href: '/products/supply-chain',
            description: 'Purchasing, multi-site inventory, and payables',
          },
          {
            label: 'Enterprise Asset Management',
            href: '/products/enterprise-asset-management',
            description: 'Equipment hierarchies, PM schedules, and work orders',
          },
          {
            label: 'Rotables management',
            href: '/products/rotables',
            description: 'Serialized changeout and repair-cycle tracking',
          },
          {
            label: 'Global Upload',
            href: '/products/global-upload',
            description: 'Validated Excel bulk data imports and updates',
          },
        ],
      },
      {
        title: 'Approvals, automation and data',
        items: [
          {
            label: 'Tekton OS',
            href: '/products/tekton-os',
            description: 'Governed approvals and workflows above the ERP',
          },
          {
            label: 'Requisition Approval (RAPS)',
            href: '/products/raps',
            description: 'Delegated purchase approvals before PO creation',
          },
          {
            label: 'AP Automation (PSA Air)',
            href: '/products/ap-automation',
            description: 'OCR invoice capture, coding, and exception workflows',
          },
          {
            label: 'Document Register',
            href: '/products/document-register',
            description: 'Supporting records, payment packs, and work packets',
          },
          {
            label: 'IBM Cognos Analytics',
            href: '/products/cognos-analytics',
            description: 'MineOps management reports and operational dashboards',
          },
          {
            label: 'Pronto iQ Livelink',
            href: '/products/pronto-iq-livelink',
            description: 'Change data capture replication to your warehouse',
          },
          {
            label: 'Data Intelligence',
            href: '/products/data-intelligence',
            description: 'Reusable Pronto Xi working views and Excel exports',
          },
        ],
      },
    ],
  },
  {
    id: 'mining-erp',
    label: 'Mining ERP',
    href: '/mining-erp',
  },
  {
    id: 'services',
    label: 'Services',
    href: '/services',
  },
  {
    id: 'contact',
    label: 'Contact',
    href: '/contact',
  },
];

export const journeyEditionNav: TopNavEntry[] = [
  {
    id: 'journey-stages',
    label: 'Mining stages',
    columns: 1,
    groups: [
      {
        title: 'Choose your mine stage',
        items: [
          {
            label: 'Exploration',
            href: '/journey/exploration',
            description: 'Drill program spend, commitments, and MEP fit',
          },
          {
            label: 'Development and construction',
            href: '/journey/development',
            description: 'Capital WBS, Cost to Complete, EAC, and handover',
          },
          {
            label: 'Production',
            href: '/journey/production',
            description: 'Fleet maintenance, stores, purchasing, and corporate close',
          },
        ],
      },
    ],
  },
  {
    id: 'journey-mining-erp',
    label: 'Mining ERP',
    href: '/journey/mining-erp',
  },
  {
    id: 'journey-modules',
    label: 'Core solutions',
    columns: 1,
    groups: [
      {
        title: 'Foundations and core modules',
        items: [
          {
            label: 'Mining Exploration Platform (MEP)',
            href: '/journey/mep',
            description: 'Preconfigured cloud ERP, 4-month go-live',
          },
          {
            label: 'Project Costing',
            href: '/journey/project-costing',
            description: 'Capital budgets, commitments, and forecasts',
          },
          {
            label: 'General Ledger',
            href: '/journey/general-ledger',
            description: 'Multi-entity accounting and cost per tonne',
          },
          {
            label: 'Enterprise Asset Management',
            href: '/journey/enterprise-asset-management',
            description: 'Mobile fleet and plant maintenance in core ERP',
          },
        ],
      },
    ],
  },
  {
    id: 'journey-pronto',
    label: 'Pronto Xi',
    href: '/journey/pronto-xi',
  },
];

/** Map canonical paths cleanly between Full-Site IA and Core Journey Edition */
const journeyRouteMap: Record<string, string> = {
  '/': '/journey',
  '/mining-erp': '/journey/mining-erp',
  '/pronto-xi': '/journey/pronto-xi',
  '/stages/exploration': '/journey/exploration',
  '/stages/development': '/journey/development',
  '/stages/production': '/journey/production',
  '/products/mep': '/journey/mep',
  '/products/project-costing': '/journey/project-costing',
  '/products/general-ledger': '/journey/general-ledger',
  '/products/enterprise-asset-management': '/journey/enterprise-asset-management',
  '/contact': '/journey/contact',
};

const fullRouteMap: Record<string, string> = Object.fromEntries(
  Object.entries(journeyRouteMap).map(([fullPath, journeyPath]) => [journeyPath, fullPath]),
);

export function resolveEditionHref(canonicalPath: string, edition: SiteEdition): string {
  if (edition === 'full') return canonicalPath;
  return journeyRouteMap[canonicalPath] ?? canonicalPath;
}

export function counterpartEditionHref(currentPathname: string, currentEdition: SiteEdition): string {
  const normalized = currentPathname === '/' ? '/' : currentPathname.replace(/\/+$/, '');
  if (currentEdition === 'full') {
    return journeyRouteMap[normalized] ?? '/journey';
  }
  return fullRouteMap[normalized] ?? '/';
}
