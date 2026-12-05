import { useCallback, useEffect, useState } from 'react';
import { demoScan } from './data/demoSubscriptions';
import Connect from './components/Connect';
import Tracker, { Settings } from './components/Tracker';

const DEMO = new URLSearchParams(window.location.search).get('demo') === '1';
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
  const [account, setAccount] = useState(DEMO ? ANONYMOUS : null);
  const [data, setData] = useState(() => DEMO ? demoScan() : EMPTY);
  const [page, setPage] = useState('tracker');
  const [working, setWorking] = useState(false);
  const [error, setError] = useState(null);
  const authenticated = account?.authenticated;

  useEffect(() => {
    if (DEMO) return;
    const controller = new AbortController();
    request('/auth/me', 'GET', controller.signal).then(setAccount).catch(() => {
      if (!controller.signal.aborted) setError('Не удалось связаться с локальным сервером.');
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
    void perform(async () => {
      setData(await request(full ? '/api/scan?full=1' : '/api/scan', 'POST'));
      setPage('tracker');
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

  const showTracker = DEMO || authenticated;
  return (
    <div className="shell">
      <header className="app-header">
        <div className="header-inner">
          <a href={DEMO ? '/?demo=1' : '/'} className="brand"><span aria-hidden="true">D</span>DrainCheck</a>
          {showTracker && (
            <nav aria-label="Навигация">
              {DEMO ? <a href="/">Подключить Gmail</a> : (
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
        {(error || data.error) && <p className="notice" role="alert">{error || data.error}{data.needsConsent && <a href="/auth/google">Подключить Gmail снова</a>}</p>}
        {showTracker ? (
          page === 'settings'
            ? <Settings account={account} data={data} updateInterval={updateInterval} sync={sync} disconnect={disconnect} working={working} />
            : <Tracker account={account} data={data} demo={DEMO} sync={sync} working={working} />
        ) : account ? (
          <Connect account={account} onConfigured={() => setAccount(previous => ({ ...previous, configured: true }))} />
        ) : !error && <p className="loading" role="status">Загрузка…</p>}
      </main>
    </div>
  );
}
