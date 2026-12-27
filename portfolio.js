const projects = [...(window.portfolioProjects ?? []), ...(window.portfolioResearch ?? [])];
const projectBySlug = new Map(projects.map((project) => [project.slug, project]));
const workProjects = projects.filter((project) => !project.thesis && !project.freelance);
const grid = document.querySelector('#project-grid');
const freelanceGrid = document.querySelector('#freelance-grid');
const thesisGrid = document.querySelector('#thesis-grid');
const filters = document.querySelector('#project-filters');
const status = document.querySelector('#project-count');
const dialog = document.querySelector('#project-dialog');
const dialogContent = document.querySelector('#dialog-content');
const categoryLabel = document.querySelector('#dialog-category');
const closeButton = document.querySelector('#dialog-close');

let activeProject = null;
let returnFocus = null;

function node(tag, className = '', text = '') {
  const element = document.createElement(tag);
  if (className) element.className = className;
  if (text) element.textContent = text;
  return element;
}

function icon(text, className = '') {
  const element = node('span', className, `${text}\uFE0E`);
  element.setAttribute('aria-hidden', 'true');
  return element;
}

function image(asset, loading = 'lazy') {
  const element = node('img');
  element.src = asset.src;
  element.alt = asset.alt;
  element.loading = loading;
  element.decoding = 'async';
  if (asset.position) element.style.objectPosition = asset.position;
  return element;
}

function fillFigure(figure, asset, loading) {
  const fullSize = node('a');
  fullSize.href = asset.src;
  fullSize.target = '_blank';
  fullSize.rel = 'noopener';
  fullSize.setAttribute('aria-label', `Open full-size image: ${asset.alt}`);
  fullSize.append(image(asset, loading));
  figure.append(fullSize);
  if (asset.caption) {
    const caption = node('figcaption', '', asset.caption);
    if (asset.source) {
      const source = node('a', 'figure-source', 'Source');
      source.href = asset.source;
      source.target = '_blank';
      source.rel = 'noopener';
      caption.append(' · ', source);
    }
    figure.append(caption);
  }
  return figure;
}

function projectCard(project) {
  const card = node('article', 'project-card');
  card.dataset.category = project.category;

  const link = node('a', 'project-link');
  link.href = `#project-${project.slug}`;
  link.setAttribute('aria-haspopup', 'dialog');
  link.setAttribute('aria-labelledby', `card-${project.slug}`);

  if (project.cover) {
    const media = node('div', 'project-media');
    media.append(image(project.cover, 'lazy'));
    link.append(media);
  }

  const body = node('div', 'project-body');
  const title = node('h3', 'project-title', project.title);
  title.id = `card-${project.slug}`;
  body.append(
    node('p', 'project-meta', [project.category, project.location].filter(Boolean).join(' · ')),
    title,
    node('p', 'project-description', project.description),
    icon('↗', 'project-arrow'),
  );

  link.append(body);
  card.append(link);
  return card;
}

function filterProjects(category) {
  let visible = 0;
  for (const card of grid.children) {
    card.hidden = category !== 'All work' && card.dataset.category !== category;
    if (!card.hidden) visible += 1;
  }
  for (const option of filters.children) {
    option.setAttribute('aria-pressed', String(option.textContent === category));
  }
  status.textContent = `${visible} ${visible === 1 ? 'project' : 'projects'} shown`;
}

function buildProjectIndex() {
  grid.append(...workProjects.map(projectCard));
  freelanceGrid.append(...projects.filter((project) => project.freelance).map(projectCard));
  thesisGrid.append(...projects.filter((project) => project.thesis).map(projectCard));
  if (workProjects.length < 2) return;

  const categories = ['All work', ...new Set(workProjects.map((project) => project.category))];
  for (const category of categories) {
    const option = node('button', 'filter-button', category);
    option.type = 'button';
    option.addEventListener('click', () => filterProjects(category));
    filters.append(option);
  }
  filters.hidden = false;
  filterProjects('All work');
}

function bindHeroAssembly() {
  const model = document.querySelector('.hero-model');
  if (!model) return;

  const hero = model.closest('.hero-band');
  const track = hero.querySelector('.hero-scroll-track');
  const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)');
  let frame = 0;

  function draw() {
    frame = 0;
    if (reduceMotion.matches) {
      model.style.removeProperty('--assembly');
      return;
    }

    const distance = track.offsetHeight || 580;
    const travel = -hero.getBoundingClientRect().top / distance;
    const progress = Math.min(1, Math.max(0, (travel - .06) / .76));
    model.style.setProperty('--assembly', progress * progress * (3 - 2 * progress));
  }

  function schedule() {
    if (!frame) frame = requestAnimationFrame(draw);
  }

  window.addEventListener('scroll', schedule, { passive: true });
  window.addEventListener('resize', schedule);
  reduceMotion.addEventListener('change', schedule);
  draw();
}

function renderProject(project) {
  categoryLabel.textContent = project.category;
  const heading = node('h2', 'dialog-heading', project.title);
  heading.id = 'dialog-title';

  const details = node('dl', 'dialog-details');
  for (const [label, value] of [['Location', project.location], ['Date', project.period], ['Context', project.context]]) {
    if (!value) continue;
    const detail = node('div', 'detail-group');
    detail.append(node('dt', '', label), node('dd', '', value));
    details.append(detail);
  }

  dialogContent.replaceChildren(heading, node('p', 'dialog-lead', project.description));
  if (details.children.length) dialogContent.append(details);
  if (project.website) {
    const website = node('a', 'button button-quiet dialog-section', 'Open thesis website');
    website.href = project.website;
    website.target = '_blank';
    website.rel = 'noopener';
    website.append(icon('↗'));
    dialogContent.append(website);
  }
  if (project.summary) dialogContent.append(node('p', 'dialog-summary', project.summary));
  if (project.video) {
    const video = node('video', 'project-video');
    video.src = project.video.src;
    video.poster = project.video.poster;
    video.controls = true;
    video.playsInline = true;
    video.preload = 'metadata';
    video.setAttribute('aria-label', project.video.label);
    dialogContent.append(video);
  } else if (project.cover) {
    dialogContent.append(fillFigure(node('figure', 'dialog-media'), project.cover, 'eager'));
  }

  for (const section of project.sections) {
    const block = node('section', 'dialog-section');
    if (section.heading) block.append(node('h3', '', section.heading));
    block.append(...section.paragraphs.map((paragraph) => node('p', '', paragraph)));
    dialogContent.append(block);
  }

  if (project.related?.length) {
    const related = node('ul', 'project-related');
    for (const item of project.related) {
      const link = node('a', '', item.label);
      link.href = item.href;
      const entry = node('li');
      entry.append(link);
      related.append(entry);
    }
    dialogContent.append(related);
  }

  if (project.documents?.length) {
    const documents = node('div', 'project-documents');
    documents.setAttribute('aria-label', 'Drawing sets and reports');
    for (const report of project.documents) {
      const link = node('a', 'button button-quiet', report.title);
      link.href = report.src;
      link.target = '_blank';
      link.rel = 'noopener';
      link.append(icon('↗'));
      documents.append(link);
    }
    dialogContent.append(documents);
  }

  if (project.gallery.length) {
    const gallery = node('section', 'dialog-section');
    const figures = node('div', 'dialog-gallery');
    for (const asset of project.gallery) {
      const figure = fillFigure(node('figure', asset.sheet ? 'full-sheet' : ''), asset);
      figures.append(figure);
    }
    gallery.append(node('h3', '', 'Project drawings and images'), figures);
    dialogContent.append(gallery);
  }
}

function syncProject() {
  const hash = window.location.hash;
  const project = hash.startsWith('#project-') ? projectBySlug.get(hash.slice(9)) : null;
  if (project?.slug !== activeProject) dialogContent.querySelector('video')?.pause();
  if (!project) {
    activeProject = null;
    if (dialog.open) dialog.close();
    return;
  }

  if (activeProject !== project.slug) {
    renderProject(project);
    activeProject = project.slug;
  }
  if (!dialog.open) dialog.showModal();
  dialog.scrollTop = 0;
  closeButton.focus({ preventScroll: true });
}

function closeProject() {
  if (!activeProject) return;
  const project = projectBySlug.get(activeProject);
  const section = project.thesis ? '#thesis' : project.freelance ? '#freelance' : '#work';
  if (history.state?.portfolioProject === activeProject) {
    history.back();
    return;
  }
  history.replaceState(null, '', section);
  syncProject();
  document.querySelector(section).scrollIntoView();
}

document.addEventListener('click', (event) => {
  const link = event.target.closest('a[aria-haspopup="dialog"]');
  if (!link || !projectBySlug.has(link.hash.slice(9))) return;
  if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
  event.preventDefault();
  returnFocus = link;
  history.pushState({ portfolioProject: link.hash.slice(9) }, '', link.hash);
  syncProject();
});

closeButton.addEventListener('click', closeProject);
dialog.addEventListener('cancel', (event) => {
  event.preventDefault();
  closeProject();
});
dialog.addEventListener('close', () => {
  returnFocus?.focus({ preventScroll: true });
  returnFocus = null;
});
window.addEventListener('hashchange', syncProject);

buildProjectIndex();
bindHeroAssembly();
syncProject();
