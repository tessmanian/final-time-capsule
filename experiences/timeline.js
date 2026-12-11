import { button, dataset, heading, link, node } from './shared.js';

const dates = new Intl.DateTimeFormat('en-US', { month: 'short', day: 'numeric', timeZone: 'UTC' });
const rangeDates = new Intl.DateTimeFormat('en-US', { month: 'long', day: 'numeric', year: 'numeric', timeZone: 'UTC' });
const stages = { 'initial-rollout': 'Initial rollout', 'tiered-release': 'Tiered release', 'public-release': 'Public release' };
const logos = {
  Alibaba: 'alibaba',
  xAI: 'xai',
  'Google DeepMind': 'deepmind',
  OpenAI: 'openai',
  Anthropic: 'anthropic',
  Meta: 'meta',
};

function companyMark(company) {
  const name = node('span', { className: 'company-name', text: company });
  const label = node('span', { className: 'release-company' }, name);
  if (logos[company]) {
    const mark = node('span', { className: 'company-mark', attrs: { 'aria-hidden': 'true' } });
    mark.style.setProperty('--company-mark', `url("assets/icons/timeline/${logos[company]}.svg")`);
    label.prepend(mark);
  }
  return label;
}

function releaseDetails(release, date) {
  const details = node('div', { className: 'release-details' },
    node('p', { className: 'release-meta' },
      node('time', { text: date, attrs: { datetime: release.releaseDate } }),
      companyMark(release.company),
      ...(stages[release.releaseStage] ? [node('span', { text: stages[release.releaseStage] })] : []),
    ),
    node('p', { text: release.significance }),
  );
  if (release.releaseNote) details.append(node('p', { className: 'release-note', text: release.releaseNote }));

  const sources = [release.sourceUrl, ...(release.additionalSourceUrls || [])].filter(Boolean);
  if (sources.length) {
    details.append(node('ul', { className: 'release-sources', attrs: { 'aria-label': 'Release sources' } },
      ...sources.map((source, position) => node('li', {},
        link(position === 0 ? 'Release source ↗' : `${new URL(source).hostname.replace(/^www\./, '')} ↗`, source, {
          external: true, className: 'text-link',
        }),
      )),
    ));
  }
  return details;
}

function releasePopover(view, signal) {
  const title = node('h3', { id: 'release-popover-title' });
  const close = button('×', 'release-dismiss', 'Close release details');
  const body = node('div');
  const popover = node('section', {
    id: 'release-popover',
    className: 'release-popover',
    attrs: { popover: 'auto', role: 'dialog', 'aria-labelledby': title.id },
  }, node('header', {}, title, close), body);
  let selected;

  function position() {
    if (!selected || !popover.matches(':popover-open')) return;
    const gap = 8;
    const margin = 12;
    const anchor = selected.getBoundingClientRect();
    const width = popover.offsetWidth;
    const height = popover.offsetHeight;
    const left = anchor.left + (anchor.width - width) / 2;
    const above = anchor.top - height - gap;
    const below = anchor.bottom + gap;
    popover.style.left = `${Math.max(margin, Math.min(left, innerWidth - width - margin))}px`;
    const top = below + height <= innerHeight - margin ? below : above;
    popover.style.top = `${Math.max(margin, top)}px`;
  }

  function dismiss() {
    const trigger = selected;
    popover.hidePopover();
    trigger?.focus({ preventScroll: true });
  }

  close.addEventListener('click', dismiss);
  popover.addEventListener('keydown', event => {
    if (event.key !== 'Escape') return;
    event.preventDefault();
    event.stopPropagation();
    dismiss();
  });
  popover.addEventListener('beforetoggle', event => {
    if (event.newState !== 'closed') return;
    if (selected) selected.setAttribute('aria-expanded', 'false');
    selected = undefined;
  });
  window.addEventListener('resize', position, { signal });
  signal.addEventListener('abort', () => {
    if (popover.matches(':popover-open')) popover.hidePopover();
  }, { once: true });
  view.append(popover);

  return (control, models, release, date) => {
    if (selected === control) {
      dismiss();
      return;
    }
    selected?.setAttribute('aria-expanded', 'false');
    selected = control;
    selected.setAttribute('aria-expanded', 'true');
    title.textContent = models;
    body.replaceChildren(releaseDetails(release, date));
    if (!popover.matches(':popover-open')) popover.showPopover({ source: control });
    position();
    close.focus({ preventScroll: true });
  };
}

export async function render(view, signal) {
  const timeline = await dataset('timeline', signal);
  view.classList.add('window-view');
  const dateRange = rangeDates.formatRange(new Date(timeline.dateRange.start), new Date(timeline.dateRange.end));
  view.append(heading('AI in Fall 2026', 'Frontier model releases', dateRange));
  const showRelease = releasePopover(view, signal);

  const semester = node('div', { className: 'semester-timeline' });
  for (const month of [...timeline.months].sort((a, b) => a.month.localeCompare(b.month))) {
    const name = month.label.split(' ')[0];
    const title = node('h3', { className: 'timeline-month-title', attrs: { 'aria-label': month.label } },
      node('span', { className: 'month-name', text: name, attrs: { 'aria-hidden': 'true' } }),
      node('span', { className: 'month-short', text: name.slice(0, 3), attrs: { 'aria-hidden': 'true' } }),
    );
    const entries = node('ol', { className: 'releases' });
    for (const release of [...month.releases].sort((a, b) => a.releaseDate.localeCompare(b.releaseDate))) {
      const models = release.models.join(' / ');
      const date = dates.format(new Date(release.releaseDate));
      const control = button('', 'release-button', `${models}, ${date}, ${release.company}`);
      control.setAttribute('aria-haspopup', 'dialog');
      control.setAttribute('aria-controls', 'release-popover');
      control.setAttribute('aria-expanded', 'false');
      control.append(
        node('span', { className: 'release-stamp' },
          node('time', { text: date, attrs: { datetime: release.releaseDate } }),
          companyMark(release.company),
        ),
        node('span', { className: 'release-models', text: models }),
      );
      control.addEventListener('click', () => showRelease(control, models, release, date));
      entries.append(node('li', { className: 'release' }, control));
    }
    semester.append(node('section', { className: 'timeline-month' }, title, entries));
  }

  view.append(semester, node('details', { className: 'timeline-scope' },
    node('summary', { text: 'About this timeline' }), node('p', { text: timeline.scope }),
  ));
}
