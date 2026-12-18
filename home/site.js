// The App Store links carry an App Store Connect campaign (`ct`): "web" as built, or the channel a link in a bio names
// in this page's address (dualody.app/?c=tt-capy), so App Analytics > Campaigns tells the channels apart.
// A browser too old for it keeps "web" and runs the rest of the page.
const campaign = (location.search.match(/[?&]c=([a-z0-9-]{1,40})(?:&|$)/) || [])[1];
if (campaign) {
  for (const link of document.querySelectorAll('a[href*="apps.apple.com"]')) {
    link.href = link.href.replace(/([?&]ct=)[^&]*/, '$1' + campaign);
  }
}

const find = selector => document.querySelector(selector);
const albums = find('.albums');
const more = find('.more');
const expandLabel = more.textContent;
albums.classList.add('brief');
more.hidden = false;
more.onclick = () => {
  const collapsed = albums.classList.toggle('brief');
  more.setAttribute('aria-expanded', String(!collapsed));
  more.textContent = collapsed ? expandLabel : 'Thu gọn';
  if (collapsed) {
    albums.querySelector('details[open]')?.removeAttribute('open');
    find('#kho-nhac').scrollIntoView();
  } else {
    albums.children[6].querySelector('summary').focus();
  }
};

// Keep one album visible even on browsers without grouped details.
for (const album of albums.querySelectorAll('details')) {
  album.ontoggle = () => {
    if (!album.open) return;
    for (const other of albums.querySelectorAll('details[open]')) {
      if (other !== album) other.open = false;
    }
    album.scrollIntoView({block:'nearest'});
  };
}

for (const step of document.querySelectorAll('.steps details')) {
  step.ontoggle = () => {
    if (!step.open) return;
    const screenshot = find('.phone img');
    screenshot.src = 'home/' + step.dataset.screen + '.webp';
    screenshot.alt = step.dataset.alt;
  };
}

const tracks = JSON.parse(find('#tracks').textContent);
const audio = find('audio');
const play = find('.play');
const seek = find('.wave input');
const statusMessage = find('.player small');
const lyric = find('.lyric');
const playIcon = play.innerHTML;
const pauseIcon = '<svg viewBox="0 0 32 32" aria-hidden="true"><path fill="currentColor" d="M6 5h7v22H6zM19 5h7v22h-7z"/></svg>';
let index = 0;
let lineIndex = -1;
const bars = Array.from({length:45}, (_, i) => {
  const bar = document.createElement('i');
  bar.style.height = (20 + (i * 83 % 37) + 43 * Math.sin(i * .43) ** 2) + '%';
  find('.bars').append(bar);
  return bar;
});

function clock(seconds) {
  const n = Math.round(seconds);
  return Math.floor(n / 60) + ':' + String(n % 60).padStart(2, '0');
}
function renderTime() {
  const track = tracks[index];
  const t = audio.currentTime;
  const total = audio.duration || track.duration;
  seek.max = total;
  seek.value = t;
  seek.setAttribute('aria-valuetext', clock(t) + ' trên ' + clock(total));
  find('.time').textContent = clock(t) + ' / ' + clock(total);
  bars.forEach((bar,i) => bar.classList.toggle('played', i < t / total * bars.length));
  if (t === 0 || audio.ended) {
    lyric.hidden = true;
    lineIndex = -1;
    return;
  }
  const cue = [...track.cues].reverse().find(([start]) => start <= t);
  const nextLine = cue ? cue[1] : 0;
  lyric.classList.toggle('sing-vi', Boolean(cue && t < cue[2]));
  lyric.classList.toggle('sing-zh', Boolean(cue && t >= cue[2] && t < cue[3]));
  if (nextLine === lineIndex) return;
  lineIndex = nextLine;
  const [vi, zh, syllables] = track.lines[lineIndex];
  find('.vi').textContent = vi;
  find('.lyric b').textContent = zh;
  find('.py').replaceChildren(...syllables.map(([text, tone]) => {
    const span = document.createElement('span');
    span.className = 't' + tone;
    span.textContent = text + ' ';
    return span;
  }));
  lyric.hidden = false;
}

function renderState() {
  const playing = !audio.paused;
  find('.stage').classList.toggle('playing', playing);
  play.innerHTML = playing ? pauseIcon : playIcon;
  play.setAttribute('aria-label', (playing ? 'Tạm dừng ' : 'Nghe thử ') + tracks[index].title);
  find('.track-info strong').textContent = tracks[index].title;
}
async function start() {
  find('.hint').hidden = true;
  statusMessage.textContent = '';
  try {
    await audio.play();
  } catch (error) {
    if (error.name === 'AbortError') return;
    statusMessage.textContent = 'Chưa phát được nhạc. Bạn thử lại nhé.';
    lyric.hidden = true;
    renderState();
  }
}
play.onclick = () => audio.paused ? start() : audio.pause();
function playTrack(nextIndex) {
  index = nextIndex;
  audio.src = 'home/' + tracks[index].id + '.mp3';
  lineIndex = -1;
  lyric.hidden = true;
  renderState();
  renderTime();
  start();
}
find('.next').onclick = () => playTrack((index + 1) % tracks.length);
for (const button of document.querySelectorAll('[data-sample]')) {
  button.hidden = false;
  button.onclick = () => {
    playTrack(tracks.findIndex(t => t.id === button.dataset.sample));
    play.focus({preventScroll:true});
    find('.stage').scrollIntoView({block:'center', behavior:'instant'});
  };
}
seek.oninput = () => {
  if (audio.readyState === 0) audio.load();
  audio.currentTime = Number(seek.value);
  renderTime();
};
audio.onplay = audio.onpause = renderState;
audio.ontimeupdate = audio.onloadedmetadata = renderTime;
audio.onended = () => { renderTime(); renderState(); };
renderTime();
renderState();
audio.hidden = true;
find('.player').hidden = false;
