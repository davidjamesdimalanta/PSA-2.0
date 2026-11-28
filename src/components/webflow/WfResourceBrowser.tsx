/**
 * WfResourceBrowser — Interactive filter, search, sort, and URL-sync controller for `/resources`.
 *
 * Replaces Webflow's inline script AND eliminates its dynamic GSAP + CustomEase CDN fetches
 * by animating desktop search expansion with a native CSS `flex-basis` transition matching
 * `cubic-bezier(0.2, 0, 0.38, 0.9)` over `400ms` (respecting `prefers-reduced-motion`).
 */

import { useEffect } from 'react';
import { resolveWebinarState } from '../../lib/webflow/webinarState';

const slugify = (value?: string) =>
  String(value || '')
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');

const normalizeText = (value?: string) =>
  String(value || '')
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase();

const toggleVisible = (el: HTMLElement | null, visible: boolean) => {
  if (!el) return;
  el.hidden = !visible;
  el.style.display = visible ? (el.classList.contains('resource-empty') ? 'block' : '') : 'none';
};

interface ResourceRecord {
  card: HTMLAnchorElement;
  cell: HTMLElement;
  type: string;
  date: number;
  title: string;
  topics: string[];
  search: string;
}

export default function WfResourceBrowser() {
  useEffect(() => {
    const scope = document.querySelector<HTMLElement>('[data-resource-browser]');
    if (!scope || scope.dataset.resourceReady) return;

    const cards = Array.from(scope.querySelectorAll<HTMLAnchorElement>('[data-resource-card]')).filter((card) =>
      Boolean(card.querySelector('[data-resource-title]')?.textContent?.trim()),
    );
    const grid = scope.querySelector<HTMLElement>('[data-resource-results]');
    const form = scope.querySelector<HTMLFormElement>('form');
    const search = scope.querySelector<HTMLInputElement>('[aria-label="Search resources"]');
    const topic = scope.querySelector<HTMLSelectElement>('[aria-label="Filter by topic"]');
    const sort = scope.querySelector<HTMLSelectElement>('[aria-label="Sort resources"]');
    const filters = scope.querySelector<HTMLElement>('[data-resource-filters]');
    const searchWrap = scope.querySelector<HTMLElement>('.resource-search');
    const closeBtn = scope.querySelector<HTMLButtonElement>('[data-resource-close]');
    const typeButtons = Array.from(scope.querySelectorAll<HTMLButtonElement>('[data-resource-type]'));

    if (!cards.length || !grid || !form || !search || !topic || !sort || !closeBtn || !typeButtons.length) {
      return;
    }

    scope.dataset.resourceReady = 'true';

    // Deduplicate CMS cards, hydrate links, and sync featured webinar action labels.
    const unique = new Set<string>();
    const records: ResourceRecord[] = [];
    for (const card of cards) {
      const cardType = card.dataset.resourceCard || 'article';
      const key = `${cardType}:${card.dataset.resourceSlug || ''}`;
      const cell = card.closest<HTMLElement>('.resource-cell');
      if (!cell || unique.has(key)) {
        toggleVisible(cell, false);
        continue;
      }
      unique.add(key);

      const date = Date.parse(card.dataset.resourceDateLabel || '') || 0;
      const title = card.querySelector('[data-resource-title]')?.textContent?.trim() || '';
      const topics = (card.dataset.resourceTopics || '').split(',').map(slugify).filter(Boolean);
      const searchText = normalizeText(
        [title, card.textContent, card.dataset.resourceTopics, card.dataset.resourceAuthor].join(' '),
      );

      const summary = card.querySelector<HTMLElement>('[data-resource-summary]');
      toggleVisible(summary, Boolean(summary?.textContent?.trim()));

      const image = card.querySelector<HTMLImageElement>('img.resource-card-image');
      if (image) {
        toggleVisible(image, Boolean(image.getAttribute('src')) && !image.classList.contains('w-dyn-bind-empty'));
      }

      const destination = `/${cardType === 'article' ? 'blog' : 'webinars'}/${card.dataset.resourceSlug || ''}`;
      card.href = destination;

      const resourceLabel = card.querySelector<HTMLElement>('[data-resource-label]');
      const resourceLabelText = resourceLabel?.textContent?.trim() || '';
      toggleVisible(resourceLabel, Boolean(resourceLabelText));

      document.querySelectorAll<HTMLElement>('[data-resource-label-route]').forEach((featuredLabel) => {
        if (featuredLabel.dataset.resourceLabelRoute !== destination) return;
        featuredLabel.textContent = resourceLabelText;
        toggleVisible(featuredLabel, Boolean(resourceLabelText));
      });

      if (cardType === 'webinar') {
        const state = resolveWebinarState({
          status: card.dataset.resourceStatus,
          start: card.dataset.resourceStart,
          end: card.dataset.resourceEnd,
          dateLabel: card.dataset.resourceDateLabel,
          timeLabel: card.dataset.resourceTimeLabel,
          timezone: card.dataset.resourceTimezone,
          registration: card.dataset.resourceRegistration,
          calendar: card.dataset.resourceCalendar,
          recording: card.dataset.resourceRecording,
        });
        const actionLabel = card.querySelector<HTMLElement>('[data-resource-action-label]');
        if (state.watch && state.recording) {
          card.href = state.recording;
          if (actionLabel) actionLabel.textContent = 'Watch recording';
        } else if (actionLabel) {
          actionLabel.textContent = 'View webinar';
        }
        document.querySelectorAll<HTMLAnchorElement>('[data-resource-featured-webinar]').forEach((featured) => {
          if (featured.dataset.resourceFeaturedWebinar !== card.dataset.resourceSlug) return;
          featured.href = card.href;
          const featuredAction = featured.querySelector<HTMLElement>('[data-resource-featured-action]');
          if (featuredAction?.firstChild) {
            featuredAction.firstChild.textContent = state.watch ? 'Watch recording ' : 'View webinar ';
          }
        });
      }

      records.push({ card, cell, type: cardType, date, title, topics, search: searchText });
    }

    let activeType = 'all';

    const loadFromUrl = () => {
      const params = new URL(window.location.href).searchParams;
      const requestedType = params.get('type') || 'all';
      activeType = ['all', 'article', 'webinar'].includes(requestedType) ? requestedType : 'all';
      search.value = params.get('q') || '';
      const requestedTopic = params.get('topic') || 'all';
      topic.value = Array.from(topic.options).some((opt) => opt.value === requestedTopic) ? requestedTopic : 'all';
      sort.value = params.get('sort') === 'oldest' ? 'oldest' : 'newest';
    };

    const applyFilters = (historyMode?: 'push' | 'replace') => {
      const words = normalizeText(search.value.trim()).split(/\s+/).filter(Boolean);
      const ordered = [...records].sort(
        (a, b) => (sort.value === 'oldest' ? a.date - b.date : b.date - a.date) || a.title.localeCompare(b.title),
      );
      let count = 0;
      for (const record of ordered) {
        const visible =
          (activeType === 'all' || record.type === activeType) &&
          (topic.value === 'all' || record.topics.includes(topic.value)) &&
          words.every((word) => record.search.includes(word));
        grid.append(record.cell);
        toggleVisible(record.cell, visible);
        if (visible) count += 1;
      }

      typeButtons.forEach((btn) => {
        const active = btn.dataset.resourceType === activeType;
        btn.setAttribute('aria-pressed', String(active));
        btn.classList.toggle('resource-filter-active', active);
      });

      toggleVisible(scope.querySelector<HTMLElement>('[data-resource-empty]'), count === 0);
      const countEl = scope.querySelector<HTMLElement>('[data-resource-count]');
      if (countEl) countEl.textContent = `${count} ${count === 1 ? 'resource' : 'resources'}`;

      if (historyMode) {
        const url = new URL(window.location.href);
        const pairs: Array<[string, string, string]> = [
          ['type', activeType, 'all'],
          ['q', search.value.trim(), ''],
          ['topic', topic.value, 'all'],
          ['sort', sort.value, 'newest'],
        ];
        for (const [name, value, fallback] of pairs) {
          if (value && value !== fallback) url.searchParams.set(name, value);
          else url.searchParams.delete(name);
        }
        if (url.href !== window.location.href) {
          if (historyMode === 'push') window.history.pushState(null, '', url);
          else window.history.replaceState(null, '', url);
        }
      }
    };

    // Pure CSS flex-basis search expansion (replaces GSAP + CustomEase CDN).
    const desktop = window.matchMedia('(min-width: 992px)');
    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
    let searchOpen = false;
    let closeTimer = 0;

    if (searchWrap) {
      searchWrap.style.transition = reducedMotion.matches
        ? 'none'
        : 'flex-basis 0.4s cubic-bezier(0.2, 0, 0.38, 0.9)';
    }

    const setSearchExpanded = (open: boolean, afterClose?: () => void) => {
      searchOpen = open;
      window.clearTimeout(closeTimer);
      if (open) closeBtn.style.display = 'inline-flex';

      const finishClose = () => {
        if (!searchOpen) {
          if (filters) filters.inert = false;
          closeBtn.style.display = 'none';
          afterClose?.();
        }
      };

      if (!desktop.matches || !searchWrap) {
        searchWrap?.style.removeProperty('flex-basis');
        if (filters) filters.inert = false;
        if (!open) finishClose();
        return;
      }

      searchWrap.style.transition = reducedMotion.matches
        ? 'none'
        : 'flex-basis 0.4s cubic-bezier(0.2, 0, 0.38, 0.9)';
      if (open && filters) filters.inert = true;
      searchWrap.style.flexBasis = open ? '100%' : '33.333333%';

      if (!open) {
        if (reducedMotion.matches) finishClose();
        else closeTimer = window.setTimeout(finishClose, 400);
      }
    };

    const onMediaChange = () => setSearchExpanded(searchOpen);
    const onSearchFocus = () => setSearchExpanded(true);
    const onSearchInput = () => applyFilters('replace');
    const onCloseSearch = (event: Event) => {
      event.preventDefault();
      search.value = '';
      setSearchExpanded(false, () => typeButtons[0]?.focus());
      applyFilters('replace');
    };
    const onScopeKeydown = (event: KeyboardEvent) => {
      if (event.key === 'Escape' && searchOpen) onCloseSearch(event);
    };
    const onFormSubmit = (event: SubmitEvent) => {
      event.preventDefault();
      applyFilters('replace');
    };
    const onSelectChange = () => applyFilters('push');
    const onPopState = () => {
      loadFromUrl();
      applyFilters();
    };

    const onDocLinkClick = (event: MouseEvent) => {
      if (
        event.defaultPrevented ||
        event.button !== 0 ||
        event.metaKey ||
        event.ctrlKey ||
        event.shiftKey ||
        event.altKey
      ) {
        return;
      }
      const link = (event.target as Element | null)?.closest<HTMLAnchorElement>('a[href]');
      if (!link || link.hasAttribute('download') || (link.target && link.target !== '_self')) return;
      const url = new URL(link.href, window.location.href);
      if (
        url.origin !== window.location.origin ||
        url.pathname !== window.location.pathname ||
        !['type', 'q', 'topic', 'sort'].some((key) => url.searchParams.has(key))
      ) {
        return;
      }
      event.preventDefault();
      window.history.pushState(null, '', url);
      loadFromUrl();
      applyFilters();
      if (url.hash === '#resources') scope.scrollIntoView({ behavior: 'auto', block: 'start' });
    };

    const typeHandlers = typeButtons.map((btn) => {
      const handler = (event: MouseEvent) => {
        event.preventDefault();
        activeType = btn.dataset.resourceType || 'all';
        applyFilters('push');
      };
      btn.addEventListener('click', handler);
      return [btn, handler] as const;
    });

    desktop.addEventListener('change', onMediaChange);
    reducedMotion.addEventListener('change', onMediaChange);
    search.addEventListener('focus', onSearchFocus);
    search.addEventListener('input', onSearchInput);
    closeBtn.addEventListener('click', onCloseSearch);
    scope.addEventListener('keydown', onScopeKeydown);
    form.addEventListener('submit', onFormSubmit);
    topic.addEventListener('change', onSelectChange);
    sort.addEventListener('change', onSelectChange);
    window.addEventListener('popstate', onPopState);
    document.addEventListener('click', onDocLinkClick, true);

    loadFromUrl();
    applyFilters();

    return () => {
      window.clearTimeout(closeTimer);
      desktop.removeEventListener('change', onMediaChange);
      reducedMotion.removeEventListener('change', onMediaChange);
      search.removeEventListener('focus', onSearchFocus);
      search.removeEventListener('input', onSearchInput);
      closeBtn.removeEventListener('click', onCloseSearch);
      scope.removeEventListener('keydown', onScopeKeydown);
      form.removeEventListener('submit', onFormSubmit);
      topic.removeEventListener('change', onSelectChange);
      sort.removeEventListener('change', onSelectChange);
      window.removeEventListener('popstate', onPopState);
      document.removeEventListener('click', onDocLinkClick, true);
      for (const [btn, handler] of typeHandlers) btn.removeEventListener('click', handler);
      delete scope.dataset.resourceReady;
    };
  }, []);

  return null;
}
