const menu = document.querySelector('.menu');
const navigation = document.querySelector('#navigation');
const projects = document.querySelector('.projects');
const viewButtons = document.querySelectorAll('[data-view]');
const expand = document.querySelector('.expand');
const form = document.querySelector('.lead-form');
const statusLine = form.querySelector('.status');
const submit = form.querySelector('button[type="submit"]');
const translations = [...document.querySelectorAll('[data-en], [data-label]')].map(element => ({
  element,
  attribute: element.hasAttribute('data-label'),
  original: element.getAttribute('aria-label') ?? element.textContent
}));

const messages = {
  ru: {
    title: document.title,
    description: document.querySelector('meta[name=description]').content,
    more: 'Показать все 15 проектов',
    less: 'Свернуть галерею',
    sending: 'Отправляем заявку…',
    success: 'Заявка отправлена. Владимир свяжется с вами.',
    failure: 'Заявку отправить не удалось. Попробуйте ещё раз, позвоните или напишите в MAX.'
  },
  en: {
    title: 'ARELT — Websites and apps for business',
    description: 'ARELT web studio. Websites, online stores and CRM systems. Browse our projects and pricing.',
    more: 'Show all 15 projects',
    less: 'Show fewer projects',
    sending: 'Sending your request…',
    success: 'Request sent. Vladimir will contact you shortly.',
    failure: 'Could not send your request. Try again, call or message us via MAX.'
  }
};

let language = 'ru';
let refreshServices;
let formState = '';
function renderStatus(state) {
  formState = state;
  statusLine.dataset.state = state;
  statusLine.textContent = messages[language][state] || '';
}

function updateGalleryButton() {
  const expanded = projects.classList.contains('expanded');
  expand.setAttribute('aria-expanded', String(expanded));
  expand.querySelector('span').textContent = messages[language][expanded ? 'less' : 'more'];
}

function setLanguage(value) {
  language = value === 'en' ? 'en' : 'ru';
  const english = language === 'en';
  document.documentElement.lang = language;
  document.title = messages[language].title;
  document.querySelector('meta[name=description]').content = messages[language].description;
  for (const { element, attribute, original } of translations) {
    if (attribute) element.setAttribute('aria-label', english ? element.dataset.label : original);
    else element.textContent = english ? element.dataset.en : original;
  }
  document.querySelectorAll('[data-page]').forEach(link => {
    const page = link.dataset.page;
    link.href = page + (english ? '-en' : '') + (page === 'price' ? '/' : '.html');
  });
  document.querySelectorAll('[data-service]').forEach(link => {
    link.href = (english ? 'services-en/' : 'services/') + link.dataset.service + '/';
  });
  document.querySelectorAll('[data-language]').forEach(button => {
    button.setAttribute('aria-pressed', String(button.dataset.language === language));
  });
  updateGalleryButton();
  refreshServices?.();
  renderStatus(formState);
  try { localStorage.setItem('arelt-language', language); } catch { /* Storage is optional. */ }
}

const address = new URL(location.href);
let initial = address.searchParams.get('lang');
try {
  initial ||= localStorage.getItem('arelt-language') || localStorage.getItem('kodvolt-language');
} catch { /* Use the page language. */ }
setLanguage(initial);
if (address.searchParams.has('lang')) {
  address.searchParams.delete('lang');
  history.replaceState(null, '', address);
}
document.querySelectorAll('[data-language]').forEach(button => {
  button.addEventListener('click', () => setLanguage(button.dataset.language));
});

function setMenu(open) {
  menu.setAttribute('aria-expanded', String(open));
  navigation.classList.toggle('open', open);
  if (open) navigation.querySelector('a').focus();
}
menu.addEventListener('click', () => setMenu(!navigation.classList.contains('open')));
document.addEventListener('click', event => {
  if (!menu.contains(event.target)) setMenu(false);
});
document.addEventListener('keydown', event => {
  if (event.key === 'Escape' && navigation.classList.contains('open')) {
    setMenu(false);
    menu.focus();
  }
});
document.addEventListener('focusin', event => {
  if (!event.target.closest('.bar')) setMenu(false);
});
window.matchMedia('(max-width: 930px)').addEventListener('change', () => setMenu(false));

viewButtons.forEach(button => {
  button.addEventListener('click', () => {
    const list = button.dataset.view === 'list';
    projects.classList.toggle('list', list);
    expand.hidden = list;
    viewButtons.forEach(item => item.setAttribute('aria-pressed', String(item === button)));
  });
});
expand.addEventListener('click', () => {
  const expanded = projects.classList.toggle('expanded');
  updateGalleryButton();
  if (expanded) projects.children[3].querySelector('a').focus({ preventScroll: true });
  else document.querySelector('#works').scrollIntoView();
});

const requestedService = address.searchParams.get('service');
const selectedService = Array.from(form.elements.siteType.options)
  .find(option => option.dataset.slug === requestedService);
if (selectedService) selectedService.selected = true;
refreshServices = createServicePicker(form.elements.siteType);
if (location.hash === '#mobile-order') document.querySelector('#order').scrollIntoView();

// Keep the native select as the form value and as a fallback without JavaScript.
function createServicePicker(select) {
  const label = document.getElementById('service-label');
  const trigger = document.createElement('button');
  trigger.type = 'button';
  trigger.className = 'service-trigger';
  trigger.id = 'service-trigger';
  trigger.setAttribute('role', 'combobox');
  trigger.setAttribute('aria-expanded', 'false');
  trigger.setAttribute('aria-labelledby', label.id);
  trigger.setAttribute('aria-controls', 'service-options');
  trigger.innerHTML = '<span></span><span class="service-price"></span>' +
    '<svg class="icon" aria-hidden="true" viewBox="0 0 24 24"><path d="m6 9 6 6 6-6"/></svg>';

  const list = document.createElement('div');
  list.id = 'service-options';
  list.className = 'service-options';
  list.hidden = true;
  list.setAttribute('role', 'listbox');
  list.setAttribute('aria-labelledby', label.id);
  const items = [];
  const groups = new Map();
  for (const option of select.options) {
    const group = option.closest('optgroup');
    if (group && !groups.has(group)) {
      const section = document.createElement('div');
      section.setAttribute('role', 'group');
      const heading = document.createElement('div');
      heading.className = 'service-category';
      heading.id = 'service-category-' + groups.size;
      section.setAttribute('aria-labelledby', heading.id);
      section.append(heading);
      groups.set(group, section);
      list.append(section);
    }
    const row = document.createElement('div');
    row.id = 'service-option-' + option.index;
    row.className = 'service-option';
    row.setAttribute('role', 'option');
    row.dataset.index = option.index;
    row.innerHTML = '<span></span><span class="service-price"></span>' +
      '<svg class="icon" aria-hidden="true" viewBox="0 0 24 24"><path d="m5 12 4 4 10-10"/></svg>';
    (groups.get(group) || list).append(row);
    items.push(row);
  }
  select.after(trigger);
  document.body.append(list);
  label.htmlFor = trigger.id;
  select.hidden = true;

  let current = 0;
  let prefix = '';
  let lastKey = 0;
  function refresh() {
    for (const [group, section] of groups) {
      group.label = language === 'en' ? group.dataset.enLabel : group.dataset.ruLabel;
      section.firstChild.textContent = group.label;
    }
    for (const option of select.options) {
      const row = items[option.index];
      row.setAttribute('aria-selected', String(option.selected));
      const amount = language === 'en' ? option.dataset.priceEn : option.dataset.priceRu;
      row.children[0].textContent = option.text;
      row.children[1].textContent = amount;
      if (option.selected) {
        trigger.children[0].textContent = option.text;
        trigger.children[1].textContent = amount;
      }
    }
  }
  function focusRow(index) {
    items[current].classList.remove('highlight');
    current = Math.max(0, Math.min(index, items.length - 1));
    const row = items[current];
    row.classList.add('highlight');
    trigger.setAttribute('aria-activedescendant', row.id);
    const top = row.offsetTop;
    const bottom = top + row.offsetHeight;
    if (top < list.scrollTop) list.scrollTop = top - 6;
    if (bottom > list.scrollTop + list.clientHeight) list.scrollTop = bottom - list.clientHeight + 6;
  }
  function close() {
    list.hidden = true;
    trigger.setAttribute('aria-expanded', 'false');
    trigger.removeAttribute('aria-activedescendant');
    prefix = '';
    window.removeEventListener('scroll', place);
    window.removeEventListener('resize', place);
  }
  function place() {
    const box = trigger.getBoundingClientRect();
    const top = document.querySelector('.nav').getBoundingClientRect().bottom;
    const below = window.innerHeight - box.bottom - 20;
    const above = box.top - top - 20;
    if (box.bottom < top || box.top > window.innerHeight) return close();
    const up = below < 340 && above > below;
    list.classList.toggle('above', up);
    list.style.width = box.width + 'px';
    list.style.left = box.left + 'px';
    list.style.maxHeight = Math.min(398, up ? above : below) + 'px';
    list.style.top = up ? 'auto' : box.bottom + 8 + 'px';
    list.style.bottom = up ? window.innerHeight - box.top + 8 + 'px' : 'auto';
  }
  function open() {
    trigger.setAttribute('aria-expanded', 'true');
    list.hidden = false;
    window.addEventListener('scroll', place, { passive: true });
    window.addEventListener('resize', place);
    place();
    if (list.hidden) return;
    list.scrollTop = 0;
    focusRow(select.selectedIndex);
  }
  function choose(index) {
    close();
    if (index === select.selectedIndex) return;
    select.selectedIndex = index;
    select.dispatchEvent(new Event('input', { bubbles: true }));
    select.dispatchEvent(new Event('change', { bubbles: true }));
  }
  trigger.addEventListener('click', () => {
    trigger.focus({ preventScroll: true });
    if (list.hidden) open();
    else close();
  });
  trigger.addEventListener('keydown', event => {
    const key = event.key;
    if (key === 'Tab' || key === 'Escape') {
      close();
      return;
    }
    if (event.ctrlKey || event.metaKey) return;
    if (key === 'Enter' || key === ' ') {
      event.preventDefault();
      if (list.hidden) open();
      else choose(current);
    } else if (['ArrowDown', 'ArrowUp', 'Home', 'End'].includes(key)) {
      event.preventDefault();
      if (list.hidden) open();
      if (key === 'Home') focusRow(0);
      else if (key === 'End') focusRow(items.length - 1);
      else focusRow(current + (key === 'ArrowDown' ? 1 : -1));
    } else if (key.length === 1 && !event.altKey) {
      event.preventDefault();
      if (list.hidden) open();
      if (event.timeStamp - lastKey > 650) prefix = '';
      lastKey = event.timeStamp;
      prefix += key.toLowerCase();
      const match = Array.from(select.options).find(o => o.text.toLowerCase().startsWith(prefix));
      if (match) focusRow(match.index);
    }
  });
  list.addEventListener('mousedown', event => event.preventDefault());
  list.addEventListener('click', event => {
    const row = event.target.closest('[role="option"]');
    if (!row) return;
    trigger.focus({ preventScroll: true });
    choose(Number(row.dataset.index));
  });
  function dismiss(event) {
    if (!list.hidden && !list.contains(event.target) && !trigger.contains(event.target)) close();
  }
  document.addEventListener('pointerdown', dismiss);
  document.addEventListener('focusin', dismiss);
  window.addEventListener('blur', close);
  window.addEventListener('pageshow', refresh);
  select.addEventListener('change', refresh);
  form.addEventListener('reset', () => queueMicrotask(refresh));
  refresh();
  return refresh;
}

// Keep content visible without JavaScript and animate each item only on its first appearance.
if ('IntersectionObserver' in window && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
  const entrances = new IntersectionObserver(entries => {
    let delay = 0;
    for (const { target, isIntersecting } of entries) {
      if (!isIntersecting) continue;
      entrances.unobserve(target);
      if (target.closest('.projects.list')) continue;
      target.style.animationDelay = delay + 'ms';
      target.classList.add('arrive');
      delay = Math.min(delay + 55, 165);
      target.addEventListener('animationend', event => {
        if (event.target !== target) return;
        target.classList.remove('arrive');
        target.style.removeProperty('animation-delay');
      }, { once: true });
    }
  }, { threshold: .04 });
  document.querySelectorAll('.project, .benefit-grid > div, .split > :first-child, .steps li, .rates a')
    .forEach(element => entrances.observe(element));
}

function validate(field, valid) {
  document.getElementById(field.id + '-error').hidden = valid;
  field.setAttribute('aria-invalid', String(!valid));
}
form.addEventListener('input', event => {
  if (event.target.hasAttribute('aria-invalid')) validate(event.target, true);
  if (!submit.disabled) renderStatus('');
});
// Validate before Vordo's capture listener as well as the email fallback.
form.parentElement.addEventListener('submit', event => {
  if (event.target !== form) return;
  const { name, phone, consent, website } = form.elements;
  const number = phone.value.trim();
  validate(name, name.value.trim().length >= 2);
  validate(phone, /^\+?[0-9()\s-]{7,24}$/.test(number) && number.replace(/\D/g, '').length >= 7);
  validate(consent, consent.checked);
  const error = form.querySelector('[aria-invalid=true]');
  if (error || submit.disabled || website.value) {
    event.preventDefault();
    event.stopPropagation();
    error?.focus();
  }
}, true);

form.addEventListener('submit', async event => {
  event.preventDefault();
  if (submit.disabled || form.dataset.vordoReady) return;
  const { name, phone, siteType, website } = form.elements;
  submit.disabled = true;
  renderStatus('sending');
  try {
    const response = await fetch(form.action, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name: name.value.trim(), phone: phone.value.trim(), siteType: siteType.value,
        consent: consent.checked, website: website.value
      })
    });
    if (!response.ok || !(await response.json()).ok) throw new Error('Lead delivery failed');
    form.reset();
    renderStatus('success');
  } catch {
    renderStatus('failure');
  } finally {
    submit.disabled = false;
  }
});

// A loopback embed belongs only on the local preview. Never load scripts
// from a public visitor's own computer. A public HTTPS embed can run anywhere.
const embed = document.getElementById('vordo-embed').content.querySelector('script');
const source = new URL(embed.src);
const localVordo = ['localhost', '127.0.0.1', '[::1]'].includes(source.hostname);
if (localVordo ? location.hostname === source.hostname : source.protocol === 'https:') {
  const script = document.createElement('script');
  script.src = source.href;
  script.dataset.vordo = embed.dataset.vordo;
  script.defer = true;
  document.getElementById('vordo-mount').append(script);
}
