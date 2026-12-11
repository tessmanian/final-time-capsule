import { button, node } from './experiences/shared.js';
import { animateRoom } from './room-motion.js';

const experiences = [
  { id: 'toolkit', object: 'iPad', title: 'AI Toolkit', icon: 'ipad', load: () => import('./experiences/toolkit.js') },
  { id: 'workshop', object: 'MacBook', title: 'Digital Workshop', icon: 'laptop', load: () => import('./experiences/workshop.js') },
  { id: 'firehose', object: 'Record player', title: 'The Firehose Sessions', icon: 'record', load: () => import('./experiences/firehose.js') },
  { id: 'timeline', object: 'Window', title: 'Fall 2026 AI Timeline', icon: 'window', load: () => import('./experiences/timeline.js') },
  { id: 'fire-escape', object: 'Coffee mug', title: 'The Digital Fire Escape', label: 'Final Project', icon: 'mug', load: () => import('./experiences/fire-escape.js') },
  { id: 'scrapbook', object: 'Scrapbook', title: 'Creative Memories', icon: 'scrapbook', load: () => import('./experiences/scrapbook.js') },
  { id: 'book', object: 'Stack of books', title: 'The Friction That Constitutes Living', icon: 'books', load: () => import('./experiences/book.js') },
];

const dialog = document.querySelector('#experience');
const content = document.querySelector('#experience-content');
const close = dialog.querySelector('.close-control');
const roomItems = document.querySelector('#room-items');
const explorer = document.querySelector('#room-explorer');
const explorerToggle = explorer.querySelector('summary');
const objectIndex = document.querySelector('#object-index');
let active;

animateRoom(document.querySelector('#room'));

async function openExperience(experience, trigger) {
  const controller = new AbortController();
  const session = { controller, trigger };
  active = session;
  dialog.dataset.experience = experience.id;
  const title = node('h2', { className: 'visually-hidden', id: 'experience-title', text: experience.title });
  const loading = node('p', { className: 'loading', text: 'Opening…', attrs: { role: 'status' } });
  content.replaceChildren(title, loading);
  content.scrollTop = 0;
  dialog.showModal();
  close.focus();
  const view = node('div', { className: 'experience-view' });

  try {
    const { render } = await experience.load();
    if (controller.signal.aborted) return;
    await render(view, controller.signal);
    if (controller.signal.aborted) return;
    content.replaceChildren(view);
  } catch (error) {
    if (controller.signal.aborted) return;
    console.error(error);
    loading.textContent = 'This keepsake could not be opened. Close it and try again.';
  }
}

function returnToRoom() {
  if (!active) return;
  const { controller, trigger } = active;
  active = undefined;
  controller.abort();
  if (dialog.open) dialog.close();
  content.replaceChildren();
  trigger.focus({ preventScroll: true });
}

close.addEventListener('click', returnToRoom);
dialog.addEventListener('cancel', event => {
  event.preventDefault();
  returnToRoom();
});

explorer.addEventListener('keydown', event => {
  if (event.key !== 'Escape' || !explorer.open) return;
  event.preventDefault();
  explorer.open = false;
  explorerToggle.focus();
});
explorer.addEventListener('toggle', () => {
  if (explorer.open) return;
  for (const object of roomItems.querySelectorAll('.highlight')) object.classList.remove('highlight');
});
document.addEventListener('click', event => {
  if (explorer.open && !explorer.contains(event.target)) explorer.open = false;
});

for (const experience of experiences) {
  const displayLabel = experience.label ?? experience.title;
  const label = `${experience.object} · ${displayLabel}`;
  const hotspot = button('', 'hotspot', label);
  hotspot.setAttribute('aria-haspopup', 'dialog');
  hotspot.append(node('span', { className: 'hotspot-marker', attrs: { 'aria-hidden': 'true' } }));
  hotspot.addEventListener('click', () => openExperience(experience, hotspot));
  const roomObject = node('div', { className: `room-object object-${experience.id}` },
    hotspot,
    node('span', { className: 'object-label', text: displayLabel, attrs: { 'aria-hidden': 'true' } }),
  );
  roomItems.append(roomObject);

  const shortcut = button('', 'object-shortcut', label);
  shortcut.setAttribute('aria-haspopup', 'dialog');
  shortcut.append(node('span', { className: `nav-icon icon-${experience.icon}`, attrs: { 'aria-hidden': 'true' } }), experience.object);
  shortcut.addEventListener('click', () => {
    explorer.open = false;
    openExperience(experience, explorerToggle);
  });
  let hovered = false;
  function updateHighlight() {
    roomObject.classList.toggle('highlight', explorer.open && (hovered || shortcut.matches(':focus-visible')));
  }
  shortcut.addEventListener('pointerenter', event => {
    hovered = event.pointerType !== 'touch';
    updateHighlight();
  });
  shortcut.addEventListener('pointerleave', () => {
    hovered = false;
    updateHighlight();
  });
  shortcut.addEventListener('focus', updateHighlight);
  shortcut.addEventListener('blur', () => roomObject.classList.toggle('highlight', explorer.open && hovered));
  objectIndex.append(shortcut);
}
