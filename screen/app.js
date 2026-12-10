import { profile, projects } from './projects.js';

// Tiny hash router: #/ (work), #/p/<id> (one project), #/about.
const nav = document.getElementById('nav');
const app = document.getElementById('app');

const esc = (s) =>
  String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const host = (url) => new URL(url).hostname.replace(/^www\./, '');
const external = (href) => (href.startsWith('http') ? ' target="_blank" rel="noopener"' : '');
const repeat = (n, html) => html.repeat(n);

// ---------- drawn placeholder covers: a tiny browser window showing that kind of site

const LAYOUTS = {
  video: () => `
    <div class="v-top"><span class="logo"></span><span class="search"></span><span class="dot"></span></div>
    <div class="v-grid">${repeat(8, '<span></span>')}</div>`,
  code: () => `
    <div class="g-top"><span class="logo"></span><span class="line"></span><span class="btn"></span></div>
    <div class="g-body">
      <div class="g-files">${repeat(6, '<span class="row"><i></i><b></b></span>')}</div>
      <div class="g-side"><span class="line w80"></span><span class="line w60"></span><span class="line w70"></span><span class="chip"></span></div>
    </div>`,
  profile: () => `
    <div class="p-banner"></div>
    <div class="p-head">
      <span class="avatar"></span>
      <span class="lines"><span class="line w40"></span><span class="line w70"></span></span>
      <span class="btn"></span>
    </div>
    <div class="p-cards">${repeat(3, '<span class="pc"><span class="line w70"></span><span class="line w50"></span></span>')}</div>`,
};

function cover(p) {
  if (p.image) return `<div class="cover"><img src="${esc(p.image)}" alt="" /></div>`;
  const { layout, accent } = p.cover;
  return `
    <div class="cover cover-${layout}" style="--accent: ${esc(accent)}" aria-hidden="true">
      <div class="cover-bar"><i></i><i></i><i></i><span>${esc(host(p.site))}</span></div>
      <div class="cover-page">${LAYOUTS[layout]()}</div>
    </div>`;
}

// ---------- views

function navView(route) {
  const link = (href, label, active) => `<a href="${href}"${active ? ' class="active"' : ''}>${label}</a>`;
  const email = profile.links.find((l) => l.href.startsWith('mailto:'));
  return `
    <a class="brand" href="#/">${esc(profile.name)}</a>
    <nav>
      ${link('#/', 'Work', route !== 'about')}
      ${link('#/about', 'About', route === 'about')}
      ${email ? link(esc(email.href), 'Contact') : ''}
    </nav>`;
}

function card(p, i) {
  return `
    <a class="card" href="#/p/${esc(p.id)}">
      ${cover(p)}
      <div class="card-text">
        <div class="card-head"><h3>${esc(p.title)}</h3><span class="num">${String(i + 1).padStart(2, '0')}</span></div>
        <p>${esc(p.blurb)}</p>
        <ul class="tags">${p.tags.map((t) => `<li>${esc(t)}</li>`).join('')}</ul>
      </div>
    </a>`;
}

function homeView() {
  return `
    <section class="hero">
      <p class="eyebrow">${esc(profile.role)}</p>
      <h1>Hi, I’m ${esc(profile.name)}.</h1>
      <p class="lede">${esc(profile.intro)}</p>
    </section>
    <section>
      <h2 class="section-title">Selected work</h2>
      <div class="grid">${projects.map(card).join('')}</div>
    </section>
    ${footer()}`;
}

// The real site, running inside the page. In the 3D scene it only takes input in full
// screen (see html[data-mode] in style.css), so at the desk a click still zooms in.
function liveSite(p) {
  return `
    <div class="live">
      <div class="live-bar"><i></i><i></i><i></i><span>${esc(host(p.site))}</span></div>
      <iframe src="${esc(p.site)}" title="${esc(p.title)}" loading="lazy"></iframe>
    </div>`;
}

function projectView(p) {
  const next = projects[(projects.indexOf(p) + 1) % projects.length];
  const meta = [p.year, ...p.tags].filter(Boolean).map(esc).join(' · ');
  return `
    <a class="back" href="#/">← All projects</a>
    <header class="detail-head">
      <div>
        <p class="eyebrow">${meta}</p>
        <h1>${esc(p.title)}</h1>
        <p class="lede">${esc(p.blurb)}</p>
      </div>
      <a class="button" href="${esc(p.site)}" target="_blank" rel="noopener">Visit site ↗</a>
    </header>
    ${p.embed ? liveSite(p) : cover(p)}
    <div class="detail-body">
      <section><h2>Overview</h2><p>${esc(p.overview)}</p></section>
      <section><h2>My role</h2><p>${esc(p.role)}</p></section>
      <section><h2>Highlights</h2><ul>${p.highlights.map((h) => `<li>${esc(h)}</li>`).join('')}</ul></section>
    </div>
    <a class="next" href="#/p/${esc(next.id)}"><span>Next project</span>${esc(next.title)} →</a>
    ${footer()}`;
}

function aboutView() {
  return `
    <section class="hero">
      <p class="eyebrow">About</p>
      <h1>${esc(profile.name)}</h1>
      <p class="lede">${esc(profile.about)}</p>
    </section>
    <ul class="link-list">
      ${profile.links.map((l) => `<li><a href="${esc(l.href)}"${external(l.href)}>${esc(l.label)} ↗</a></li>`).join('')}
    </ul>
    ${footer()}`;
}

function footer() {
  return `
    <footer class="footer">
      <span>© ${new Date().getFullYear()} ${esc(profile.name)}</span>
      <span>${profile.links.map((l) => `<a href="${esc(l.href)}"${external(l.href)}>${esc(l.label)}</a>`).join('')}</span>
    </footer>`;
}

// ---------- router

function render() {
  const [, route, id] = location.hash.split('/');
  const project = route === 'p' && projects.find((p) => p.id === id);
  nav.innerHTML = navView(route);
  app.innerHTML = project ? projectView(project) : route === 'about' ? aboutView() : homeView();
  document.title = project ? `${project.title} · ${profile.name}` : profile.name;
  window.scrollTo(0, 0);
  app.classList.remove('enter');
  void app.offsetWidth; // restart the fade-in
  app.classList.add('enter');
}

window.addEventListener('hashchange', render);
render();
