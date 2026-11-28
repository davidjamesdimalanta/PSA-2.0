/**
 * PSA 2.0 Navigation & Footer Information Architecture
 *
 * Mirrors the exact Webflow Site Header (`Solutions`, `Products`, `Resources`,
 * `About Us`, `Get Pricing`) and Site Footer (`Stages`, `Products`, `Resources`,
 * `Company` + `Socials`) structure, wired to the exact published Webflow 2.0 routes.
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
          { label: 'Exploration', href: '/solutions/mining-exploration' },
          { label: 'Development & Construction', href: '/solutions/development-and-construction' },
          { label: 'Production', href: '/solutions/production' },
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
          { label: 'Pronto Xi ERP', href: '/products/platform/pronto-xi' },
          { label: 'PSA Cloud', href: '/about-us/psa-cloud' },
        ],
      },
      {
        title: 'Mining Suite',
        links: [
          { label: 'Mining Exploration Platform', href: '/products/mining-suite/mining-exploration-platform' },
          { label: 'Mining ERP', href: '/products/mining-suite/pronto-for-mining' },
        ],
      },
      {
        title: 'Approvals & Automation',
        links: [
          { label: 'Tekton OS', href: '/products/approvals-automation/tekton-os' },
          { label: 'AP Automation (PSA Air)', href: '/products/approvals-automation/ap-automation' },
          { label: 'Requisition Approval (RAPS)', href: '/products/approvals-automation/requisition-approval' },
          { label: 'Document Register', href: '/products/approvals-automation/document-register' },
          { label: 'Global Upload', href: '/products/approvals-automation/global-upload' },
          { label: 'Rotables', href: '/products/approvals-automation/rotables' },
        ],
      },
      {
        title: 'Business Intelligence',
        links: [
          { label: 'IBM Cognos Analytics', href: '/products/business-intelligence/ibm-cognos-analytics' },
          { label: 'Pronto iQ Livelink', href: '/products/business-intelligence/pronto-iq-livelink' },
          { label: 'Data Intelligence', href: '/products/business-intelligence/data-intelligence' },
        ],
      },
    ],
  },
  {
    id: 'resources',
    label: 'Resources',
    layout: 'compact',
    links: [
      { label: 'All resources', href: '/resources' },
      { label: 'Blog', href: '/resources?type=article#resources' },
      { label: 'Webinars', href: '/resources?type=webinar#resources' },
    ],
  },
  {
    id: 'about-us',
    label: 'About Us',
    layout: 'compact',
    links: [
      { label: 'Our Team', href: '/about-us/our-team' },
      { label: 'Services', href: '/about-us/services' },
      { label: 'PSA Cloud', href: '/about-us/psa-cloud' },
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
      { label: 'Exploration', href: '/solutions/mining-exploration' },
      { label: 'Development & Construction', href: '/solutions/development-and-construction' },
      { label: 'Production', href: '/solutions/production' },
    ],
  },
  {
    title: 'Products',
    items: [
      { label: 'Pronto Xi ERP', href: '/products/platform/pronto-xi' },
      { label: 'PSA Cloud', href: '/about-us/psa-cloud' },
      { label: 'Mining Exploration Platform', href: '/products/mining-suite/mining-exploration-platform' },
      { label: 'Pronto for Mining', href: '/products/mining-suite/pronto-for-mining' },
      { label: 'General Ledger', href: '/products/platform/pronto-xi-erp/general-ledger' },
      { label: 'Supply Chain', href: '/products/platform/pronto-xi-erp/supply-chain' },
      { label: 'Enterprise Asset Management', href: '/products/platform/pronto-xi-erp/enterprise-asset-management' },
      { label: 'Project Costing', href: '/products/platform/pronto-xi-erp/project-costing' },
      { label: 'Tekton OS', href: '/products/approvals-automation/tekton-os' },
      { label: 'AP Automation', href: '/products/approvals-automation/ap-automation' },
      { label: 'Requisition Management (RAPS)', href: '/products/approvals-automation/requisition-approval' },
      { label: 'Document Register', href: '/products/approvals-automation/document-register' },
      { label: 'Global Upload', href: '/products/approvals-automation/global-upload' },
      { label: 'Rotables', href: '/products/approvals-automation/rotables' },
      { label: 'IBM Cognos Analytics', href: '/products/business-intelligence/ibm-cognos-analytics' },
      { label: 'Pronto iQ Livelink', href: '/products/business-intelligence/pronto-iq-livelink' },
      { label: 'Data Intelligence', href: '/products/business-intelligence/data-intelligence' },
    ],
  },
  {
    title: 'Resources',
    items: [
      { label: 'Blogs', href: '/resources?type=article#resources' },
      { label: 'Webinars', href: '/resources?type=webinar#resources' },
    ],
  },
  {
    title: 'Company',
    items: [
      { label: 'About us', href: '/about-us/our-team' },
      { label: 'Services', href: '/about-us/services' },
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
