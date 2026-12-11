import { button, dataset, heading, image, link, node, openDetail, unloadMedia } from './shared.js';

function timeLabel(seconds) {
  if (!Number.isFinite(seconds)) return '–:––';
  const whole = Math.floor(seconds);
  return `${Math.floor(whole / 60)}:${String(whole % 60).padStart(2, '0')}`;
}

function range(label, max, value, className, step = '1') {
  return node('input', { className, attrs: { type: 'range', min: '0', max, value, step, 'aria-label': label } });
}

export async function render(view, signal) {
  const tracks = await dataset('audio', signal);
  if (signal.aborted) return;
  view.classList.add('record-sleeve');
  view.append(heading('The Firehose Sessions — Fall 2026', '',
    'Original songs, music from H.Y.P.E., and a course podcast, collected in one semester soundtrack.'));

  const inserts = node('div', { className: 'sleeve-inserts' });
  for (const [label, title, path] of [
    ['Trading cards', 'Firehose Trading Cards', 'assets/images/firehose-trading-cards.png'],
    ['Sticker sheet', 'Firehose Sticker Sheet', 'assets/images/firehose-sticker-sheet.png'],
  ]) {
    const control = button('', 'sleeve-insert');
    control.setAttribute('aria-haspopup', 'dialog');
    control.append(image(path, ''), node('span', { text: label }));
    control.addEventListener('click', () => {
      openDetail(view, signal, control, {
        title, className: 'sheet-viewer', closeLabel: `Close ${label.toLowerCase()}`,
      }, node('div', { className: 'sleeve-sheet' },
        image(path, title),
        node('div', { className: 'viewer-actions' }, link('Open full-size artwork ↗', path, { className: 'viewer-control', external: true })),
      ));
    });
    inserts.append(control);
  }
  const album = node('div', { className: 'album-art' },
    image('assets/images/firehose-album-cover.png', 'Original Sippin’ From the Firehose album cover', 'album-cover'),
    inserts,
  );
  const player = node('div', { className: 'player' });
  const audio = node('audio', { attrs: { preload: 'metadata' } });
  const currentTitle = node('p', { className: 'current-track', attrs: { 'aria-live': 'polite' } });
  const status = node('p', { className: 'media-status', attrs: { role: 'status' } });
  const seek = range('Playback position', '0', '0', 'seek');
  seek.disabled = true;
  const elapsed = node('span', { text: '0:00' });
  const duration = node('span', { text: '–:––' });
  const previous = button('◀', 'transport-button', 'Previous track');
  const play = button('▶', 'transport-button transport-play', 'Play');
  const next = button('▶', 'transport-button', 'Next track');
  const volume = range('Volume', '1', '0.8', 'volume', '0.01');
  audio.volume = Number(volume.value);
  let selected = 0;
  let playbackRequest = 0;
  const trackButtons = [];

  function refreshTime() {
    const ready = Number.isFinite(audio.duration) && audio.duration > 0;
    seek.disabled = !ready;
    seek.max = ready ? Math.ceil(audio.duration) : 0;
    seek.value = audio.currentTime;
    elapsed.textContent = timeLabel(audio.currentTime);
    duration.textContent = timeLabel(audio.duration);
    seek.setAttribute('aria-valuetext', ready ? `${elapsed.textContent} of ${duration.textContent}` : 'Duration unavailable');
  }

  function refreshPlay() {
    play.textContent = audio.paused ? '▶' : 'Ⅱ';
    play.setAttribute('aria-label', audio.paused ? 'Play' : 'Pause');
  }

  async function startPlayback() {
    const request = ++playbackRequest;
    status.textContent = '';
    try {
      await audio.play();
    } catch (error) {
      if (!signal.aborted && request === playbackRequest && error.name !== 'AbortError') {
        status.textContent = 'Playback could not start. Try Play again.';
      }
    }
  }

  function selectTrack(index, shouldPlay) {
    playbackRequest++;
    selected = (index + tracks.length) % tracks.length;
    const track = tracks[selected];
    audio.pause();
    audio.src = track.path;
    currentTitle.textContent = track.title;
    status.textContent = '';
    for (const [position, trackButton] of trackButtons.entries()) {
      trackButton.setAttribute('aria-current', position === selected ? 'true' : 'false');
    }
    refreshTime();
    refreshPlay();
    if (shouldPlay) startPlayback();
  }

  function move(offset) {
    selectTrack(selected + offset, !audio.paused);
  }

  audio.addEventListener('loadedmetadata', refreshTime);
  audio.addEventListener('durationchange', refreshTime);
  audio.addEventListener('timeupdate', refreshTime);
  audio.addEventListener('play', refreshPlay);
  audio.addEventListener('pause', refreshPlay);
  audio.addEventListener('ended', refreshPlay);
  audio.addEventListener('error', () => {
    if (!signal.aborted) status.textContent = 'This audio file is currently unavailable.';
  });
  signal.addEventListener('abort', () => unloadMedia(audio), { once: true });
  seek.addEventListener('input', () => {
    if (Number.isFinite(audio.duration)) audio.currentTime = Math.min(Number(seek.value), audio.duration);
  });
  volume.addEventListener('input', () => { audio.volume = Number(volume.value); });
  play.addEventListener('click', () => {
    if (audio.paused) startPlayback();
    else {
      playbackRequest++;
      audio.pause();
    }
  });
  previous.addEventListener('click', () => move(-1));
  next.addEventListener('click', () => move(1));

  const list = node('ol', { className: 'tracklist' });
  const bonus = node('section', { className: 'bonus-track' }, node('h3', { className: 'eyebrow', text: 'Bonus Track · Podcast' }));
  for (const [index, track] of tracks.entries()) {
    const control = button(track.title, 'track-button');
    control.addEventListener('click', () => {
      if (index === selected) startPlayback();
      else selectTrack(index, true);
    });
    trackButtons.push(control);
    if (track.kind === 'podcast') bonus.append(control);
    else list.append(node('li', {}, control));
  }

  player.append(audio, currentTitle,
    seek,
    node('div', { className: 'time-display' }, elapsed, duration),
    node('div', { className: 'transport' },
      node('div', { className: 'transport-main' }, previous, play, next),
      node('label', { className: 'volume-control' }, node('span', { text: 'Volume' }), volume),
    ),
    status, list, bonus,
  );
  view.append(node('div', { className: 'album-layout' }, album, player));
  selectTrack(0, false);
}
