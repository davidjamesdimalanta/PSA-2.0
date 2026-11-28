/**
 * WfWebinarAction — Live webinar status & CTA controller for `/webinars/[slug]`.
 *
 * Syncs registration, calendar, recording, ended message, and browse-fallback buttons
 * inside `[data-editorial-webinar]` based on wall-clock time and CMS status flags.
 */

import { useEffect } from 'react';
import { resolveWebinarState } from '../../lib/webflow/webinarState';

const toggleNode = (el: HTMLElement | null, visible: boolean) => {
  if (!el) return;
  el.hidden = !visible;
  el.classList.toggle('w-condition-invisible', !visible);
  el.classList.remove('editorial-hidden');
  el.style.display = visible ? '' : 'none';
};

export default function WfWebinarAction() {
  useEffect(() => {
    const sync = () => {
      const scope = document.querySelector<HTMLElement>('[data-editorial-webinar]');
      if (!scope) return;

      const attr = (name: string) => scope.getAttribute(`data-editorial-${name}`) || '';
      const pick = (action: string) =>
        scope.querySelector<HTMLAnchorElement>(`[data-editorial-action="${action}"]`);

      const reg = pick('register');
      const cal = pick('calendar');
      const rec = pick('recording');

      const state = resolveWebinarState({
        status: attr('status'),
        start: attr('start'),
        end: attr('end'),
        dateLabel: attr('date-label'),
        timeLabel: attr('time-label'),
        timezone: attr('timezone'),
        registration: reg?.getAttribute('data-editorial-href') || undefined,
        calendar: cal?.getAttribute('data-editorial-href') || undefined,
        recording: rec?.getAttribute('data-editorial-href') || undefined,
      });

      if (reg && state.registration) reg.href = state.registration;
      if (cal && state.calendar) cal.href = state.calendar;
      if (rec && state.recording) rec.href = state.recording;

      toggleNode(reg, state.register);
      toggleNode(cal, state.calendarAvailable);
      toggleNode(rec, state.watch);
      toggleNode(scope.querySelector<HTMLElement>('[data-editorial-fallback]'), state.browse);
      toggleNode(scope.querySelector<HTMLElement>('[data-editorial-ended]'), state.endedMessage);

      const lower = scope.querySelector<HTMLElement>('[data-editorial-cta]');
      if (lower && !lower.dataset.cmsEnabled) {
        lower.dataset.cmsEnabled = String(
          !lower.classList.contains('w-condition-invisible') && !lower.hidden,
        );
      }
      const lowerEnabled = lower?.dataset.cmsEnabled === 'true';
      toggleNode(lower, lowerEnabled && state.register);
      toggleNode(scope.querySelector<HTMLElement>('[data-editorial-cta-inner]'), lowerEnabled && state.register);

      const secondary = scope.querySelector<HTMLAnchorElement>('[data-editorial-cta-link]');
      if (secondary && state.registration) secondary.href = state.registration;

      const speakers = scope.querySelector<HTMLElement>('[data-editorial-speakers]');
      if (speakers) {
        const rows = Array.from(speakers.querySelectorAll<HTMLElement>('.editorial-speaker-row')).filter((row) =>
          Boolean(row.querySelector('[data-speaker-name]')?.textContent?.trim()),
        );
        const heading = speakers.querySelector<HTMLElement>('[data-editorial-speaker-heading]');
        if (heading && rows.length === 1) heading.textContent = 'Speaker';
        toggleNode(speakers.closest<HTMLElement>('section'), rows.length > 0);
      }

      scope.dataset.resolvedWebinarState = state.watch
        ? 'recording'
        : state.ended
          ? 'ended'
          : state.register
            ? 'registration'
            : 'browse';
    };

    sync();
    const interval = window.setInterval(sync, 60_000);
    return () => window.clearInterval(interval);
  }, []);

  return null;
}
