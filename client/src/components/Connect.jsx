const CONNECTION_ERRORS = {
  cancelled: 'Google не выдал разрешение на чтение Gmail.',
  failed: 'Не удалось подключить Gmail. Проверьте настройки Google Cloud или попробуйте снова.',
};

export default function Connect({ account }) {
  const connection = new URLSearchParams(window.location.search).get('connection');
  return (
    <section className="connect" aria-labelledby="connect-title">
      <h1 id="connect-title">Подключите Gmail</h1>
      <p className="lead">eho ищет чеки в Gmail и показывает, когда и сколько спишут за подписки.</p>
      {CONNECTION_ERRORS[connection] && <p className="notice" role="alert">{CONNECTION_ERRORS[connection]}</p>}
      {account.configured ? (
        <div className="ready">
          <a className="button primary" href="/auth/google">Войти через Google</a>
          <p className="muted">Понадобится разрешение на чтение Gmail. Чеки обрабатываются на сервере eho.</p>
        </div>
      ) : <p className="notice">Администратор ещё не настроил Google OAuth.</p>}
      <div className="demo-links"><a href="/?demo=1">Демо без почты</a></div>
    </section>
  );
}
