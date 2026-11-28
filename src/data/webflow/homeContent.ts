/**
 * PSA 2.0 Webflow Home Page Content Model
 *
 * Exact copy, metrics, client logos, mining lifecycle stage data, connected
 * solution cards, and section CTA links from live `PSA Website (2.0)`.
 */

export interface ClientLogo {
  name: string;
  src: string;
}

export interface MetricFigure {
  id: string;
  value: string;
  title: string;
  body: string;
  actionLabel: string;
  href: string;
}

export interface MiningStage {
  index: 0 | 1 | 2;
  /** Title lines preserve the exact line break on "Development &\nconstruction". */
  titleLines: string[];
  actionText: string;
  ariaLabel: string;
  description: string;
  href: string;
  fallbackImage: string;
}

export interface SolutionModule {
  id: string;
  icon: 'erp' | 'maintenance' | 'tekton' | 'bi';
  title: string;
  description: string;
  actionLabel: string;
  href: string;
}

export const HERO_CONTENT = {
  title: 'Mining ERP Built for the Way You Operate.',
  body: 'Connect your mine sites, people and operations with technology solutions built for the complexities of mining. From ERP and supply chain management to maintenance, workflow automation and business intelligence, PSA delivers integrated solutions that give you greater visibility, control and efficiency across your entire operation.',
  socBadge: {
    src: '/assets/webflow-home/soc2-badge.png',
    alt: 'SOC 2 — A-LIGN',
  },
  primaryCta: { label: 'Contact us', href: '/contact' },
  secondaryCta: { label: 'Explore mining ERP', href: '/products/mining-suite/pronto-for-mining' },
};

export const CLIENT_LOGOS: ClientLogo[] = [
  { name: 'The Metals Company', src: '/assets/webflow-home/logos/the-metals-company.png' },
  { name: 'Origin Mining Company', src: '/assets/webflow-home/logos/origin-mining-company.png' },
  { name: 'West Red Lake Gold Mines', src: '/assets/webflow-home/logos/west-red-lake-gold-mines.png' },
  { name: 'TRX Gold', src: '/assets/webflow-home/logos/trx-gold.png' },
  { name: 'Golconda Gold', src: '/assets/webflow-home/logos/golconda-gold.png' },
  { name: 'Southern Cross Gold Consolidated', src: '/assets/webflow-home/logos/southern-cross-gold.png' },
  { name: 'Foran', src: '/assets/webflow-home/logos/foran.png' },
  { name: 'Artemis Gold Inc', src: '/assets/webflow-home/logos/artemis-gold.png' },
  { name: 'Predictive Discovery', src: '/assets/webflow-home/logos/predictive-discovery.png' },
  { name: 'Hycroft Mining Corporation', src: '/assets/webflow-home/logos/hycroft-mining.png' },
  { name: 'Bunker Hill Mining', src: '/assets/webflow-home/logos/bunker-hill-mining.png' },
  { name: 'Barrick', src: '/assets/webflow-home/logos/barrick.png' },
  { name: 'Corica', src: '/assets/webflow-home/logos/corica.png' },
  { name: 'Solidus Resources LLC', src: '/assets/webflow-home/logos/solidus-resources.png' },
  { name: 'Khoemacau Copper Mining', src: '/assets/webflow-home/logos/khoemacau-copper.png' },
  { name: 'Moxico Resources', src: '/assets/webflow-home/logos/moxico-resources.png' },
  { name: 'Emiral', src: '/assets/webflow-home/logos/emiral.png' },
  { name: 'Montage Gold', src: '/assets/webflow-home/logos/montage-gold.png' },
  { name: 'Silver Storm Mining', src: '/assets/webflow-home/logos/silver-storm-mining.png' },
  { name: 'H-E Parts International', src: '/assets/webflow-home/logos/he-parts.png' },
  { name: 'MMG', src: '/assets/webflow-home/logos/mmg.png' },
  { name: 'Green Technology Metals', src: '/assets/webflow-home/logos/green-technology-metals.png' },
  { name: 'First Quantum Minerals', src: '/assets/webflow-home/logos/first-quantum.png' },
  { name: 'Frontier Lithium', src: '/assets/webflow-home/logos/frontier-lithium.png' },
  { name: 'NextSource Materials', src: '/assets/webflow-home/logos/nextsource-materials.png' },
  { name: 'Kabanga Nickel', src: '/assets/webflow-home/logos/kabanga-nickel.png' },
  { name: 'Skeena Resources', src: '/assets/webflow-home/logos/skeena-resources.png' },
  { name: 'Syrah Resources', src: '/assets/webflow-home/logos/syrah-resources.png' },
];

export const METRIC_FIGURES: MetricFigure[] = [
  {
    id: 'psa-figure-action-0',
    value: '15+',
    title: 'Years developing mining ERP tools',
    body: 'From planning to implementation, PSA brings 15+ years of industry and enterprise platform experience to help teams modernize their mine site with confidence.',
    actionLabel: 'Explore our implementation approach',
    href: '/products/mining-suite/pronto-for-mining',
  },
  {
    id: 'psa-figure-action-1',
    value: '400+',
    title: 'Mining organizations using Pronto Xi globally',
    body: 'More than 400 mining organizations use Pronto Xi implemented by PSA to automate workflows, strengthen financial control and support better decisions.',
    actionLabel: 'Learn more about Pronto Xi',
    href: '/products/platform/pronto-xi',
  },
  {
    id: 'psa-figure-action-2',
    value: '20+',
    title: 'Purpose-built Pronto Xi modules and enhancements',
    body: 'Tailor your software to your operational needs with PSA enhancements for Pronto Xi, developed around the practical needs of mining teams.',
    actionLabel: 'PSA enhancements',
    href: '/products/mining-suite/pronto-for-mining#features',
  },
];

export const IMPLEMENTATION_CONTENT = {
  title: 'Move Forward Without a Years-Long Implementation.',
  body: 'Implement in less than four months with focused delivery mining-based solutions. Get the visibility and functionality your business needs sooner, while keeping scope, readiness and operational requirements at the centre of the plan.',
  cta: { label: 'Discuss Your Implementation', href: '/contact' },
};

export const MINING_LIFECYCLE_CONTENT = {
  title: 'Supporting every stage of the mining life cycle',
  body: 'From early exploration and capital development to full-scale production, PSA helps mining companies manage the changing demands of their operations through connected technology.',
  stages: [
    {
      index: 0,
      titleLines: ['Exploration'],
      actionText: 'Exploration',
      ariaLabel: 'Explore mining ERP for Exploration',
      description:
        'Control exploration spending with PSA’s Mining Exploration Platform, connecting project costs, purchasing and finance in Pronto Xi Mining Exploration Platform.',
      href: '/solutions/mining-exploration',
      fallbackImage: '/assets/webflow-home/mine0-fallback.webp',
    },
    {
      index: 1,
      titleLines: ['Development &', 'construction'],
      actionText: 'Development & construction',
      ariaLabel: 'Explore ERP for Development and Construction',
      description:
        'Control the cost to finish your mine with PSA’s Pronto for Mining, connecting capital budgets, commitments and forecasts with Pronto Xi for Mining.',
      href: '/solutions/development-and-construction',
      fallbackImage: '/assets/webflow-home/mine1-fallback.webp',
    },
    {
      index: 2,
      titleLines: ['Production'],
      actionText: 'Production',
      ariaLabel: 'Explore ERP for Production',
      description:
        'Keep equipment ready and operating costs under control with PSA’s Pronto Xi tools for maintenance, inventory and finance.',
      href: '/solutions/production',
      fallbackImage: '/assets/webflow-home/mine2-fallback.webp',
    },
  ] satisfies MiningStage[],
};

export const PRONTO_CONTENT = {
  title: 'Connect your mining business with Pronto Xi',
  paragraphs: [
    'Bring finance, purchasing, inventory, projects and maintenance into one ERP platform. PSA implements and configures Pronto Xi around the way your mining business operates, connecting site activity with financial control.',
    'As your needs evolve, PSA’s own applications, automation and mining reporting extend that foundation.',
  ],
  cta: { label: 'Explore Pronto Xi', href: '/products/platform/pronto-xi' },
  image: {
    src: '/assets/webflow-home/pronto-reporting-portal.png',
    alt: 'Pronto Xi reporting portal with financial and operational dashboards',
  },
};

export const SOLUTIONS_CONTENT = {
  title: 'Connected Solutions for the Business of Mining',
  body: 'Every mining operation has its own challenges. PSA combines enterprise software, flexible technology and specialist expertise to connect core business functions and help teams work more efficiently.',
  modules: [
    {
      id: 'psa-module-0',
      icon: 'erp',
      title: 'ERP & Financial Management',
      description:
        'Bring finance, projects, purchasing and operational information together for stronger cost control and reporting.',
      actionLabel: 'Explore Mining ERP',
      href: '/products/mining-suite/pronto-for-mining',
    },
    {
      id: 'psa-module-1',
      icon: 'maintenance',
      title: 'Maintenance & Asset Management',
      description:
        'Support equipment reliability, improve maintenance planning and gain clearer insight into asset costs and performance.',
      actionLabel: 'Explore asset management',
      href: '/products/platform/pronto-xi-erp/enterprise-asset-management',
    },
    {
      id: 'psa-module-2',
      icon: 'tekton',
      title: 'Tekton & Workflow Automation',
      description:
        'Extend enterprise systems with tailored applications, connected workflows and automation.',
      actionLabel: 'Explore Tekton OS',
      href: '/products/approvals-automation/tekton-os',
    },
    {
      id: 'psa-module-3',
      icon: 'bi',
      title: 'Business Intelligence',
      description:
        'Turn financial and operational data into accessible dashboards, timely reporting and actionable insight.',
      actionLabel: 'Explore IBM Cognos Analytics',
      href: '/products/business-intelligence/ibm-cognos-analytics',
    },
  ] satisfies SolutionModule[],
};

export const EXPERTISE_CONTENT = {
  titleLines: ['Expertise That Extends', 'Beyond Go-Live'],
  paragraphs: [
    'Successful technology investments depend on more than the initial implementation. PSA works with mining organizations to support adoption, optimize systems and respond as operational needs evolve.',
    'Whether you are introducing a new platform, improving existing processes or preparing for growth, our team brings practical mining knowledge and technical expertise to help protect the value of your investment.',
  ],
  cta: { label: 'Our Services', href: '/about-us/services' },
};

export const SUPPORT_CONTENT = {
  title: 'Global Support, Aligned To How You Operate',
  body: 'PSA supports organizations across North America and globally, with experience working across regions, time zones, and operational environments. Our approach ensures consistency, responsiveness, and alignment regardless of where operations are based.',
  cta: { label: 'Meet the team', href: '/about-us/our-team' },
  fallbackImage: '/assets/webflow-home/globe-fallback.png',
};

export const CONTACT_CONTENT = {
  title: 'Let’s Solve Your Next\nOperational Challenge.',
  body: 'Whether you are planning an ERP implementation, looking for better financial visibility or exploring ways to automate complex workflows, PSA can help you identify the right next step for your business.',
  cta: { label: 'Talk to a Mining Technology Expert', href: '/contact' },
};
