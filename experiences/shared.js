const datasets = new Map();

export function node(tag, { className, id, text, attrs = {} } = {}, ...children) {
  const element = document.createElement(tag);
  if (className) element.className = className;
  if (id) element.id = id;
  if (text !== undefined) element.textContent = text;
  for (const [name, value] of Object.entries(attrs)) element.setAttribute(name, value);
  element.append(...children);
  return element;
}

export function button(text, className, label) {
  const control = node('button', { className, text, attrs: { type: 'button' } });
  if (label) control.setAttribute('aria-label', label);
  return control;
}

export function link(text, href, { className, external, download } = {}) {
  const attrs = { href };
  if (external) Object.assign(attrs, { target: '_blank', rel: 'noopener noreferrer' });
  if (download !== undefined) attrs.download = download;
  return node('a', { className, text, attrs });
}

export function heading(title, label, details) {
  const head = node('header', { className: 'panel-heading' });
  if (label) head.append(node('p', { className: 'eyebrow', text: label }));
  head.append(node('h2', { id: 'experience-title', text: title }));
  if (details) head.append(node('p', { className: 'panel-details', text: details }));
  return head;
}

export async function dataset(name, signal) {
  if (datasets.has(name)) return datasets.get(name);
  const response = await fetch(`data/${name}.json`, { signal });
  if (!response.ok) throw new Error(`Could not load ${name}.json (HTTP ${response.status})`);
  const data = await response.json();
  datasets.set(name, data);
  return data;
}

export function unloadMedia(media) {
  media.pause();
  media.removeAttribute('src');
  media.load();
}

export function openDetail(view, signal, trigger, { title, className, closeLabel }, content) {
  const close = button('×', 'close-control', closeLabel);
  const dialog = node('dialog', {
    className: `media-viewer ${className}`,
    attrs: { 'aria-labelledby': 'detail-title' },
  }, node('header', { className: 'viewer-header' }, node('h3', { id: 'detail-title', text: title }), close), content);

  function dismiss() {
    signal.removeEventListener('abort', dismiss);
    dialog.close();
    dialog.remove();
    if (!signal.aborted) trigger.focus({ preventScroll: true });
  }

  close.addEventListener('click', dismiss);
  dialog.addEventListener('cancel', event => {
    event.preventDefault();
    event.stopPropagation();
    dismiss();
  });
  signal.addEventListener('abort', dismiss, { once: true });
  view.append(dialog);
  dialog.showModal();
  close.focus();
  return dialog;
}

export function image(path, alt, className, fallback) {
  const picture = node('img', { className, attrs: { alt, loading: 'lazy', decoding: 'async' } });
  picture.addEventListener('error', () => {
    if (fallback && picture.getAttribute('src') !== fallback) {
      picture.src = fallback;
      return;
    }
    picture.replaceWith(node('span', {
      className: 'missing-media',
      text: `Image unavailable · ${alt || 'Original artwork'}`,
    }));
  });
  picture.src = path;
  return picture;
}
