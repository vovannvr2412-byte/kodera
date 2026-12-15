// Decorative product views. All text here belongs to the illustrated examples.
module.exports = function illustration(service, t) {
  if (service.image) {
    const src = `../../assets/previews/${service.image}-520.webp`;
    return `<div class="device"><img src="${src}" width="520" height="2167" alt=""></div>
      <div class="device detail"><img src="${src}" width="520" height="2167" alt=""></div>`;
  }

  const panel = (title, body, badge) => `<div class="mock">
    <div class="mock-title"><i></i>${title}</div>${body}
    <span class="mock-float">${badge}</span></div>`;
  const row = (label, value) => `<div class="mock-row"><span>${label}</span><b>${value}</b></div>`;
  const check = '<svg class="icon" viewBox="0 0 24 24"><path d="m5 12 5 5 9-10"/></svg>';
  const chart = `<svg class="chart" viewBox="0 0 360 128">
    <defs><linearGradient id="area" x2="0" y2="1"><stop stop-color="#88a5ce" stop-opacity=".5"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></linearGradient></defs>
    <path d="M0 22H360M0 64H360M0 106H360" stroke="#d7e0ea" stroke-dasharray="4"/>
    <path d="M0 105Q15 85 40 95T99 84T148 60T206 76T280 42T351 16V128H0Z" fill="url(#area)"/>
    <path d="M0 105Q15 85 40 95T99 84T148 60T206 76T280 42T351 16" fill="none" stroke="#49678d" stroke-width="3"/>
    <circle cx="351" cy="16" r="6" fill="#fff" stroke="#49678d" stroke-width="3"/></svg>`;
  switch (service.slug) {
    case 'crm':
      return panel(t('Сделки', 'Deals'),
        `<div class="pipeline">${[t('Заявка','New'),t('В работе','Active'),t('Счёт','Invoice')].map((stage, i) =>
          `<div>${stage}<span>0${i+1}</span></div>`).join('')}</div>
        <strong>${t('Студия мебели','Furniture studio')}</strong>
        ${row(t('Следующий шаг','Next step'),t('Отправить смету','Send estimate'))}`,
        t('Сегодня, 14:30', 'Today, 14:30'));
    case 'web-app':
      return panel(t('Мои проекты','My projects'),
        row(t('Проект','Project'),t('Открытие офиса','Office launch')) +
        row(t('Бюджет','Budget'), '240 000 ₽') +
        '<div class="meter"></div>' + row(t('Задачи','Tasks'), '18 / 24'), check + t('Сохранено','Saved'));
    case 'mobile-app':
      return panel(t('Новая запись','Book a visit'),
        `<strong>${t('Выберите время','Select a time')}</strong><div class="slots">
        <b>10:00</b><b>11:30</b><b>12:00</b><b>13:00</b><b>14:30</b><b>15:00</b></div>`,
        check + t('Запись на 14:30','Booked for 14:30'));
    case 'metrica':
      return panel(t('Источники заявок','Lead sources'),chart +
        row(t('Цель','Goal'),t('Отправка формы','Form submission')), check + t('Цель достигнута','Goal reached'));
    case 'direct':
      return panel(t('Поиск','Search'),
        `<div class="search">${t('домик у озера','lakeside cabin')}</div>
        <strong>${t('Фазенда у озера','Lakeside Fazenda')}</strong>
        <small>fazenda-glubokoe.ru</small>`, t('Реклама','Sponsored'));
    case 'alerts':
      return panel(t('Новая заявка','New inquiry'),
        row(t('Услуга','Service'),t('Замер кухни','Kitchen survey')) +
        row(t('Связь','Contact'), 'Telegram') + row(t('Источник','Source'), t('Форма на сайте','Website form')),
        check + t('Доставлено','Delivered'));
    case 'telegram':
      return panel('Telegram',
        `<div class="chat">${t('Чем могу помочь?','How can I help?')}</div>
        <div class="chat">${t('Хочу узнать цену','Get a quote')}</div>`,
        t('Оставить заявку','Send inquiry') + ' →');
    case 'support':
      return panel(t('Проверка сайта','Site check'),
        row(t('Главная страница','Home page'),check) + row(t('Каталог','Catalog'),check) +
        row(t('Форма заявки','Contact form'),check), t('Всё работает','All systems online'));
    case 'edit':
      return panel(t('Редактор','Editor'),
        `<div class="edit-view"><img src="../../assets/previews/lake.webp" alt="">
        <b>${t('Дом у озера','Lake house')}</b></div>`,check + t('Обновлено','Updated'));
    default:
      throw new Error('Missing illustration for ' + service.slug);
  }
};
