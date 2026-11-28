/**
 * PSA 2.0 Navigation & Footer Information Architecture
 *
 * Mirrors the exact Webflow Site Header (`Solutions`, `Products`, `Resources`,
 * `About Us`, `Get Pricing`) and Site Footer (`Stages`, `Products`, `Resources`,
 * `Company` + `Socials`) structure, wired to local Astro routes where available.
 */

export interface NavLink {
  label: string;
  href: string;
}

export interface NavColumn {
  title: string;
  links: NavLink[];
}

export interface HeaderDropdownGroup {
  id: 'solutions' | 'products' | 'resources' | 'about-us';
  label: string;
  layout: 'solutions' | 'mega' | 'compact';
  columns?: NavColumn[];
  links?: NavLink[];
}

export const HEADER_NAV_GROUPS: HeaderDropdownGroup[] = [
  {
    id: 'solutions',
    label: 'Solutions',
    layout: 'solutions',
    columns: [
      {
        title: 'By Stage',
        links: [
          { label: 'Exploration', href: '/stages/exploration' },
          { label: 'Development & Construction', href: '/stages/development' },
          { label: 'Production', href: '/stages/production' },
        ],
      },
    ],
  },
  {
    id: 'products',
    label: 'Products',
    layout: 'mega',
    columns: [
      {
        title: 'Platform',
        links: [
          { label: 'Pronto Xi ERP', href: '/pronto-xi' },
          { label: 'PSA Cloud', href: '/services' },
        ],
      },
      {
        title: 'Mining Suite',
        links: [
          { label: 'Mining Exploration Platform', href: '/products/mep' },
          { label: 'Mining ERP', href: '/mining-erp' },
        ],
      },
      {
        title: 'Approvals & Automation',
        links: [
          { label: 'Tekton OS', href: '/products/tekton-os' },
          { label: 'AP Automation (PSA Air)', href: '/products/ap-automation' },
          { label: 'Requisition Approval (RAPS)', href: '/products/raps' },
          { label: 'Document Register', href: '/products/document-register' },
          { label: 'Global Upload', href: '/products/global-upload' },
          { label: 'Rotables', href: '/products/rotables' },
        ],
      },
      {
        title: 'Business Intelligence',
        links: [
          { label: 'IBM Cognos Analytics', href: '/products/cognos-analytics' },
          { label: 'Pronto iQ Livelink', href: '/products/pronto-iq-livelink' },
          { label: 'Data Intelligence', href: '/products/data-intelligence' },
        ],
      },
    ],
  },
  {
    id: 'resources',
    label: 'Resources',
    layout: 'compact',
    links: [
      { label: 'All resources', href: 'https://www.psainc.ca/resources' },
      { label: 'Blog', href: 'https://www.psainc.ca/resources?type=article#resources' },
      { label: 'Webinars', href: 'https://www.psainc.ca/resources?type=webinar#resources' },
    ],
  },
  {
    id: 'about-us',
    label: 'About Us',
    layout: 'compact',
    links: [
      { label: 'Our Team', href: 'https://www.psainc.ca/about-psa' },
      { label: 'Services', href: '/services' },
      { label: 'PSA Cloud', href: '/services' },
    ],
  },
];

export const HEADER_CTA: NavLink = {
  label: 'Get Pricing',
  href: '/contact',
};

export interface FooterGroupItem {
  label: string;
  href?: string;
}

export interface FooterGroup {
  title: string;
  items: FooterGroupItem[];
  socials?: {
    title: string;
    items: NavLink[];
  };
}

export const FOOTER_GROUPS: FooterGroup[] = [
  {
    title: 'Stages',
    items: [
      { label: 'Exploration', href: '/stages/exploration' },
      { label: 'Development & Construction', href: '/stages/development' },
      { label: 'Production', href: '/stages/production' },
    ],
  },
  {
    title: 'Products',
    items: [
      { label: 'Pronto Xi ERP', href: '/pronto-xi' },
      { label: 'PSA Cloud', href: '/services' },
      { label: 'Mining Exploration Platform', href: '/products/mep' },
      { label: 'Pronto for Mining', href: '/mining-erp' },
      { label: 'General Ledger', href: '/products/general-ledger' },
      { label: 'Supply Chain', href: '/products/supply-chain' },
      { label: 'Enterprise Asset Management', href: '/products/enterprise-asset-management' },
      { label: 'Project Costing', href: '/products/project-costing' },
      { label: 'Tekton OS', href: '/products/tekton-os' },
      { label: 'AP Automation', href: '/products/ap-automation' },
      { label: 'Requisition Management (RAPS)', href: '/products/raps' },
      { label: 'Document Register', href: '/products/document-register' },
      { label: 'Global Upload', href: '/products/global-upload' },
      { label: 'Rotables', href: '/products/rotables' },
      { label: 'IBM Cognos Analytics', href: '/products/cognos-analytics' },
      { label: 'Pronto iQ Livelink', href: '/products/pronto-iq-livelink' },
      { label: 'Data Intelligence', href: '/products/data-intelligence' },
    ],
  },
  {
    title: 'Resources',
    items: [
      { label: 'Blogs', href: 'https://www.psainc.ca/resources?type=article#resources' },
      { label: 'Webinars', href: 'https://www.psainc.ca/resources?type=webinar#resources' },
    ],
  },
  {
    title: 'Company',
    items: [
      { label: 'About us', href: 'https://www.psainc.ca/about-psa' },
      { label: 'Services', href: '/services' },
      { label: 'Pricing', href: '/contact' },
      // Webflow renders Safety as plain text inside the Company group.
      { label: 'Safety' },
      { label: 'Contact', href: '/contact' },
    ],
    socials: {
      title: 'Socials',
      items: [
        { label: '1 (888) 501 6055', href: 'tel:+18885016055' },
        { label: 'Our LinkedIn', href: 'https://www.linkedin.com/company/699607' },
      ],
    },
  },
];
