// Язык интерфейса. Ключ словаря — русская строка; {0}, {1} — подстановки.
// Документы и имена пользователя не переводятся.
const EN = {
  'год': 'year', 'года': 'years', 'лет': 'years', 'кг': 'kg', 'см': 'cm', 'док.': 'docs',
  'документ': 'document', 'документа': 'documents', 'документов': 'documents',
  'Загрузите документы — зоны появятся на теле': 'Add documents and body areas will light up',
  'Здесь пока пусто': 'Nothing here yet',
  'Без зоны': 'General',
  'Все': 'All', '★ Избранное': '★ Favourites', 'Все ›': 'All ›',
  'Документов пока нет.<br>Нажмите «+», чтобы добавить фото или PDF.': 'No documents yet.<br>Tap “+” to add a photo or PDF.',
  'По запросу ничего не найдено.<br>Попробуйте тип документа, клинику или период — например, «анализ крови» или «летом 2025».': 'Nothing found.<br>Try a document type, clinic, or period like “blood test” or “summer 2025”.',
  'Отмечайте важные документы звёздочкой —<br>они будут здесь под рукой на приёме у врача.': 'Star important documents<br>to have them at hand at the doctor’s.',
  'Найдено: {0}': 'Found: {0}',
  'Выбрать для врача': 'Select for doctor',
  'Поиск: анализы, клиника, летом 2025…': 'Search: blood test, clinic, summer 2025…',
  'Очистить поиск': 'Clear search',
  'Отмена': 'Cancel',
  'Собрать PDF': 'Export PDF',
  'Собрать PDF ({0})': 'Export PDF ({0})',
  'Собираю PDF…': 'Building PDF…',
  'Открываю отправку…': 'Opening share sheet…',
  'Нет интернета для первой загрузки сборки PDF': 'Go online once to load PDF export',
  'Нет интернета для первой загрузки просмотрщика PDF': 'Go online once to load the PDF viewer',
  'Отправить подборку PDF ({0})': 'Export area as PDF ({0})',
  'Подборка для врача': 'Doctor bundle',
  'Подборка PDF сохранена в загрузки': 'PDF bundle saved to downloads',
  'Подборка отправлена': 'Bundle shared',
  'Не удалось собрать PDF': 'Couldn’t build PDF',
  'Не вошли в подборку: {0}': 'Not included in the bundle: {0}',
  'Файл защищён паролем и не вошёл в подборку.': 'This file is password-protected and was not included.',
  'Файл не удалось открыть, он не вошёл в подборку.': 'This file could not be opened and was not included.',
  'Не удалось открыть архив': 'Couldn’t open your archive',
  'Документы не удалены и не изменены. Закройте другие вкладки с Aira и попробуйте ещё раз.': 'Your documents have not been deleted or changed. Close other Aira tabs and try again.',
  'Попробовать ещё раз': 'Try again',
  'Сначала добавьте документы': 'Add some documents first',
  'В этом профиле пока нет документов': 'No documents in this profile yet',
  'Поделиться с врачом': 'Share with doctor',
  'Выбрать документы в «Сводке»': 'Select documents in Summary',
  'Отметьте нужные файлы и соберите один PDF': 'Pick the files you need and combine into one PDF',
  'Отправить все документы ({0})': 'Send all documents ({0})',
  'Склеит в один файл «Подборка для врача.pdf»': 'Combines them into a single PDF file',
  'Добавить': 'Add', 'Загрузить документ': 'Upload a document', 'Фото, скан или PDF с телефона': 'Photo, scan or PDF from your phone',
  'Сфотографировать': 'Take a photo', 'Снять бумажный документ камерой': 'Capture a paper document',
  'Новый документ': 'New document', 'Тип документа': 'Document type', 'Сохраняю…': 'Saving…',
  'Обрабатываю PDF…': 'Reading PDF…',
  'Сохранено: {0} · Исправить': 'Saved: {0} · Edit',
  'В избранном': 'In favourites', 'В избранное': 'Favourite', 'Исправить': 'Edit', 'Загружаю файл…': 'Loading file…',
  'Поделиться файлом': 'Share file', 'Подготавливаю…': 'Preparing…', 'Удалить': 'Delete',
  'Файл сохранён в загрузки': 'File saved to downloads', 'Файл отправлен': 'File shared',
  'Aira хранит и находит документы, но не толкует результаты и не даёт медицинских рекомендаций. Обсудите документ с вашим врачом.': 'Aira stores and finds documents. It does not interpret results or give medical advice. Discuss the document with your doctor.',
  'Добавлено в избранное': 'Added to favourites', 'Убрано из избранного': 'Removed from favourites',
  'Удалить документ? Файл будет удалён с этого устройства.': 'Delete this document? The file will be removed from this device.',
  'Документ удалён': 'Document deleted', 'Файл не найден на этом устройстве': 'File not found on this device',
  'Страница {0} из {1}': 'Page {0} of {1}', 'Показать ещё страницы ({0})': 'Show more pages ({0})',
  'Дата': 'Date', 'Клиника': 'Clinic',
  'Поддерживаются фото и PDF': 'Only photos and PDFs are supported', 'Файл больше 25 МБ': 'The file is over 25 MB',
  'Не хватает места на телефоне, файл не сохранён': 'Not enough space on your phone, the file wasn’t saved',
  'Не удалось сохранить данные на устройстве': 'Couldn’t save data on this device',
  'Настройки': 'Settings', 'Профили семьи': 'Family profiles', 'Сейчас:': 'Now:', 'всего': 'total',
  'Установить на телефон': 'Install on your phone', 'Иконка на экране и работа без интернета': 'Home screen icon, works offline',
  'Резервная копия': 'Backup', 'Сохранить архив или восстановить на новом телефоне': 'Save your archive or restore it on a new phone',
  'Язык': 'Language', 'Тема': 'Theme', 'Тёмная': 'Dark', 'Светлая': 'Light',
  'Данные и приватность': 'Data and privacy', 'Где хранятся документы': 'Where documents are stored',
  'Все документы и профили хранятся': 'All documents and profiles are stored', 'только на этом устройстве': 'only on this device',
  'в памяти приложения (IndexedDB). Никуда не отправляются.': 'in the app’s storage (IndexedDB). Nothing is sent anywhere.',
  'Если удалить приложение или очистить данные браузера, архив пропадёт. Сохраняйте резервную копию: Настройки → «Резервная копия».': 'If you delete the app or clear browser data, the archive is lost. Keep a backup: Settings → Backup.',
  'Aira не ставит диагнозы, не толкует анализы и не даёт медицинских рекомендаций. Она только хранит, находит и собирает ваши документы.': 'Aira does not diagnose, interpret tests or give medical advice. It only stores, finds and bundles your documents.',
  'Демо-профиль «Студент Студентович» вымышлен.': 'The demo profile “Студент Студентович” is fictional.',
  'Aira появится на экране телефона': 'Aira will appear on your home screen', 'Установить Aira': 'Install Aira',
  'Откройте эту страницу в <b>Safari</b>': 'Open this page in <b>Safari</b>', 'Нажмите кнопку <b>«Поделиться»</b> (квадрат со стрелкой)': 'Tap <b>Share</b> (the square with an arrow)',
  'Выберите <b>«На экран „Домой“»</b> и нажмите «Добавить»': 'Choose <b>Add to Home Screen</b> and tap Add', 'Откройте эту страницу в <b>Chrome</b>': 'Open this page in <b>Chrome</b>',
  'Нажмите меню <b>⋮</b> справа вверху': 'Tap the <b>⋮</b> menu at the top right', 'Выберите <b>«Установить приложение»</b> или «Добавить на главный экран»': 'Choose <b>Install app</b> or Add to Home screen',
  'На iPhone архив в Safari и в установленном приложении раздельный. Сначала установите Aira, потом добавляйте документы. Уже добавленные можно перенести резервной копией.': 'On iPhone, Safari and the installed app keep separate archives. Install Aira first, then add documents. You can move existing ones with a backup.',
  'Установите Aira на телефон': 'Install Aira on your phone', 'Откроется и без интернета': 'Works offline too', 'Установить': 'Install', 'Скрыть': 'Hide',
  'Придумайте пароль, не короче 8 символов': 'Choose a password, at least 8 characters', 'Повторите пароль': 'Repeat the password', 'Сохранить копию': 'Save backup',
  'Все документы и профили сохранятся в один зашифрованный файл. Без пароля файл не открыть, восстановить пароль нельзя.': 'All documents and profiles go into one encrypted file. The file can’t be opened without the password, and the password can’t be recovered.',
  'Восстановить из копии': 'Restore from a backup', 'Заменит документы на этом устройстве': 'Replaces the documents on this device',
  'Пароли не совпадают': 'Passwords don’t match', 'Шифрую…': 'Encrypting…', 'Копия готова. Не забудьте пароль': 'Backup ready. Don’t forget the password', 'Не удалось создать копию': 'Couldn’t create the backup',
  'Восстановить архив': 'Restore archive', 'Пароль от копии «': 'Password for «', 'Заменить архив': 'Replace archive',
  'Документы на этом устройстве будут заменены данными из копии.': 'Documents on this device will be replaced with the backup.',
  'Восстанавливаю…': 'Restoring…', 'Архив восстановлен:': 'Archive restored:', 'Неверный пароль или файл повреждён': 'Wrong password or damaged file', 'Это не копия Aira': 'This isn’t an Aira backup', 'Не удалось восстановить': 'Couldn’t restore',
  'Изменить профиль': 'Edit profile', 'Удалить профиль': 'Delete profile', 'Профиль удалён': 'Profile deleted',
  'Это единственный профиль, поэтому удалить его нельзя.': 'This is the only profile, so it can’t be deleted.',
  'Удалить профиль «{0}»? Вместе с ним удалятся его документы ({1}). Вернуть их можно только из резервной копии.': 'Delete the “{0}” profile? Its documents ({1}) will be deleted too. You can only get them back from a backup.',
  'Мой профиль': 'My profile', 'Заполнить профиль': 'Fill in profile', 'Пример': 'Example',
  'Сбросить всё': 'Reset everything', 'Чистый профиль и пример, как при первом запуске': 'Empty profile and the example, as on first launch', 'Всё сброшено': 'Everything was reset',
  'Удалить все профили и документы с этого устройства? Вернуть их можно только из резервной копии.': 'Delete all profiles and documents from this device? You can only get them back from a backup.',
  'Профили': 'Profiles', '+ Добавить члена семьи': '+ Add a family member', 'Новый профиль': 'New profile', 'Имя и фамилия': 'Full name',
  'Например, Маша Студентович': 'For example, Mary Smith', 'Кем приходится': 'Relation', 'Возраст': 'Age', 'Рост, см': 'Height, cm', 'Вес, кг': 'Weight, kg',
  'Сохранить': 'Save', 'Добавлен профиль:': 'Profile added:', 'Профиль:': 'Profile:', 'Профиль': 'Profile',
  'Я': 'Me', 'Сын': 'Son', 'Дочь': 'Daughter', 'Мама': 'Mother', 'Папа': 'Father', 'Брат': 'Brother', 'Сестра': 'Sister', 'Партнёр': 'Partner',
  'Документ': 'Document', 'Название': 'Title', 'Тип': 'Type', 'Например, HELIX': 'For example, HELIX', 'Зона тела': 'Body area', 'Сохранено': 'Saved',
  'Не удалось поделиться': 'Couldn’t share', 'Есть новая версия. Нажмите, чтобы обновить': 'New version available. Tap to update',
  'Показатель': 'Test', 'Результат': 'Result', 'Ед.': 'Unit', 'Реф. знач.': 'Ref. range', 'Пациент': 'Patient', 'Заключение (текст документа):': 'Report (document text):', 'не указана': 'not set',
  'Анализ крови': 'Blood test', 'Биохимический анализ крови': 'Blood chemistry', 'Анализ мочи': 'Urine test', 'ЭКГ': 'ECG', 'Флюорография': 'Fluorography', 'МРТ': 'MRI', 'КТ': 'CT', 'Компьютерная томография': 'CT scan', 'Рентген': 'X-ray', 'Заключение врача': 'Doctor’s report', 'Стоматология': 'Dentistry', 'Рецепт': 'Prescription', 'Справка': 'Certificate', 'Другое': 'Other',
  'Анализы': 'Tests', 'Обследования': 'Scans', 'Заключения': 'Reports', 'Рецепты': 'Prescriptions', 'Справки': 'Certificates',
  'Голова': 'Head', 'Зубы и челюсть': 'Teeth and jaw', 'Сердце': 'Heart', 'Лёгкие': 'Lungs', 'Живот и ЖКТ': 'Stomach', 'Спина': 'Back', 'Колено': 'Knee',
  'Назад': 'Back', 'Закрыть': 'Close', 'Прикрепить файл': 'Attach a file', 'Отправить': 'Send',
  'Поделиться медкартой': 'Share medical record', 'Сводка': 'Summary',
  'Временно недоступен': 'Temporarily unavailable',
  'Aira AI временно недоступен': 'Aira AI is temporarily unavailable',
  'Пока мы готовим умного ассистента и распознавание фото, пользуйтесь мгновенным поиском в «Сводке» — он ищет по тексту PDF, клиникам, типам документов и периодам.': 'While we prepare the AI assistant and photo recognition, use instant search in Summary — it searches PDF text, clinics, document types, and dates.',
  'Перейти к поиску': 'Go to search',
  'Чат временно недоступен': 'Chat is temporarily unavailable',
};

const KEY = 'aira.lang';
let cur = 'ru';
try { if (localStorage.getItem(KEY) === 'en') cur = 'en'; } catch (e) { /* ignore */ }
export const lang = () => cur;
export function t(ru, ...args) {
  const s = cur === 'en' && Object.hasOwn(EN, ru) ? EN[ru] : ru;
  return args.length ? s.replace(/\{(\d)\}/g, (_, i) => args[i]) : s;
}

// надписи, которые лежат прямо в index.html
const fixed = [];
export function collectStatic(root) {
  const w = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
  while (w.nextNode()) {
    const n = w.currentNode, k = n.data.trim();
    if (Object.hasOwn(EN, k)) {
      const src = n.data;
      fixed.push(() => { n.data = src.replace(k, () => t(k)); });
    }
  }
  for (const a of ['aria-label', 'placeholder']) root.querySelectorAll(`[${a}]`).forEach(el => {
    const k = el.getAttribute(a);
    if (Object.hasOwn(EN, k)) fixed.push(() => el.setAttribute(a, t(k)));
  });
  applyStatic();
}
function applyStatic() {
  document.documentElement.lang = cur;
  fixed.forEach(f => f());
}
export function setLang(l) {
  cur = l === 'en' ? 'en' : 'ru';
  try { localStorage.setItem(KEY, cur); } catch (e) { /* ignore */ }
  applyStatic();
}
