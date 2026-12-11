import { button, dataset, heading, link, node } from './shared.js';

const typeNames = { website: 'Website', dashboard: 'Interactive dashboard', notebook: 'Notebook prototype', python: 'Python source' };
const typeMarks = { website: '↗', dashboard: '▥', notebook: '≡', python: '>_' };
const folders = [
  { label: 'All projects', mark: '▦', types: Object.keys(typeNames) },
  { label: 'Web projects', mark: '↗', types: ['website', 'dashboard'] },
  { label: 'Notebooks', mark: '≡', types: ['notebook'] },
  { label: 'Python', mark: '>_', types: ['python'] },
];

export async function render(view, signal) {
  const projects = (await dataset('projects', signal)).filter(project => project.id !== 'digital-fire-escape');
  const navigation = node('nav', { className: 'finder-sidebar', attrs: { 'aria-label': 'Project folders' } });
  const files = node('ul', { className: 'project-files', id: 'workshop-files' });
  const detail = node('section', { className: 'project-detail', attrs: { 'aria-labelledby': 'project-name' } });
  let selected = projects[0];

  view.classList.add('finder');
  view.append(node('div', { className: 'finder-bar' },
    node('span', { className: 'finder-lights', attrs: { 'aria-hidden': 'true' } }, node('i'), node('i'), node('i')),
    node('span', { text: 'MacBook' }),
    node('span', { className: 'finder-chevron', text: '›', attrs: { 'aria-hidden': 'true' } }),
    node('span', { text: 'Projects' }),
  ));
  const projectPane = node('div', { className: 'finder-folder' },
    heading('Digital Workshop', '', 'Interactive projects and technical prototypes built during the semester.'),
    files, detail,
  );

  function pythonActions(project, actions) {
    const play = button('Play in browser', 'action-link project-play');
    play.setAttribute('aria-haspopup', 'dialog');
    const playStatus = node('p', { className: 'project-status', attrs: { role: 'status' } });
    play.addEventListener('click', async () => {
      if (play.getAttribute('aria-busy') === 'true') return;
      play.setAttribute('aria-busy', 'true');
      playStatus.textContent = '';
      try {
        const { playTower } = await import('./tower.js');
        if (!signal.aborted && play.isConnected) playTower(view, signal, play, project.title);
      } catch (error) {
        if (!signal.aborted) playStatus.textContent = 'The browser game could not open. Try again or download the original script.';
        console.error(error);
      } finally {
        play.removeAttribute('aria-busy');
      }
    });

    const preview = node('section', { className: 'source-preview', id: 'tower-source', attrs: { hidden: '', 'aria-label': 'Python source preview' } });
    const toggle = button('Preview source', 'text-link');
    toggle.setAttribute('aria-expanded', 'false');
    toggle.setAttribute('aria-controls', preview.id);
    let requested = false;
    toggle.addEventListener('click', async () => {
      preview.hidden = !preview.hidden;
      toggle.setAttribute('aria-expanded', String(!preview.hidden));
      toggle.textContent = preview.hidden ? 'Preview source' : 'Hide source';
      if (preview.hidden) return;
      if (requested) {
        preview.scrollIntoView({ block: 'nearest' });
        return;
      }
      requested = true;
      const code = node('code', { text: 'Loading source…' });
      preview.append(node('h4', { text: project.filename }), node('pre', { attrs: { tabindex: '0' } }, code));
      preview.scrollIntoView({ block: 'nearest' });
      try {
        const response = await fetch(project.path, { signal });
        if (!response.ok) throw new Error(`HTTP ${response.status}`);
        code.textContent = await response.text();
      } catch {
        if (!signal.aborted) {
          preview.replaceChildren(node('p', { text: 'The original source file is currently unavailable.' }));
          requested = false;
        }
      }
    });
    actions.append(play, link('Download .py ↓', project.path, {
      className: 'text-link', download: project.filename,
    }), toggle);
    detail.append(actions, playStatus, preview);
  }

  function showProject(project, tiles) {
    selected = project;
    for (const { item, tile } of tiles) tile.setAttribute('aria-pressed', String(item === project));
    const actions = node('div', { className: 'project-actions' });
    detail.replaceChildren(
      node('p', { className: 'eyebrow', text: typeNames[project.type] }),
      node('h3', { id: 'project-name', text: project.title }),
      node('p', { text: project.description }),
    );
    if (project.accessNote) detail.append(node('p', { className: 'access-note', text: project.accessNote }));
    if (project.url) {
      const label = project.type === 'notebook' ? 'Open Notebook preview ↗' : 'Open project ↗';
      actions.append(link(label, project.url, { className: 'text-link', external: true }));
      detail.append(actions);
    } else if (project.path) {
      pythonActions(project, actions);
    }
  }

  function showFolder(active) {
    for (const [index, control] of Array.from(navigation.children).entries()) {
      control.setAttribute('aria-pressed', String(folders[index] === active));
    }
    const tiles = projects.filter(project => active.types.includes(project.type)).map(item => {
      const tile = button('', 'file-tile');
      tile.append(
        node('span', { className: `file-icon file-${item.type}`, text: typeMarks[item.type], attrs: { 'aria-hidden': 'true' } }),
        node('span', { text: item.id === 'hype' ? 'H.Y.P.E.' : item.title }),
      );
      tile.addEventListener('click', () => showProject(item, tiles));
      return { item, tile };
    });
    files.setAttribute('aria-label', active.label);
    files.replaceChildren(...tiles.map(({ tile }) => node('li', { className: 'project-file' }, tile)));
    showProject(tiles.some(({ item }) => item === selected) ? selected : tiles[0].item, tiles);
  }

  for (const folder of folders) {
    const control = button('', 'finder-folder-tab');
    control.setAttribute('aria-controls', files.id);
    control.append(node('span', { text: folder.mark, attrs: { 'aria-hidden': 'true' } }), folder.label);
    control.addEventListener('click', () => showFolder(folder));
    navigation.append(control);
  }
  view.append(node('div', { className: 'finder-workspace' }, navigation, projectPane));
  showFolder(folders[0]);
}
