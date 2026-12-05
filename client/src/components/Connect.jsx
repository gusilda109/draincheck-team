import { useRef, useState } from 'react';

const CONNECTION_ERRORS = {
  cancelled: 'Google не выдал разрешение на чтение Gmail. Попробуйте подключить аккаунт снова.',
  failed: 'Не удалось подключить Gmail. Проверьте, включён ли Gmail API в проекте Google Cloud.',
  different: 'В этой копии DrainCheck уже подключён другой ящик. Войдите в прежний аккаунт или отключите его через настройки.',
};

export default function Connect({ account, onConfigured }) {
  const fileInput = useRef(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(null);
  const connection = new URLSearchParams(window.location.search).get('connection');
  const redirectUri = account.redirectUri ?? `${window.location.origin}/auth/google/callback`;

  async function importClient(event) {
    const file = event.target.files[0];
    event.target.value = '';
    if (!file) return;
    setBusy(true);
    setError(null);
    try {
      if (file.size > 16_384) throw new Error('Выберите небольшой JSON-файл OAuth-клиента.');
      const response = await fetch('/api/setup', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: await file.text(),
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || 'Не удалось сохранить клиент Google.');
      onConfigured();
    } catch (failure) {
      setError(failure.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className="connect" aria-labelledby="connect-title">
      <h1 id="connect-title">Подключите Gmail</h1>
      <p className="lead">DrainCheck ищет чеки в Gmail и показывает, когда и сколько спишут за подписки.</p>
      {CONNECTION_ERRORS[connection] && <p className="notice" role="alert">{CONNECTION_ERRORS[connection]}</p>}
      {account.configured ? (
        <div className="ready">
          <a className="button primary" href="/auth/google">Войти через Google</a>
          <p className="muted">Понадобится разрешение на чтение Gmail. Обработка чеков проходит на этом компьютере.</p>
        </div>
      ) : (
        <div className="setup">
          <h2>Первичная настройка</h2>
          <ol className="steps">
            <li>
              <strong>Создайте клиент для своего Google-аккаунта</strong>
              <p>Откройте Google Cloud в режиме Personal, выберите Web application и добавьте этот адрес в Authorized redirect URIs.</p>
              <code className="redirect">{redirectUri}</code>
              <a href="https://console.cloud.google.com/auth/overview/personal" target="_blank" rel="noreferrer">Открыть Google Cloud ↗</a>
            </li>
            <li>
              <strong>Включите Gmail API</strong>
              <p>В библиотеке Google Cloud выберите тот же проект и нажмите Enable.</p>
              <a href="https://console.cloud.google.com/apis/library/gmail.googleapis.com" target="_blank" rel="noreferrer">Открыть Gmail API ↗</a>
            </li>
            <li>
              <strong>Загрузите JSON клиента</strong>
              <p>Выберите файл, скачанный после создания клиента. Он нужен только этому локальному приложению.</p>
              <input type="file" accept=".json,application/json" ref={fileInput} onChange={importClient} className="visually-hidden" aria-label="JSON OAuth-клиента" tabIndex={-1} />
              <button className="button primary" onClick={() => fileInput.current?.click()} disabled={busy}>
                {busy ? 'Сохраняем…' : 'Выбрать JSON'}
              </button>
              {error && <p className="notice" role="alert">{error}</p>}
            </li>
          </ol>
        </div>
      )}
      <div className="demo-links"><a href="/?demo=public">Демо с внешней почтой</a><a href="/?demo=mail">Демо с тестовой почтой</a><a href="/?demo=1">Демо без почты</a></div>
    </section>
  );
}
