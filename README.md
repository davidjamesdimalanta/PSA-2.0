# PSA-2.0-gemini

Astro frontend redesign of the Pronto Solutions Alliance (PSA) mining ERP website, pairing Slate Design System color tokens and Lato typography with PSA Studio WebGL scenes and modern web platform primitives.

## Two Navigable IA Editions

Compare both information architectures directly in the browser or via the footer edition switcher:

- **Full-site IA (`/`)**: Complete 22-page architecture covering Home, Mining ERP hub (`/mining-erp`), Pronto Xi ERP platform (`/pronto-xi`), three Mining Stage guides (`/stages/exploration`, `/stages/development`, `/stages/production`), Mining Exploration Platform (`/products/mep`), 13 core module/automation/analytics pages (`/products/*`), Consulting Services (`/services`), and Contact (`/contact`).
- **Core buyer journey (`/journey`)**: Focused 11-page stage-led buyer funnel (`/journey`, `/journey/mining-erp`, `/journey/pronto-xi`, `/journey/exploration`, `/journey/development`, `/journey/production`, `/journey/mep`, `/journey/project-costing`, `/journey/general-ledger`, `/journey/enterprise-asset-management`, `/journey/contact`).

## Local Development

```bash
npm install
npm run dev
```

## Build & Typecheck

```bash
npm run check
npm run build
npm run preview
```
