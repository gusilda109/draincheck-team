import { Fragment, useEffect, useState } from 'react';
import { monthlyPrice, sumByCurrency } from '../utils/formatters';

const STATUS = { active: 'Активна', cancelled: 'Отменена', payment_issue: 'Проблема с оплатой' };
const FREQUENCY = { Weekly: 'Раз в неделю', Monthly: 'Раз в месяц', Quarterly: 'Раз в квартал', Yearly: 'Раз в год' };
const CATEGORIES = {
  Entertainment: 'Развлечения', Music: 'Музыка', Productivity: 'Работа',
  Cloud: 'Облако', Finance: 'Финансы', Health: 'Здоровье', Shopping: 'Покупки', News: 'Новости', Other: 'Другое',
};
const INTERVALS = { 0: 'Только вручную', 15: 'Каждые 15 минут', 60: 'Раз в час', 360: 'Раз в 6 часов', 1440: 'Раз в сутки' };
const money = (amount, currency) => amount == null || !currency ? '—'
  : new Intl.NumberFormat('ru-RU', { style: 'currency', currency }).format(amount);
function localToday() {
  return new Intl.DateTimeFormat('sv-SE', { year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date());
}
function date(value) {
  if (!value) return '—';
  const otherYear = value.slice(0, 4) !== localToday().slice(0, 4);
  return new Intl.DateTimeFormat('ru-RU', {
    day: 'numeric', month: 'short', year: otherYear ? 'numeric' : undefined, timeZone: 'UTC',
  }).format(new Date(value));
}
const fullDate = (value) => value
  ? new Intl.DateTimeFormat('ru-RU', { dateStyle: 'medium', timeStyle: 'short' }).format(new Date(value))
  : 'ещё не было';

function Summary({ items }) {
  const active = items.filter(item => item.is_recurring && item.status === 'active');
  const totals = sumByCurrency(active, item => monthlyPrice(item.price, item.frequency));
  const next = active.filter(item => item.renewal_date >= localToday())
    .sort((a, b) => a.renewal_date.localeCompare(b.renewal_date))[0];
  return (
    <dl className="summary">
      <div>
        <dt>В месяц</dt>
        <dd className="currency-list">{totals.length ? totals.map(([currency, amount]) => <span key={currency}>{money(amount, currency)}</span>) : '—'}</dd>
      </div>
      <div>
        <dt>Активные подписки</dt>
        <dd>{active.length}</dd>
      </div>
      <div>
        <dt>Ближайшее списание</dt>
        <dd>{date(next?.renewal_date)}</dd>
        {next && <span className="summary-detail">{next.name} · {money(next.price, next.currency)}</span>}
      </div>
    </dl>
  );
}

function SubscriptionTable({ items, email }) {
  const [filter, setFilter] = useState('all');
  const [query, setQuery] = useState('');
  const [opened, setOpened] = useState(null);
  const tabs = [
    { id: 'all', label: 'Подписки', matches: item => item.is_recurring },
    { id: 'active', label: 'Активные', matches: item => item.is_recurring && item.status === 'active' },
    { id: 'one-off', label: 'Разовые', matches: item => !item.is_recurring },
  ];
  const current = tabs.find(tab => tab.id === filter);
  const visible = items.filter(item => current.matches(item) && item.name.toLowerCase().includes(query.trim().toLowerCase()))
    .sort((a, b) => (a.renewal_date ?? 'z').localeCompare(b.renewal_date ?? 'z') || a.name.localeCompare(b.name, 'ru'));

  return (
    <section className="listing" aria-label="Список подписок">
      <div className="table-toolbar">
        <div className="filters" aria-label="Показать">
          {tabs.map(tab => (
            <button key={tab.id} aria-pressed={filter === tab.id} onClick={() => { setFilter(tab.id); setOpened(null); }}>
              {tab.label} <span>{items.filter(tab.matches).length}</span>
            </button>
          ))}
        </div>
        <input className="search-input" type="search" value={query} onChange={event => setQuery(event.target.value)}
          placeholder="Найти сервис" aria-label="Найти сервис" />
      </div>
      {visible.length ? (
        <div className="table-scroll">
          <table>
            <thead>
              <tr><th scope="col">Сервис</th><th scope="col">Стоимость</th><th scope="col">Списания</th><th scope="col">{filter === 'one-off' ? 'Дата оплаты' : 'Следующая дата'}</th><th scope="col">Статус</th></tr>
            </thead>
            <tbody>
              {visible.map(item => {
                const expanded = opened === item.id;
                const chargeDate = filter === 'one-off' ? item.last_charge_date : item.renewal_date;
                const late = item.renewal_date && item.renewal_date < localToday();
                const gmail = item.gmail_message_id && email
                  ? `https://mail.google.com/mail/u/${encodeURIComponent(email)}/#all/${encodeURIComponent(item.gmail_message_id)}`
                  : null;
                return (
                  <Fragment key={item.id}>
                    <tr>
                      <th scope="row">
                        <button className="service" onClick={() => setOpened(expanded ? null : item.id)} aria-expanded={expanded}>
                          <span className="service-letter" aria-hidden="true">{item.name.charAt(0).toUpperCase()}</span>
                          <span><strong>{item.name}</strong><small>{CATEGORIES[item.category] ?? item.category}</small></span>
                        </button>
                      </th>
                      <td className="amount">{money(item.price, item.currency)}</td>
                      <td>{item.is_recurring ? FREQUENCY[item.frequency] ?? 'Не определено' : 'Разово'}</td>
                      <td>{date(chargeDate)}{late && <small className="subline">Дата прошла</small>}</td>
                      <td><span className={`status ${item.status}`}>{item.is_recurring ? STATUS[item.status] : 'Оплачено'}</span></td>
                    </tr>
                    {expanded && (
                      <tr className="row-detail"><td colSpan="5">
                        <dl>
                          <div><dt>Последняя оплата</dt><dd>{date(item.last_charge_date)}</dd></div>
                          <div><dt>Учтено оплат</dt><dd>{item.total_charges ?? 1}</dd></div>
                          {item.renewal_date && <div><dt>Откуда дата</dt><dd>{item.renewal_is_estimate ? 'Расчёт по циклу оплаты' : 'Указана в письме'}</dd></div>}
                        </dl>
                        {gmail && <a href={gmail} target="_blank" rel="noreferrer">Открыть письмо в Gmail ↗</a>}
                      </td></tr>
                    )}
                  </Fragment>
                );
              })}
            </tbody>
          </table>
        </div>
      ) : (
        <p className="empty">{query.trim() ? 'По этому запросу ничего не найдено.' : 'Здесь пока нет списаний.'}</p>
      )}
    </section>
  );
}

export function Settings({ account, data, updateInterval, sync, disconnect, working }) {
  const [confirm, setConfirm] = useState(false);
  return (
    <section className="settings" aria-labelledby="settings-title">
      <h1 id="settings-title">Настройки</h1>
      <div className="setting-row">
        <div><h2>Gmail</h2><p>{account.email}</p></div>
        {data.needsConsent && <a className="button primary" href="/auth/google">Подключить снова</a>}
      </div>
      <div className="setting-row">
        <div><h2><label htmlFor="sync-interval">Автообновление</label></h2><p>Работает, пока запущен DrainCheck. Вкладку можно закрыть.</p></div>
        <select id="sync-interval" value={data.interval ?? 60} onChange={event => updateInterval(event.target.value)} disabled={working}>
          {Object.entries(INTERVALS).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
        </select>
      </div>
      <div className="setting-row">
        <div><h2>Полный перескан</h2><p>Заново проверяет чеки за 24 месяца.</p></div>
        <button className="button" onClick={() => sync(true)} disabled={working || data.syncing || data.needsConsent}>Пересканировать</button>
      </div>
      <div className="setting-row">
        <div><h2>Отключение</h2><p>Удаляет подключение и историю с этого устройства.</p></div>
        <button className="button danger" onClick={() => setConfirm(true)} disabled={working || confirm}>Отключить Gmail</button>
      </div>
      {confirm && (
        <div className="confirm" role="group" aria-label="Подтвердить отключение">
          <p>Удалить локальную историю и отключить Gmail?</p>
          <button className="button danger" disabled={working} onClick={disconnect}>Удалить данные</button>
          <button className="button" disabled={working} onClick={() => setConfirm(false)}>Отмена</button>
        </div>
      )}
      <p className="settings-note">Доступ приложения также можно отозвать в <a href="https://myaccount.google.com/connections" target="_blank" rel="noreferrer">аккаунте Google ↗</a>.</p>
    </section>
  );
}

export default function Tracker({ account, data, demo, mailDemo, mailProvider, sync, working }) {
  const [showRescan, setShowRescan] = useState(false);
  useEffect(() => {
    if (!showRescan) return;
    const timeout = setTimeout(() => setShowRescan(false), 3000);
    return () => clearTimeout(timeout);
  }, [showRescan]);

  return (
    <>
      <header className="page-heading">
        <div>
          <h1>Подписки</h1>
          <p className="muted">{mailDemo ? `Тестовый ящик ${mailProvider}${data.lastScanned ? ` · проверено писем: ${data.emailsScanned}` : ''}`
            : demo ? 'Демо-данные' : `Последнее обновление · ${fullDate(data.lastScanned)}`}</p>
        </div>
        <button className="button primary" disabled={working || data.syncing || data.needsConsent} onClick={() => {
          sync();
          if (demo) setShowRescan(true);
        }}>{data.syncing ? 'Обновляем…' : mailDemo ? 'Проверить почту' : 'Обновить'}</button>
      </header>
      {showRescan && <p className="plain-notice" role="status">Демо обновлено · {data.emailsScanned} писем.</p>}
      {data.syncing && <p className="plain-notice" role="status">Проверяем письма в Gmail. Это может занять несколько минут.</p>}
      <Summary items={data.subscriptions} />
      <SubscriptionTable items={data.subscriptions} email={account.email} />
    </>
  );
}
