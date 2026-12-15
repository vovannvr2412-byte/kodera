// Run npm run build:services after changing the catalog or templates.
// Static pages work on both the Node server (dist) and static hosting (root).
const fs = require('node:fs');
const path = require('node:path');
const services = require('./services');
const illustration = require('./illustration');
const root = path.resolve(__dirname, '..');

function read(file) {
  return fs.readFileSync(path.join(root, file), 'utf8');
}
function publish(file, content) {
  for (const dir of [root, path.join(root, 'dist')]) {
    const target = path.join(dir, file);
    fs.mkdirSync(path.dirname(target), { recursive: true });
    fs.writeFileSync(target, content);
  }
}
function price(service, lang) {
  const en = lang === 'en';
  const amount = en ? '₽' + service.price.toLocaleString('en-US')
    : service.price.toLocaleString('ru-RU').replaceAll('\u00a0', ' ') + ' ₽';
  const prefix = service.fixed ? '' : en ? 'from ' : 'от ';
  return prefix + amount + (service.monthly ? en ? '/mo' : '/мес' : '');
}

const featured = services.filter(s => s.group === 'sites' || ['web-app', 'crm'].includes(s.slug));
const rates = featured.map(s => `          <a href="services/${s.slug}/" data-service="${s.slug}">
            <div>
              <h3 data-en="${s.en.title}">${s.ru.title}</h3>
              <p data-en="${s.en.short}">${s.ru.short}</p>
            </div>
            <strong><span data-en="${price(s, 'en')}">${price(s, 'ru')}</span></strong>
            <svg class="icon" aria-hidden="true"><use href="#external"/></svg>
          </a>`).join('\n');
const categories = {
  sites: ['Сайты', 'Websites'], promo: ['Реклама и продвижение', 'Advertising'],
  bots: ['Боты и автоматизация', 'Bots and automation'], apps: ['Приложения и CRM', 'Apps and CRM'],
  care: ['Поддержка', 'Support']
};
const options = Object.entries(categories).map(([id, [ru, en]]) => {
  const rows = services.filter(s => s.group === id).map(s =>
    `              <option value="${s.type}" data-slug="${s.slug}" data-en="${s.en.title}" data-price-ru="${price(s, 'ru')}" data-price-en="${price(s, 'en')}">${s.ru.title}</option>`
  ).join('\n');
  return `            <optgroup label="${ru}" data-ru-label="${ru}" data-en-label="${en}">\n${rows}\n            </optgroup>`;
}).join('\n');
const home = read('index.html')
  .replace(/(<div class="rates">)[\s\S]*?(\n        <\/div>)/, `$1\n${rates}$2`)
  .replace(/(<option value="Не знаю".*?<\/option>)[\s\S]*?(\n          <\/select>)/, `$1\n${options}$2`);
publish('index.html', home);

const arrow = '<svg aria-hidden="true" class="icon" viewBox="0 0 24 24"><path d="M4 12h16m-7-7 7 7-7 7"/></svg>';
for (const lang of ['ru', 'en']) {
  const en = lang === 'en';
  const t = (ru, english) => en ? english : ru;
  const suffix = t('', '-en');
  const alt = t('-en', '');
  const groups = Object.fromEntries(Object.entries(categories).map(([id, labels]) => [id, t(...labels)]));
  const sections = Object.entries(groups).map(([id, name]) => {
    const rows = services.filter(s => s.group === id).map(s =>
      `      <a class="price-item" href="../services${suffix}/${s.slug}/">
        <span><strong>${s[lang].title}</strong><small>${s[lang].short}</small></span>
        <b>${price(s, lang)}</b>${arrow}
      </a>`).join('\n');
    return `    <section class="price-group" id="${id}"><h2>${name}</h2>\n${rows}\n    </section>`;
  }).join('\n\n');
  const list = `price${suffix}/index.html`;
  publish(list, read(list).replace(/    <section class="price-group"[\s\S]*?(?=    <section class="price-cta")/, sections + '\n\n'));

  for (const s of services) {
    const copy = s[lang];
    const amount = price(s, lang);
    const order = `../../index.html?lang=${lang}&amp;service=${s.slug}#order`;
    const back = `../../price${suffix}/#${s.group}`;
    const call = `<a class="button button-primary" href="${order}">${t('Обсудить задачу', 'Discuss your project')}${arrow}</a>`;
    const terms = s.group === 'sites'
      ? t('До старта согласуем стоимость и дату запуска. Можно платить по этапам. После запуска передадим файлы и доступы. Гарантия на сайт действует 30 дней.',
          'We confirm cost and launch date up front. You can pay in stages. We hand over files and access at launch and provide a 30-day website warranty.')
      : t('До начала работ согласуем список задач, стоимость и срок. Первая консультация бесплатна.',
          'We agree on the scope, cost and timing before work begins. The initial consultation is free.');
    publish(`services${suffix}/${s.slug}/index.html`, `<!doctype html>
<html lang="${lang}">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>${copy.title} — ${amount} | ARELT</title>
  <meta name="description" content="${copy.intro} ${copy.short}.">
  <meta name="theme-color" content="#f5f7fa">
  <link rel="icon" href="../../favicon.svg?v=arelt-2" type="image/svg+xml">
  <link rel="stylesheet" href="../../styles.css?v=arelt-9">
  <link rel="stylesheet" href="../../service.css?v=2">
  <script defer src="../../cursor.js?v=1"></script>
</head>
<body class="service">
  <header class="wrap">
    <div class="price-top">
      <a class="brand" href="../../index.html?lang=${lang}"><img src="../../logo-arelt.svg?v=2" width="1217" height="440" alt="ARELT"></a>
      <a class="price-language" href="../../services${alt}/${s.slug}/" lang="${t('en','ru')}">${t('EN','RU')}</a>
    </div>
  </header>
  <main>
    <div class="wrap service-lead">
      <div>
        <a href="${back}" class="link back">${arrow}${groups[s.group]}</a>
        <h1>${copy.title}</h1>
        <p>${copy.intro}</p>
        <div class="service-actions"><strong>${amount}</strong>${call}</div>
      </div>
      <div class="art art-${s.slug}" aria-hidden="true">${illustration(s, t)}</div>
    </div>
    <section class="service-scope">
      <div class="wrap split">
        <h2>${t('Что входит', 'What’s included')}</h2>
        <ol>${copy.scope.map(item => `<li>${item}</li>`).join('')}</ol>
      </div>
    </section>
    <section class="wrap split terms">
      <h2>${t('Условия работы', 'Working together')}</h2>
      <div>
        <p>${copy.terms}</p>
        <p>${terms}</p>
        <h3>${t('С чего начать', 'Getting started')}</h3>
        <p>${copy.brief}</p>
        ${call}
      </div>
    </section>
  </main>
  <footer><div class="wrap">
    <a class="link back" href="../../price${suffix}/">${arrow}${t('Все услуги и цены', 'All services and pricing')}</a>
    <a href="tel:+79010121020">+7 901 012-10-20</a>
  </div></footer>
</body>
</html>
`);
  }
}
for (const file of ['styles.css', 'service.css', 'script.js', 'cursor.js', 'assets/orbits.svg',
  'privacy.html', 'privacy-en.html', 'consent.html', 'consent-en.html']) {
  fs.copyFileSync(path.join(root, file), path.join(root, 'dist', file));
}
