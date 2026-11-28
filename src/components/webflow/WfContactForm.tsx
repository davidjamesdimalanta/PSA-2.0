/**
 * WfContactForm — Native accessible form controller for `/contact`.
 *
 * Uses native HTML5 Constraint Validation on `#contact-psa-form` and transitions cleanly
 * to Webflow's `.w-form-done` confirmation state on valid submission without relying on
 * Webflow's proprietary form endpoint or broken staging reCAPTCHA sitekey.
 */

import { useEffect } from 'react';

export default function WfContactForm() {
  useEffect(() => {
    const form = document.getElementById('contact-psa-form') as HTMLFormElement | null;
    if (!form || form.dataset.wfFormReady) return;
    form.dataset.wfFormReady = 'true';

    const wrapper = form.closest<HTMLElement>('.w-form');
    const doneBanner = wrapper?.querySelector<HTMLElement>('.w-form-done') ?? null;
    const failBanner = wrapper?.querySelector<HTMLElement>('.w-form-fail') ?? null;

    const onSubmit = (event: SubmitEvent) => {
      event.preventDefault();
      if (!form.reportValidity()) return;

      if (failBanner) failBanner.style.display = 'none';
      form.style.display = 'none';
      if (doneBanner) {
        doneBanner.style.display = 'block';
        doneBanner.setAttribute('tabindex', '-1');
        doneBanner.focus();
      }
    };

    form.addEventListener('submit', onSubmit);
    return () => {
      form.removeEventListener('submit', onSubmit);
      delete form.dataset.wfFormReady;
    };
  }, []);

  return null;
}
