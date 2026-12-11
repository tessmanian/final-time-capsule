import { button, dataset, heading, node } from './shared.js';

function appIcon(tool) {
  const icon = node('span', { className: 'tool-icon', text: tool.mark, attrs: { 'aria-hidden': 'true' } });
  if (tool.icon) {
    const picture = node('img', { attrs: { alt: '' } });
    picture.addEventListener('load', () => {
      icon.classList.add('tool-icon-image');
      if (tool.icon.endsWith('.svg')) icon.classList.add('tool-icon-symbol');
      icon.replaceChildren(picture);
    }, { once: true });
    picture.src = tool.icon;
  }
  return icon;
}

export async function render(view, signal) {
  const ecosystems = await dataset('tools', signal);
  const tools = ecosystems.flatMap(ecosystem => ecosystem.tools);
  view.classList.add('tablet-screen');
  view.append(heading('AI Toolkit', 'iPad', 'The tools behind the semester’s research, creative work, and prototypes.'));

  const grid = node('ul', { className: 'tool-grid', attrs: { 'aria-label': 'AI tools' } });
  const info = node('div', { id: 'tool-info', attrs: { 'aria-live': 'polite', 'aria-atomic': 'true' } });
  let selected;
  const tiles = tools.map(tool => {
    const tile = button('', 'tool-tile');
    tile.setAttribute('aria-pressed', 'false');
    tile.setAttribute('aria-controls', info.id);
    tile.append(appIcon(tool), node('span', { text: tool.name }));
    tile.addEventListener('click', () => {
      selected?.setAttribute('aria-pressed', 'false');
      if (selected === tile) {
        selected = undefined;
        info.replaceChildren();
        return;
      }

      selected = tile;
      selected.setAttribute('aria-pressed', 'true');
      const version = tool.version === 'Not recorded' ? undefined : tool.version;
      const details = node('div', {},
        node('h3', { text: tool.name }),
        ...(version ? [node('p', { className: 'tool-version', text: version })] : []),
        ...(tool.usage ? [node('p', { className: 'tool-usage', text: tool.usage })] : []),
      );
      info.replaceChildren(node('aside', { className: 'tool-info' }, appIcon(tool), details));
      info.scrollIntoView({ block: 'nearest' });
    });
    return node('li', { className: 'tool' }, tile);
  });
  grid.append(...tiles);
  view.append(grid, info);
}
