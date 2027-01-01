import '../src/styles/login.scss';


const panel = document.querySelector('main');
const signIn = panel.querySelector('.sign-in');
const googleButton = panel.querySelector('#google');
const status = panel.querySelector('p');
const reserved = status.cloneNode(true);
reserved.removeAttribute('role');
reserved.setAttribute('aria-hidden', 'true');
status.before(reserved);
const retry = panel.querySelector('button');
retry.onclick = () => location.reload();
const report = message => {
  status.textContent = message;
  retry.hidden = false;
  signIn.hidden = true;
};
function connect() {
  const identity = window.google?.accounts?.id;
  if (!identity) return report('Не удалось загрузить вход Google. Проверьте соединение.');
  identity.initialize({
    client_id: panel.dataset.client,
    nonce: panel.dataset.nonce,
    callback: async ({ credential }) => {
      signIn.querySelector(':scope > [role=status]').textContent = 'Проверяем доступ…';
      signIn.setAttribute('aria-busy', 'true');
      googleButton.inert = true;
      try {
        const response = await fetch('/admin/login', {
          method: 'POST', headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ credential }),
        });
        if (response.ok) return location.reload();
        if (response.status === 401) return report('Время входа истекло. Повторите попытку.');
      } catch { return report('Сервер недоступен. Проверьте соединение.'); }
      report('Доступ закрыт. Выберите аккаунт с доступом к редакции.');
    },
  });
  identity.renderButton(googleButton, {
    theme: 'outline', size: 'large', shape: 'pill', locale: 'ru',
    width: Math.min(320, panel.querySelector('section').clientWidth),
  });
  signIn.setAttribute('aria-busy', 'false');
}
if (panel.dataset.password === 'yes') {
  reserved.remove();
  signIn.hidden = true;
  status.textContent = 'Введите пароль владельца сайта.';
  const form = document.createElement('form');
  form.innerHTML = '<input aria-label="Пароль владельца" type="password" autocomplete="current-password" placeholder="Пароль" required><button>Войти</button>';
  retry.before(form);
  form.onsubmit = async event => {
    event.preventDefault();
    form.hidden = true;
    try {
      const response = await fetch('/admin/login', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ credential: form.querySelector('input').value.trim() }),
      });
      if (response.ok) return location.reload();
      report(response.status === 429 ? 'Слишком много попыток. Подождите минуту.' :
        response.status === 401 ? 'Время входа истекло.' : 'Неверный пароль.');
    } catch { report('Сервер недоступен. Проверьте соединение.'); }
  };
} else if (panel.dataset.client) {
  const script = document.createElement('script');
  script.src = 'https://accounts.google.com/gsi/client';
  script.onload = connect;
  script.onerror = () => report('Не удалось загрузить вход Google. Проверьте соединение.');
  document.head.append(script);
} else report('Для входа укажите Google Client ID в настройках сервера.');
