const RESERVED_SLUGS = new Set([
  'index.html', '404.html', 'images', 'data',
]);

function getPageSlug() {
  const parts = window.location.pathname.split('/').filter(Boolean);
  const baseParts = window.SITE_BASE ? window.SITE_BASE.split('/').filter(Boolean) : [];
  const rest = parts.slice(baseParts.length);
  for (let i = rest.length - 1; i >= 0; i--) {
    const seg = rest[i];
    if (!seg.includes('.') && !RESERVED_SLUGS.has(seg)) {
      return decodeURIComponent(seg);
    }
  }
  return '';
}

function extractYoutubeId(url) {
  if (!url) return null;
  const match = url.match(/(?:youtube\.com\/watch\?v=|youtu\.be\/|youtube\.com\/embed\/)([a-zA-Z0-9_-]{11})/);
  return match ? match[1] : null;
}

function escapeHtml(str) {
  const div = document.createElement('div');
  div.textContent = str;
  return div.innerHTML;
}

function homeUrl() {
  return window.SITE_BASE ? `${window.SITE_BASE}/` : '/';
}

const videoWrapper = document.getElementById('videoWrapper');
const tmiList = document.getElementById('tmiList');
const pageTitle = document.getElementById('pageTitle');
const pageSlug = getPageSlug();

function renderVideo(youtubeId) {
  if (youtubeId) {
    videoWrapper.innerHTML = `
      <div class="video-frame video-embed">
        <iframe
          src="https://www.youtube.com/embed/${youtubeId}?rel=0&modestbranding=1"
          title="영상"
          allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
          allowfullscreen
        ></iframe>
      </div>
    `;
    return;
  }

  videoWrapper.innerHTML = `
    <button class="video-frame" type="button" aria-label="영상 재생" disabled>
      <div class="video-poster" style="background-image: url('https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?w=1280&h=720&fit=crop')"></div>
      <div class="video-overlay"></div>
      <div class="play-btn">
        <svg width="28" height="28" viewBox="0 0 24 24" fill="currentColor"><path d="M8 5v14l11-7z"/></svg>
      </div>
    </button>
    <p class="video-placeholder-msg">영상이 아직 등록되지 않았습니다.</p>
  `;
}

function renderTmi(items) {
  if (!items.length) {
    tmiList.innerHTML = '<p class="tmi-empty">등록된 TMI가 없습니다.</p>';
    return;
  }

  tmiList.innerHTML = items.map((item) => `
    <details class="accordion-item">
      <summary>${escapeHtml(item.question)}</summary>
      <p>${escapeHtml(item.answer)}</p>
    </details>
  `).join('');
}

function renderPage(page) {
  document.title = `${page.title} — Guleungda Easter egg`;
  pageTitle.textContent = page.title;
  renderVideo(extractYoutubeId(page.youtubeUrl));
  renderTmi(page.tmi || []);
}

async function loadPage() {
  try {
    const res = await fetch(siteUrl('data/pages.json'));
    if (!res.ok) throw new Error();
    const pages = await res.json();

    if (!pages.length) {
      pageTitle.textContent = '등록된 페이지가 없습니다';
      return;
    }

    const page = pageSlug
      ? pages.find((p) => p.slug === pageSlug)
      : pages[0];

    if (!page) {
      document.body.innerHTML = `
        <main class="error-page">
          <div class="container">
            <h1 class="error-title">페이지를 찾을 수 없습니다</h1>
            <p class="error-desc"><a href="${homeUrl()}">홈으로 돌아가기</a></p>
          </div>
        </main>
      `;
      return;
    }

    renderPage(page);
  } catch {
    pageTitle.textContent = '불러오기 오류';
  }
}

loadPage();

const subNav = document.getElementById('subNav');
if (subNav) {
  const navLinks = subNav.querySelectorAll('.sub-nav-inner a');
  const indicator = document.getElementById('navIndicator');
  const sections = [...navLinks].map((link) => document.querySelector(link.getAttribute('href')));

  function updateIndicator(activeLink) {
    const navRect = subNav.querySelector('.sub-nav-inner').getBoundingClientRect();
    const linkRect = activeLink.getBoundingClientRect();
    indicator.style.width = `${linkRect.width}px`;
    indicator.style.transform = `translateX(${linkRect.left - navRect.left}px)`;
  }

  function setActiveLink(link) {
    navLinks.forEach((l) => l.classList.remove('active'));
    link.classList.add('active');
    updateIndicator(link);
  }

  navLinks.forEach((link) => {
    link.addEventListener('click', () => setActiveLink(link));
  });

  const observer = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          const link = subNav.querySelector(`a[href="#${entry.target.id}"]`);
          if (link) setActiveLink(link);
        }
      });
    },
    { rootMargin: '-40% 0px -50% 0px' },
  );

  sections.forEach((sec) => {
    if (sec) observer.observe(sec);
  });

  window.addEventListener('load', () => {
    const active = subNav.querySelector('.active');
    if (active) updateIndicator(active);
  });

  window.addEventListener('resize', () => {
    const active = subNav.querySelector('.active');
    if (active) updateIndicator(active);
  });
}
