import { button, dataset, heading, image, link, node, unloadMedia } from './shared.js';

const kindLabels = { image: 'Image', video: 'Video', presentation: 'Slides', comic: 'Comic' };

export async function render(view, signal) {
  const scrapbook = await dataset('scrapbook', signal);
  if (signal.aborted) return;
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  view.classList.add('scrapbook');
  const viewer = node('dialog', { className: 'media-viewer scrapbook-viewer', attrs: { 'aria-labelledby': 'viewer-title' } });
  let preview;
  let viewerTrigger;
  let viewerVideo;

  function stopPreview() {
    if (!preview) return;
    preview.stop();
    preview = undefined;
  }

  document.addEventListener('visibilitychange', () => {
    if (document.hidden) stopPreview();
  }, { signal });
  reducedMotion.addEventListener('change', event => {
    if (event.matches && !preview?.explicit) stopPreview();
  }, { signal });

  function dismissViewer() {
    if (!viewer.open) return;
    if (viewerVideo) unloadMedia(viewerVideo);
    viewerVideo = undefined;
    viewer.close();
    viewer.replaceChildren();
    if (!signal.aborted) viewerTrigger?.focus({ preventScroll: true });
    viewerTrigger = undefined;
  }

  viewer.addEventListener('cancel', event => {
    event.preventDefault();
    event.stopPropagation();
    dismissViewer();
  });
  signal.addEventListener('abort', () => {
    stopPreview();
    dismissViewer();
  }, { once: true });

  function openViewer(media, title, trigger, project) {
    stopPreview();
    viewerTrigger = trigger;
    const close = button('×', 'close-control', 'Close media viewer');
    close.addEventListener('click', dismissViewer);
    const titleGroup = node('div', {},
      node('h3', { id: 'viewer-title', text: media.viewerTitle ?? title }),
      ...(project.statusLabel ? [node('p', { className: 'viewer-status', text: project.statusLabel })] : []),
    );
    const header = node('header', { className: 'viewer-header' }, titleGroup, close);
    const body = node('div', { className: 'viewer-body' });
    const actions = node('div', { className: 'viewer-actions' });
    const journal = node('aside', { className: 'scrapbook-journal', attrs: { 'aria-label': 'Assignment journal' } });
    const description = media.description ?? project.description;
    const assignmentTitle = media.assignmentTitle ?? project.assignmentTitle;
    const journalDate = project.journalDate || project.weekLabel;
    if (journalDate) journal.append(node('p', { className: 'journal-week', text: journalDate }));
    if (assignmentTitle) journal.append(node('h4', { text: assignmentTitle }));
    if (project.assignmentNote) journal.append(node('p', { className: 'journal-note', text: project.assignmentNote }));
    if (description) {
      journal.append(node('p', { className: 'journal-description', text: description }));
    }
    const layout = node('div', {
      className: description ? 'scrapbook-viewer-layout has-journal-entry' : 'scrapbook-viewer-layout',
    }, node('div', { className: 'scrapbook-viewer-media' }, body, actions));
    if (journal.childElementCount) layout.append(journal);
    const shell = node('div', { className: 'viewer-shell' }, header, layout);

    if (media.type === 'video') {
      viewerVideo = node('video', { attrs: { controls: '', playsinline: '', preload: 'metadata' } });
      if (media.thumbnailPath) viewerVideo.poster = media.thumbnailPath;
      const error = node('p', { className: 'missing-media', text: 'The original video is currently unavailable.', attrs: { hidden: '', role: 'status' } });
      viewerVideo.addEventListener('error', () => { error.hidden = false; });
      viewerVideo.src = media.path;
      body.append(viewerVideo, error);
      actions.hidden = true;
    } else {
      const frames = media.slides || media.pages || [media];
      const unit = media.slides ? 'Slide' : 'Page';
      const picture = node('div', { className: 'viewer-picture' });
      const zoom = button('Zoom in', 'viewer-control');
      zoom.setAttribute('aria-pressed', 'false');
      zoom.addEventListener('click', () => {
        const zoomed = picture.classList.toggle('zoomed');
        picture.tabIndex = zoomed ? 0 : -1;
        zoom.textContent = zoomed ? 'Zoom out' : 'Zoom in';
        zoom.setAttribute('aria-pressed', String(zoomed));
        if (!zoomed) picture.scrollTo(0, 0);
      });
      body.append(picture);
      const previous = button('← Previous', 'viewer-control', `Previous ${unit.toLowerCase()}`);
      const next = button('Next →', 'viewer-control', `Next ${unit.toLowerCase()}`);
      const count = node('span', { attrs: { 'aria-live': 'polite' } });
      let index = 0;
      function showFrame(newIndex) {
        index = newIndex;
        const frame = frames[index];
        const alt = frames.length > 1 ? `${title} · ${unit.toLowerCase()} ${frame.number}` : title;
        picture.style.setProperty('--image-width', frame.width ? `${frame.width}px` : '100%');
        const artwork = image(frame.path, alt);
        artwork.loading = 'eager';
        picture.replaceChildren(artwork);
        picture.scrollTo(0, 0);
        previous.disabled = index === 0;
        next.disabled = index === frames.length - 1;
        count.textContent = `${unit} ${index + 1} of ${frames.length}`;
      }
      if (frames.length > 1) {
        previous.addEventListener('click', () => showFrame(index - 1));
        next.addEventListener('click', () => showFrame(index + 1));
        actions.append(previous, count, next);
        shell.addEventListener('keydown', event => {
          if (picture.classList.contains('zoomed')) return;
          const offset = { ArrowLeft: -1, ArrowRight: 1 }[event.key];
          if (!offset) return;
          event.preventDefault();
          const target = index + offset;
          if (target >= 0 && target < frames.length) showFrame(target);
        });
      }
      actions.append(zoom);
      if (media.type === 'presentation') {
        actions.append(link('Original PowerPoint ↓', media.path, { className: 'viewer-control', download: media.originalFilename }));
      } else if (media.type === 'comic') {
        actions.append(link('Original PDF ↗', media.path, { className: 'viewer-control', external: true }));
      }
      showFrame(0);
    }
    viewer.replaceChildren(shell);
    viewer.showModal();
    close.focus();
  }

  function makePolaroid(media, title, project) {
    const { statusLabel } = project;
    const card = node('div', { className: `memory-card memory-${media.type}` });
    const open = button('', 'polaroid');
    open.setAttribute('aria-haspopup', 'dialog');
    open.setAttribute('aria-label', [title, statusLabel, kindLabels[media.type]].filter(Boolean).join(' · '));
    const frame = node('span', { className: 'polaroid-frame' });
    const thumbnail = media.previewPath && `assets/previews/${media.previewPath.split('/').pop().replace(/\.[^.]+$/, '.webp')}`;
    if (thumbnail) frame.append(image(thumbnail, title, '', media.previewPath));
    else frame.append(node('span', { className: 'missing-media', text: 'Thumbnail unavailable' }));
    const caption = node('span', { className: 'polaroid-caption' },
      node('span', { className: 'caption-title', text: title }),
    );
    if (statusLabel) caption.append(node('span', { className: 'media-kind', text: statusLabel }));
    const control = button('Preview', 'preview-control', `Preview ${title}`);
    control.setAttribute('aria-pressed', 'false');
    open.append(frame, caption);
    card.append(open, control);

    function startPreview(explicit = false) {
      if (viewer.open || (!explicit && reducedMotion.matches && media.type !== 'image')) return;
      stopPreview();
      card.classList.add('previewing');
      control.textContent = 'Stop preview';
      control.setAttribute('aria-pressed', 'true');
      let video;
      let slide;
      let timer;
      preview = {
        card,
        explicit,
        stop() {
          card.classList.remove('previewing');
          control.textContent = 'Preview';
          control.setAttribute('aria-pressed', 'false');
          if (timer) window.clearInterval(timer);
          if (slide) {
            slide.removeAttribute('src');
            slide.remove();
          }
          if (video) {
            unloadMedia(video);
            video.remove();
          }
        },
      };
      if (media.type === 'video') {
        video = node('video', { attrs: { muted: '', playsinline: '', loop: '', preload: 'none', 'aria-hidden': 'true' } });
        video.muted = true;
        if (thumbnail) video.poster = thumbnail;
        frame.append(video);
        video.src = media.path;
        video.play().catch(() => video.remove());
      }
      const frames = media.slides || media.pages;
      if (frames?.length > 1) {
        slide = node('img', { className: 'preview-slide', attrs: { alt: '', 'aria-hidden': 'true' } });
        slide.addEventListener('error', () => { slide.hidden = true; });
        slide.addEventListener('load', () => { slide.hidden = false; });
        slide.src = frames[0].path;
        frame.append(slide);
        let index = 0;
        timer = window.setInterval(() => {
          index = (index + 1) % frames.length;
          slide.src = frames[index].path;
        }, 1400);
      }
    }

    card.addEventListener('pointerenter', event => {
      if (event.pointerType === 'mouse') startPreview();
    });
    card.addEventListener('pointerleave', event => {
      if (event.pointerType === 'mouse' && preview?.card === card && !preview.explicit) stopPreview();
    });
    control.addEventListener('click', () => {
      if (preview?.card === card) stopPreview();
      else startPreview(true);
    });
    open.addEventListener('click', () => openViewer(media, title, open, project));
    return card;
  }

  function makePage(projects) {
    const page = node('div', { className: 'memory-page' });
    for (const project of projects) {
      const pair = project.media.some(media => media.type === 'comic') && project.media.length > 1;
      const group = pair ? node('div', { className: 'memory-pair', attrs: { role: 'group', 'aria-label': project.title } }) : page;
      for (const media of project.media) {
        const title = project.media.length === 1 ? project.title : media.title;
        group.append(makePolaroid(media, title, project));
      }
      if (pair) page.append(group);
    }
    return page;
  }

  const split = Math.ceil(scrapbook.projects.length / 2);
  const spread = node('div', { className: 'scrapbook-spread' },
    makePage(scrapbook.projects.slice(0, split)),
    makePage(scrapbook.projects.slice(split)),
  );
  view.append(heading('Creative Memories', 'Fall 2026 Scrapbook',
    'The semester’s creative work, from an opening infographic to a film still in progress.'), spread, viewer);
}
