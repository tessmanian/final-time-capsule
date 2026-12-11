import { button, node } from './shared.js';

function manuscriptPages(markdown) {
  return markdown.trim().split(/\r?\n---\r?\n/).map(section => {
    const [heading, ...blocks] = section.trim().split(/\r?\n(?:[ \t]*\r?\n)+/);
    return { title: heading.replace(/^# /, ''), blocks };
  });
}

function emphasis(text) {
  return text.split(/(\*[^*\r\n]+\*)/).map(part =>
    part.startsWith('*') && part.endsWith('*') ? node('em', { text: part.slice(1, -1) }) : part,
  );
}

function readerBody(blocks) {
  const elements = [];
  for (let index = 0; index < blocks.length; index++) {
    const block = blocks[index];
    if (block.startsWith('## ')) {
      elements.push(node('h3', { className: 'book-subheading', text: block.slice(3) }));
    } else if (block.startsWith('>')) {
      const paragraphs = block.split(/\r?\n/).map(line => line.replace(/^> ?/, '')).join('\n').split(/\n\n/);
      const quote = node('figure', { className: 'book-quotation' },
        node('blockquote', {}, ...paragraphs.map(text => node('p', {}, ...emphasis(text)))),
      );
      const credit = blocks[index + 1];
      if (/^\*WK\d{2} · .+\*$/.test(credit || '')) {
        quote.append(node('figcaption', {}, ...emphasis(credit)));
        index++;
      }
      elements.push(quote);
    } else {
      elements.push(node('p', {}, ...emphasis(block)));
    }
  }
  return elements;
}

export async function render(view, signal) {
  const response = await fetch('data/friction.md', { signal });
  if (!response.ok) throw new Error(`Could not load the manuscript (HTTP ${response.status})`);
  const pages = manuscriptPages(await response.text());
  const compact = matchMedia('(max-width: 710px)');
  const page = node('div', { className: 'book-page-scroll', attrs: { tabindex: '0', role: 'region', 'aria-labelledby': 'experience-title' } });
  const previous = button('← Previous', 'book-turn');
  const next = button('Next →', 'book-turn');
  const titleControl = node('summary', { text: 'Contents' });
  const contents = node('nav', { attrs: { 'aria-label': 'Book chapters' } });
  const contentsList = node('ol', { className: 'book-chapter-list' });
  const contentsPanel = node('details', { className: 'book-contents' },
    titleControl,
    contents,
  );
  const section = node('div', { className: 'book-sheet' }, page,
    node('nav', { className: 'book-turns', attrs: { 'aria-label': 'Reading navigation' } }, previous, next),
  );
  let current = 0;

  const entries = pages.map(({ title }, index) => {
    const label = index === 0 ? 'Title page' : title;
    const entry = button(label, 'book-chapter');
    entry.addEventListener('click', () => showPage(index));
    contentsList.append(node('li', {}, entry));
    return entry;
  });

  // The desktop spread has a fixed contents rail; narrow screens use a disclosure.
  function syncContents() {
    contentsPanel.open = !compact.matches;
  }

  function showPage(index, moveFocus = true) {
    current = index;
    const { title, blocks } = pages[index];
    const heading = node('h2', { className: 'book-page-title', id: 'experience-title', text: title, attrs: { tabindex: '-1' } });
    const article = node('article', { className: index === 0 ? 'book-title-page' : 'book-chapter-page' }, heading);
    if (index === 0) {
      const [subtitle, credits] = blocks;
      article.append(
        node('p', { className: 'book-subtitle' }, ...emphasis(subtitle)),
        node('div', { className: 'book-credits' },
          ...credits.split(/ {2}\r?\n/).map(line => node('p', { text: line })),
        ),
      );
    } else {
      article.append(...readerBody(blocks));
    }

    for (const [position, entry] of entries.entries()) {
      if (position === index) entry.setAttribute('aria-current', 'page');
      else entry.removeAttribute('aria-current');
    }
    previous.hidden = index === 0;
    next.hidden = index === pages.length - 1;
    next.textContent = index === 0 ? 'Begin reading →' : 'Next →';
    page.replaceChildren(article);
    if (compact.matches) contentsPanel.open = false;
    page.scrollTop = 0;
    if (moveFocus) heading.focus({ preventScroll: true });
  }

  view.classList.add('book-reader');
  contents.append(node('p', { className: 'book-contents-title', text: 'Contents' }), contentsList);
  view.append(contentsPanel, section);
  previous.addEventListener('click', () => showPage(current - 1));
  next.addEventListener('click', () => showPage(current + 1));
  view.addEventListener('keydown', event => {
    if (event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
    const direction = { ArrowLeft: -1, ArrowRight: 1 }[event.key];
    if (!direction) return;
    const destination = current + direction;
    if (destination < 0 || destination >= pages.length) return;
    event.preventDefault();
    showPage(destination);
  });
  compact.addEventListener('change', syncContents, { signal });
  syncContents();
  showPage(0, false);
}
