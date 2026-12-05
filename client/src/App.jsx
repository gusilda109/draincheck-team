import { useCallback, useEffect, useState } from 'react';
import { demoScan } from './data/demoSubscriptions';
import Connect from './components/Connect';
import Tracker, { Settings } from './components/Tracker';

const MODE = new URLSearchParams(window.location.search).get('demo');
const DEMO = MODE === '1';
const MAIL_DEMO = MODE === 'mail';
const PUBLIC_DEMO = MODE === 'public';
const MAIL_ENDPOINT = PUBLIC_DEMO ? '/api/public-mail-demo' : '/api/mail-demo';
const EMPTY = { subscriptions: [], lastScanned: null };
const ANONYMOUS = { authenticated: false, configured: false };

async function request(path, method = 'GET', signal) {
  const response = await fetch(path, { method, signal });
  if (response.status === 401) throw Object.assign(new Error('Подключите Gmail в этом браузере.'), { unauthorized: true });
  const result = await response.json();
  if (!response.ok) throw new Error(result.error || 'Не удалось выполнить действие.');
  return result;
}

export default function App() {
  const [account, setAccount] = useState(DEMO || MAIL_DEMO || PUBLIC_DEMO ? ANONYMOUS : null);
  const [data, setData] = useState(() => DEMO ? demoScan() : EMPTY);
  const [page, setPage] = useState('tracker');
  const [working, setWorking] = useState(false);
  const [error, setError] = useState(null);
  const [mailNotice, setMailNotice] = useState(null);
  const authenticated = account?.authenticated;

  useEffect(() => {
    if (DEMO || MAIL_DEMO || PUBLIC_DEMO) return;
    const controller = new AbortController();
    request('/auth/me', 'GET', controller.signal).then(setAccount).catch(() => {
      if (!controller.signal.aborted) setError('Не удалось связаться с локальным сервером.');
    });
    return () => controller.abort();
  }, []);

  useEffect(() => {
    if (!MAIL_DEMO && !PUBLIC_DEMO) return;
    const controller = new AbortController();
    request(MAIL_ENDPOINT, 'GET', controller.signal).then(setData).catch(failure => {
      if (!controller.signal.aborted) setError(failure.message);
    });
    return () => controller.abort();
  }, []);

  const refresh = useCallback(async (signal) => {
    try {
      setData(await request('/api/subscriptions', 'GET', signal));
    } catch (failure) {
      if (signal.aborted) return;
      if (failure.unauthorized) setAccount(previous => ({ ...previous, authenticated: false }));
      else setError('Не удалось обновить список. Проверьте, запущен ли DrainCheck.');
    }
  }, []);

  useEffect(() => {
    if (!authenticated) return;
    const controller = new AbortController();
    void refresh(controller.signal);
    const timer = setInterval(() => refresh(controller.signal), data.syncing ? 2000 : 15_000);
    return () => {
      controller.abort();
      clearInterval(timer);
    };
  }, [authenticated, data.syncing, refresh]);

  async function perform(action) {
    setWorking(true);
    setError(null);
    try {
      await action();
    } catch (failure) {
      setError(failure.message);
    } finally {
      setWorking(false);
    }
  }

  function sync(full = false) {
    if (DEMO) {
      setData(demoScan());
      return;
    }
    if (MAIL_DEMO || PUBLIC_DEMO) {
      setMailNotice(null);
      void perform(async () => setData(await request(MAIL_ENDPOINT)));
      return;
    }
    void perform(async () => {
      setData(await request(full ? '/api/scan?full=1' : '/api/scan', 'POST'));
      setPage('tracker');
    });
  }

  function sendTestReceipt() {
    void perform(async () => {
      await request('/api/mail-demo', 'POST');
      setMailNotice('Тестовый чек доставлен. Нажмите «Проверить почту», чтобы обработать его.');
    });
  }

  function updateInterval(interval) {
    void perform(async () => setData(await request(`/api/settings?interval=${interval}`, 'POST')));
  }

  function disconnect() {
    void perform(async () => {
      await request('/auth/logout', 'POST');
      setAccount(previous => ({ ...previous, authenticated: false, email: undefined }));
      setData(EMPTY);
      setPage('tracker');
      window.history.replaceState({}, '', '/');
    });
  }

  const showTracker = DEMO || MAIL_DEMO || PUBLIC_DEMO || authenticated;
  return (
    <div className="shell">
      <header className="app-header">
        <div className="header-inner">
          <a href={PUBLIC_DEMO ? '/?demo=public' : MAIL_DEMO ? '/?demo=mail' : DEMO ? '/?demo=1' : '/'} className="brand"><span aria-hidden="true">D</span>DrainCheck</a>
          {showTracker && (
            <nav aria-label="Навигация">
              {DEMO || MAIL_DEMO || PUBLIC_DEMO ? <a href="/">Подключить Gmail</a> : (
                <>
                  <button aria-current={page === 'tracker' ? 'page' : undefined} onClick={() => setPage('tracker')}>Подписки</button>
                  <button aria-current={page === 'settings' ? 'page' : undefined} onClick={() => setPage('settings')}>Настройки</button>
                </>
              )}
            </nav>
          )}
        </div>
      </header>
      <main className="workspace">
        {PUBLIC_DEMO && (
          <section className="mail-demo-toolbar" aria-label="Публичный почтовый адрес">
            <span>Отправьте вымышленный чек на <strong>{data.address ?? 'тестовый адрес'}</strong></span>
            <a href="https://mail.tm/" target="_blank" rel="noreferrer">Почта Mail.tm ↗</a>
          </section>
        )}
        {MAIL_DEMO && (
          <section className="mail-demo-toolbar" aria-label="Тестовый почтовый ящик">
            <button className="button" disabled={working} onClick={sendTestReceipt}>Отправить тестовый чек</button>
            <a href="http://127.0.0.1:8025/" target="_blank" rel="noreferrer">Открыть ящик Mailpit ↗</a>
          </section>
        )}
        {mailNotice && <p className="plain-notice" role="status">{mailNotice}</p>}
        {(error || data.error) && <p className="notice" role="alert">{error || data.error}{data.needsConsent && <a href="/auth/google">Подключить Gmail снова</a>}</p>}
        {showTracker ? (
          page === 'settings'
            ? <Settings account={account} data={data} updateInterval={updateInterval} sync={sync} disconnect={disconnect} working={working} />
            : <Tracker account={account} data={data} demo={DEMO} mailDemo={MAIL_DEMO || PUBLIC_DEMO} mailProvider={PUBLIC_DEMO ? "Mail.tm" : "Mailpit"} sync={sync} working={working} />
        ) : account ? (
          <Connect account={account} onConfigured={() => setAccount(previous => ({ ...previous, configured: true }))} />
        ) : !error && <p className="loading" role="status">Загрузка…</p>}
      </main>
    </div>
  );
}
