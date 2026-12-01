const FEED = 'https://lakeside-instagram.andrew-4e5.workers.dev/feed.json';
const MEDIA_ORIGIN = new URL(FEED).origin;

function safePost(item) {
  try {
    const post = new URL(item.url);
    const image = new URL(item.image);
    return post.protocol === 'https:' && post.hostname === 'www.instagram.com' &&
      /^\/p\/[\w-]+\/$/.test(post.pathname) && image.origin === MEDIA_ORIGIN &&
      image.pathname.startsWith('/media/') && Number.isFinite(Date.parse(item.timestamp));
  } catch { return false; }
}

async function showInstagram() {
  const grid = document.querySelector('#instagram-posts');
  const status = document.querySelector('#instagram-status');
  try {
    const response = await fetch(FEED, { signal: AbortSignal.timeout(12000) });
    if (!response.ok) throw new Error('Feed unavailable');
    const data = await response.json();
    const seen = new Set();
    const items = (Array.isArray(data.items) ? data.items : [])
      .filter(safePost)
      .sort((a, b) => Date.parse(b.timestamp) - Date.parse(a.timestamp))
      .filter(item => {
        if (seen.has(item.url)) return false;
        seen.add(item.url);
        return true;
      }).slice(0, 3);
    if (!items.length) throw new Error('Empty feed');
    for (const item of items) {
      const card = document.createElement('a');
      card.className = 'instagram-card';
      card.href = item.url;
      card.target = '_blank';
      card.rel = 'noopener noreferrer';
      card.setAttribute('aria-label', 'Open Instagram post: ' + (item.title || 'The Wash Company').slice(0, 120));
      const header = document.createElement('div');
      header.className = 'instagram-card-header';
      const avatar = document.createElement('img');
      avatar.src = 'assets/wash-company-logo.png';
      avatar.alt = '';
      const name = document.createElement('strong');
      name.textContent = 'thewashcomp';
      const more = document.createElement('span');
      more.textContent = '···';
      more.setAttribute('aria-hidden', 'true');
      header.append(avatar, name, more);
      const image = document.createElement('img');
      image.className = 'instagram-photo';
      image.src = item.image;
      image.alt = item.title || 'Latest from The Wash Company';
      image.loading = 'lazy';
      image.width = 600;
      image.height = 600;
      image.addEventListener('error', () => {
        image.remove();
        const unavailable = document.createElement('p');
        unavailable.className = 'instagram-photo instagram-unavailable';
        unavailable.textContent = 'View this post on Instagram';
        header.after(unavailable);
      }, { once: true });
      const footer = document.createElement('div');
      footer.className = 'instagram-card-footer';
      const date = document.createElement('time');
      date.dateTime = item.timestamp;
      date.textContent = new Date(item.timestamp).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
      const open = document.createElement('span');
      open.textContent = 'View post ↗';
      footer.append(date, open);
      card.append(header, image, footer);
      grid.append(card);
    }
    status.hidden = true;
  } catch {
    status.textContent = 'Our feed is taking a break. Visit @thewashcomp above for the latest.';
  } finally {
    grid.setAttribute('aria-busy', 'false');
  }
}
showInstagram();
