/**
 * WfHeader — Accessible PSA 2.0 site header matching Webflow's Radix
 * `HeaderNavigation` component 1:1.
 *
 * Desktop (> 991px):
 *   - 4 dropdown triggers (`Solutions`, `Products` 4-column mega-menu,
 *     `Resources`, `About Us`) with mutually exclusive open state, dimmed
 *     page backdrop, click-outside close, and Escape-to-close with focus return.
 *   - Primary `Get Pricing` button on the right.
 *
 * Mobile / Tablet (<= 991px):
 *   - Hamburger toggle opens a slide-down drawer (`max-height: calc(100dvh - 90px)`)
 *     with native `<details>` accordions and body scroll lock while open.
 */

import { useEffect, useId, useRef, useState } from 'react';
import {
  HEADER_CTA,
  HEADER_NAV_GROUPS,
  type HeaderDropdownGroup,
} from '../../data/webflow/navigation';

function HeaderBrandLogo() {
  return (
    <svg
      aria-hidden="true"
      focusable="false"
      width="100%"
      height="100%"
      viewBox="0 0 141 39"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
    >
      <g clipPath="url(#wf_header_clip)">
        <path
          d="M42.35 19.2003C42.35 19.8436 42.1803 20.4916 41.836 21.0647L32.6165 36.4717H32.6138L32.611 36.4745C32.4928 36.5776 29.0623 39.4528 26.2022 34.672L21.1747 26.2703L25.4051 19.201H42.35V19.2003Z"
          fill="#00CAF8"
        />
        <path
          d="M32.6117 36.4738L32.519 36.6332C31.8634 37.7286 30.68 38.4 29.4025 38.4H12.9461C11.6707 38.4 10.4873 37.7286 9.83176 36.6332C9.83176 36.6332 0.858312 21.6385 0.514025 21.0647C0.169738 20.4909 0 19.8429 0 19.2003H16.945L18.0355 21.0214L18.0843 21.1039L26.2029 34.672C29.0623 39.4528 32.4935 36.5776 32.6117 36.4745V36.4738Z"
          fill="url(#wf_header_grad0)"
        />
        <path
          d="M0 19.2003C0 18.5571 0.169738 17.9091 0.514025 17.336L9.73349 1.92897H9.73624L9.73899 1.92622C9.85718 1.82314 13.2877 -1.0521 16.1478 3.72874L21.1754 12.1304L16.945 19.1997H0V19.2003Z"
          fill="#00CAF8"
        />
        <path
          d="M9.73899 1.92622L9.83176 1.76679C10.4873 0.671394 11.67 0 12.9482 0H29.4046C30.68 0 31.8634 0.671394 32.519 1.76679C33.1745 2.86218 41.836 17.336 41.836 17.336C42.1803 17.9098 42.35 18.5578 42.35 19.2003L25.4051 19.2003L24.3145 17.3793L24.2657 17.2968L16.1471 3.72874C13.2877 -1.0521 9.8565 1.82314 9.7383 1.92622L9.73899 1.92622Z"
          fill="url(#wf_header_grad1)"
        />
      </g>
      <path
        d="M105.437 11.8615C102.009 10.0269 98.5804 9.08819 95.1968 9.08819C93.0597 9.08819 91.5905 9.34419 90.7001 9.85619C89.8096 10.3682 89.3644 11.1789 89.3644 12.2882C89.3644 13.1842 89.7206 13.9095 90.4774 14.4642C91.1898 15.0189 92.1693 15.4455 93.3268 15.7015C94.4844 16.0002 95.8201 16.2562 97.2448 16.4695C98.6694 16.7255 100.139 17.0242 101.563 17.4082C102.988 17.7922 104.279 18.2615 105.437 18.8589C106.594 19.4562 107.574 20.3095 108.331 21.4615C109.043 22.6562 109.444 24.0642 109.444 25.6855C109.444 28.7575 108.242 31.1042 105.926 32.7255C103.567 34.3895 100.183 35.2002 95.82 35.2002C89.7206 35.2002 84.8677 33.9629 81.2614 31.4029L83.8437 26.0695C85.4465 27.0935 87.2719 27.8615 89.4089 28.3735C91.5014 28.9282 93.5494 29.1842 95.5084 29.1842C97.7345 29.1842 99.2928 28.9282 100.272 28.3735C101.207 27.8615 101.697 27.0082 101.697 25.8989C101.697 25.0455 101.341 24.3629 100.628 23.8509C99.916 23.3389 98.9811 22.9549 97.8235 22.6989C96.666 22.4429 95.4194 22.2295 94.0392 22.0162C92.659 21.8029 91.2788 21.5042 89.8987 21.1202C88.474 20.7789 87.2274 20.3095 86.0698 19.7122C84.9122 19.1149 84.0218 18.2189 83.3094 17.0242C82.5971 15.8295 82.2409 14.4215 82.2409 12.7149C82.2409 9.7282 83.2649 7.38153 85.402 5.71753C87.4945 4.05353 90.6555 3.2002 94.9296 3.2002C97.7345 3.2002 100.139 3.49886 102.142 4.05353C104.146 4.65086 106.149 5.50419 108.108 6.69886L105.437 11.8615Z"
        fill="#151719"
      />
      <path d="M119.952 34.7736H133.709L131.457 29.0562H122L119.952 34.7736Z" fill="#151719" />
      <path
        fillRule="evenodd"
        clipRule="evenodd"
        d="M131.171 28.3309L133.709 34.7736H140.832L128.411 3.62689H119.818L108.02 34.7736H115.143L117.414 28.3309L119.462 22.6136L123.825 10.4962H124.137L128.9 22.6136L131.171 28.3309Z"
        fill="#151719"
      />
      <path
        fillRule="evenodd"
        clipRule="evenodd"
        d="M68.9087 3.62689C72.8266 3.62689 75.8541 4.56556 77.9911 6.35756C80.1282 8.14956 81.1967 10.7096 81.1967 14.0376C81.1967 17.3656 80.0837 19.9682 77.9021 21.7602C75.7205 23.5522 72.604 24.4482 68.5971 24.4482H61.4736V34.7736H54.3501V26.9869L61.4736 18.8162H68.5525C70.2889 18.8162 71.6245 18.4322 72.604 17.5789C73.5835 16.7256 74.0732 15.5736 74.0732 14.0376C74.0732 12.5016 73.5835 11.3496 72.604 10.4962C71.6245 9.68556 70.2889 9.25889 68.5525 9.25889H61.4736V14.0376H54.3501V3.62689H68.9087Z"
        fill="#151719"
      />
      <defs>
        <linearGradient id="wf_header_grad0" x1="24.9804" y1="42.1315" x2="6.5387" y2="14.7899" gradientUnits="userSpaceOnUse">
          <stop stopColor="#5035C4" />
          <stop offset="1" stopColor="#00CAF8" />
        </linearGradient>
        <linearGradient id="wf_header_grad1" x1="19.3708" y1="-3.54114" x2="32.7471" y2="23.8843" gradientUnits="userSpaceOnUse">
          <stop stopColor="#5035C4" />
          <stop offset="1" stopColor="#00CAF8" />
        </linearGradient>
        <clipPath id="wf_header_clip">
          <rect width="42.35" height="38.4" fill="white" />
        </clipPath>
      </defs>
    </svg>
  );
}

function ChevronIcon() {
  return (
    <span aria-hidden="true" className="site-nav-chevron">
      <svg width="12" height="12" viewBox="0 0 12 12" fill="none" style={{ display: 'block' }}>
        <path
          d="M3.165 4.665C3.27047 4.55966 3.41344 4.50049 3.5625 4.50049C3.71156 4.50049 3.85453 4.55966 3.96 4.665L6 6.705L8.04 4.665C8.0915 4.60973 8.1536 4.56541 8.2226 4.53466C8.2916 4.50392 8.36608 4.48739 8.44161 4.48606C8.51714 4.48472 8.59216 4.49862 8.6622 4.52691C8.73224 4.5552 8.79586 4.59731 8.84928 4.65072C8.90269 4.70413 8.9448 4.76776 8.97309 4.8378C9.00138 4.90784 9.01528 4.98286 9.01394 5.05839C9.01261 5.13392 8.99608 5.2084 8.96534 5.2774C8.93459 5.3464 8.89026 5.4085 8.835 5.46L6.3975 7.8975C6.29203 8.00284 6.14906 8.062 6 8.062C5.85094 8.062 5.70797 8.00284 5.6025 7.8975L3.165 5.46C3.05966 5.35453 3.00049 5.21156 3.00049 5.0625C3.00049 4.91344 3.05966 4.77047 3.165 4.665Z"
          fill="#5E5E5F"
        />
      </svg>
    </span>
  );
}

function DesktopPanel({ group, onNavigate }: { group: HeaderDropdownGroup; onNavigate: () => void }) {
  if (group.layout === 'compact' && group.links) {
    return (
      <div className="site-nav-panel site-nav-panel--compact">
        {group.links.map((link) => (
          <a
            key={link.label}
            href={link.href}
            className="site-nav-link"
            rel={link.href.startsWith('http') ? 'noopener noreferrer' : undefined}
            onClick={onNavigate}
          >
            {link.label}
          </a>
        ))}
      </div>
    );
  }

  return (
    <div
      className={
        group.layout === 'mega'
          ? 'site-nav-panel site-nav-panel--mega'
          : 'site-nav-panel site-nav-panel--solutions'
      }
    >
      {group.columns?.map((column) => (
        <div key={column.title} className="site-nav-column">
          <p className="site-nav-group-title">{column.title}</p>
          {column.links.map((link) => (
            <a
              key={link.label}
              href={link.href}
              className="site-nav-menu-link"
              rel={link.href.startsWith('http') ? 'noopener noreferrer' : undefined}
              onClick={onNavigate}
            >
              {link.label}
            </a>
          ))}
        </div>
      ))}
    </div>
  );
}

export default function WfHeader() {
  const [openMenu, setOpenMenu] = useState<HeaderDropdownGroup['id'] | null>(null);
  const [mobileOpen, setMobileOpen] = useState(false);
  const headerRef = useRef<HTMLElement>(null);
  const triggerRefs = useRef<Record<string, HTMLButtonElement | null>>({});
  const burgerRef = useRef<HTMLButtonElement>(null);
  const mobileDrawerId = useId();

  const hasOverlay = openMenu !== null || mobileOpen;

  // Lock body scroll only while the mobile navigation drawer is open.
  useEffect(() => {
    if (!mobileOpen) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = prev;
    };
  }, [mobileOpen]);

  // Dismiss desktop menus or mobile drawer on Escape / outside pointerdown.
  useEffect(() => {
    if (!hasOverlay) return;

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key !== 'Escape') return;
      if (openMenu) {
        const trigger = triggerRefs.current[openMenu];
        setOpenMenu(null);
        trigger?.focus();
      } else if (mobileOpen) {
        setMobileOpen(false);
        burgerRef.current?.focus();
      }
    };

    const handlePointerDown = (event: PointerEvent) => {
      if (headerRef.current && !headerRef.current.contains(event.target as Node)) {
        setOpenMenu(null);
        setMobileOpen(false);
      }
    };

    document.addEventListener('keydown', handleKeyDown);
    document.addEventListener('pointerdown', handlePointerDown);
    return () => {
      document.removeEventListener('keydown', handleKeyDown);
      document.removeEventListener('pointerdown', handlePointerDown);
    };
  }, [hasOverlay, openMenu, mobileOpen]);

  const closeAll = () => {
    setOpenMenu(null);
    setMobileOpen(false);
  };

  return (
    <header ref={headerRef} data-psa-header="2.0" className="site-header">
      <nav aria-label="Main navigation" className="site-nav-inner">
        <a href="/" aria-label="PSA home" aria-current="page" className="site-nav-logo">
          <HeaderBrandLogo />
        </a>

        <ul className="site-nav-desktop">
          {HEADER_NAV_GROUPS.map((group) => {
            const isOpen = openMenu === group.id;
            return (
              <li
                key={group.id}
                className={
                  group.layout === 'mega'
                    ? 'site-nav-desktop-item site-nav-desktop-item--mega'
                    : 'site-nav-desktop-item'
                }
              >
                <button
                  ref={(node) => {
                    triggerRefs.current[group.id] = node;
                  }}
                  type="button"
                  aria-expanded={isOpen}
                  className="site-nav-trigger"
                  onClick={() => setOpenMenu((prev) => (prev === group.id ? null : group.id))}
                >
                  <span>{group.label}</span>
                  <ChevronIcon />
                </button>
                {isOpen && <DesktopPanel group={group} onNavigate={closeAll} />}
              </li>
            );
          })}
        </ul>

        <div className="site-nav-cta-wrap">
          <a href={HEADER_CTA.href} className="site-nav-cta">
            {HEADER_CTA.label}
          </a>
        </div>

        <button
          ref={burgerRef}
          type="button"
          className="site-nav-burger"
          aria-label={mobileOpen ? 'Close navigation' : 'Open navigation'}
          aria-expanded={mobileOpen}
          aria-controls={mobileDrawerId}
          onClick={() => setMobileOpen((prev) => !prev)}
        >
          <span className="slate-icon-24" aria-hidden="true">
            {mobileOpen ? (
              <svg width="24" height="24" viewBox="0 0 24 24" fill="none">
                <path
                  d="M6 6L18 18M18 6L6 18"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                />
              </svg>
            ) : (
              <svg width="24" height="24" viewBox="0 0 24 24" fill="none">
                <path
                  d="M19 16.9673C19.5523 16.9673 20 17.4151 20 17.9673C19.9999 18.5196 19.5522 18.9673 19 18.9673H5C4.44776 18.9673 4.00008 18.5196 4 17.9673C4 17.4151 4.44772 16.9673 5 16.9673H19ZM19 10.9996C19.5521 10.9996 19.9998 11.4475 20 11.9996C20 12.5519 19.5523 12.9996 19 12.9996H5C4.44772 12.9996 4 12.5519 4 11.9996C4.00023 11.4475 4.44785 10.9996 5 10.9996H19ZM19 5.03278C19.5523 5.03278 20 5.48049 20 6.03278C20 6.58506 19.5523 7.03278 19 7.03278H5C4.44772 7.03278 4 6.58506 4 6.03278C4 5.48049 4.44772 5.03278 5 5.03278H19Z"
                  fill="currentColor"
                />
              </svg>
            )}
          </span>
        </button>
      </nav>

      {mobileOpen && (
        <div id={mobileDrawerId} className="site-nav-mobile-drawer">
          {HEADER_NAV_GROUPS.map((group) => (
            <details key={group.id} name="psa-mobile-nav" className="site-nav-mobile-group">
              <summary className="site-nav-mobile-summary">
                <span>{group.label}</span>
                <ChevronIcon />
              </summary>
              <div className="site-nav-mobile-panel">
                {group.columns?.map((column) => (
                  <div key={column.title} className="site-nav-column">
                    <p className="site-nav-group-title">{column.title}</p>
                    {column.links.map((link) => (
                      <a
                        key={link.label}
                        href={link.href}
                        className="site-nav-menu-link"
                        onClick={closeAll}
                      >
                        {link.label}
                      </a>
                    ))}
                  </div>
                ))}
                {group.links?.map((link) => (
                  <a
                    key={link.label}
                    href={link.href}
                    className="site-nav-link"
                    onClick={closeAll}
                  >
                    {link.label}
                  </a>
                ))}
              </div>
            </details>
          ))}

          <div className="site-nav-mobile-cta">
            <a href={HEADER_CTA.href} className="site-nav-cta" onClick={closeAll}>
              {HEADER_CTA.label}
            </a>
          </div>
        </div>
      )}

      {hasOverlay && (
        <div aria-hidden="true" className="site-nav-backdrop" onClick={closeAll} />
      )}
      <div aria-hidden="true" className="outline-center-bottom" />
    </header>
  );
}
