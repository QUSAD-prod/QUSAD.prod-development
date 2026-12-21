import { copy } from '../src/domain/studio.ts';
import { productPath } from '../src/data/independent.ts';
import type { Page } from './studioPages.ts';

const group = copy('Продукты', 'Products');
export const productPages: Record<string, Page> = {
  [productPath('magic-flipper')]: {
    group, title: copy('MagicFlipper', 'MagicFlipper'),
    seo: {title:copy('MagicFlipper — исправление раскладки клавиатуры на Mac', 'MagicFlipper — keyboard layout correction for macOS'), description:copy('', '')},
    lead: copy('Набрали «ghbdtn» вместо «привет»? MagicFlipper меняет раскладку уже набранного слова на Mac. Исправьте его вручную или поручите это приложению.',
      'Typed “руддщ” instead of “hello”? MagicFlipper converts the word you just typed on your Mac. Fix it yourself or let the app do it for you.'),
    rows: [
      { title: copy('Двойной Shift', 'Double Shift'), lead: copy(
        'Дважды нажмите левый Shift, чтобы сменить раскладку последнего слова. Если нужен исходный вариант, повторите нажатия. Курсор можно оставить в конце строки.',
        'Tap the left Shift key twice to convert the last word. Repeat the gesture to get the original back, without moving the cursor.') },
      { title: copy('Исправление по пробелу', 'Correct on Space'), lead: copy(
        'В автоматическом режиме MagicFlipper проверяет слово, когда вы нажимаете пробел. Если оба варианта похожи на настоящие слова, программа оставляет ваш текст как есть.',
        'In automatic mode, MagicFlipper checks each word when you press Space. If both versions look plausible, it keeps what you typed.') },
      { title: copy('Исключения', 'App exceptions'), lead: copy(
        'Оставьте автозамену в переписке и отключите её в терминале или редакторе кода. Так команды и имена переменных останутся в той раскладке, в которой вы их ввели.',
        'Keep automatic corrections in chat and disable them in your terminal or code editor. Commands and variable names stay exactly as you typed them.') },
      { title: copy('Первый запуск', 'First launch'), lead: copy(
        'Версия для macOS 12 и новее находится в разработке. Инструкции по сборке есть на GitHub. Для работы нужны разрешения «Мониторинг ввода» и «Универсальный доступ». После их выдачи перезапустите MagicFlipper.',
        'The macOS 12+ version is in development. See GitHub for build instructions. Grant Input Monitoring and Accessibility permissions, then restart MagicFlipper.') },
      { layout: 'faq', title: copy('Что происходит с текстом?', 'What happens to my text?'), lead: copy(
        'Приложение обрабатывает текущее слово на Mac. Оно не записывает историю нажатий и не отправляет набранный текст на сервер.',
        'The app processes the current word on your Mac. It keeps no keystroke history and does not send typed text to a server.') },
      { title: copy('Кейс разработки', 'Case study'), lead: copy(
        'Как движок на Rust отличает ошибку раскладки от кода и редких слов.',
        'How the Rust engine tells layout mistakes from code and uncommon words.'), path: 'projects/magic-flipper/' },
    ],
  },
  [productPath('sing-box')]: {
    group, title: copy('sing_box', 'sing_box'),
    seo: {title:copy('sing_box — VPN-плагин для Flutter на Android и iOS', 'sing_box — Flutter VPN plugin for Android and iOS'), description:copy('', '')},
    lead: copy('Добавьте в приложение на Flutter управление VPN для Android и iOS. Один интерфейс Dart позволяет выбирать сервер, подключаться и следить за трафиком.',
      'Add VPN controls to a Flutter app on Android and iOS. Use one Dart interface to select a server, connect and track traffic.'),
    rows: [
      { title: copy('Состояние подключения', 'Connection status'), lead: copy(
        'Покажите пользователю, когда соединение установлено и почему оно прервалось. В примере на GitHub на одном экране собраны статус, задержка до сервера, текущая скорость и объём переданных данных.',
        'Show when the connection is ready and why it stopped. The example app brings status, server latency, current speed and total traffic together on one screen.') },
      { title: copy('Профили серверов', 'Server profiles'), lead: copy(
        'Импортируйте профиль из ссылки или файла JSON. Для подписки по URL можно показать срок действия и расход трафика, обновить список серверов и предложить выбор по задержке.',
        'Import a profile from a link or JSON file. For URL subscriptions, display expiry and traffic usage, refresh the server list and help users choose by latency.') },
      { title: copy('Пример приложения', 'Example app'), lead: copy(
        'Откройте каталог example в репозитории и выполните flutter run на настроенном устройстве. На вкладке Servers выберите профиль, затем на главном экране проверьте, как меняются статус и счётчики трафика.',
        'Open the example directory in the repository and run flutter run with a configured device. Choose a profile under Servers, then watch the status and traffic counters on the home screen.') },
      { title: copy('Подключение к проекту', 'Add to your project'), lead: copy(
        'Добавьте пакет командой flutter pub add sing_box. На Android 7 и новее плагин сам объявляет VpnService. При первом подключении приложение запрашивает системное разрешение на VPN.',
        'Run flutter pub add sing_box. On Android 7 and later, the plugin declares VpnService for you. The app requests system VPN permission on first use.') },
      { layout: 'faq', title: copy('Что нужно для iOS?', 'What does iOS require?'), lead: copy(
        'Для iOS 15 и новее добавьте расширение Packet Tunnel в проект Xcode. В репозитории откройте doc/ios.md и сверьте настройки подписи приложения и расширения.',
        'For iOS 15 and later, add a Packet Tunnel extension to your Xcode project. See doc/ios.md in the repository to check signing settings for the app and extension.') },
      { title: copy('Кейс разработки', 'Case study'), lead: copy(
        'Как объединить две системные службы в одном API и передавать состояние во Flutter.',
        'How two platform services share one API and stream status updates to Flutter.'), path: 'projects/sing-box/' },
    ],
  },
};
