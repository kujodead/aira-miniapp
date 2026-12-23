// Язык интерфейса. Ключ словаря — русская строка; {0}, {1} — подстановки.
// Документы, записи и имена пользователя не переводятся.
const EN = {
  'год': 'year', 'года': 'years', 'лет': 'years', 'кг': 'kg', 'см': 'cm', 'мес': 'mo', 'док.': 'docs',
  'документ': 'document', 'документа': 'documents', 'документов': 'documents', 'члена': 'member', 'членов': 'members',
  'Загрузите документы — зоны появятся на теле': 'Add documents and body areas will light up',
  'не запланировано': 'not scheduled', 'Самочувствие': 'How I felt', 'Здесь пока пусто': 'Nothing here yet',
  'Записать самочувствие': 'Log how I feel', 'Зафиксируй:': 'Log:', 'Зафиксируй: ': 'Log: ',
  '3D недоступно — выберите зону ниже': '3D is unavailable. Pick an area below',
  'Все': 'All', '★ Избранное': '★ Favourites', 'Все ›': 'All ›',
  'Документов пока нет.<br>Нажмите «+», чтобы добавить фото или PDF.': 'No documents yet.<br>Tap “+” to add a photo or PDF.',
  'Отмечайте важные документы звёздочкой —<br>они будут здесь под рукой на приёме у врача.': 'Star important documents<br>to have them at hand at the doctor’s.',
  'Добавить': 'Add', 'Загрузить документ': 'Upload a document', 'Фото, скан или PDF с телефона': 'Photo, scan or PDF from your phone',
  'Сфотографировать': 'Take a photo', 'Снять бумажный документ камерой': 'Capture a paper document',
  '«Болела голова вечером»': '“Had a headache this evening”',
  'В избранном': 'In favourites', 'В избранное': 'Favourite', 'Исправить': 'Edit', 'Загружаю файл…': 'Loading file…',
  'Связано с событиями': 'Related events', 'Поделиться': 'Share', 'Удалить': 'Delete',
  'Aira хранит и находит документы, но не толкует результаты и не даёт медицинских рекомендаций. Обсудите документ с вашим врачом.': 'Aira stores and finds documents. It does not interpret results or give medical advice. Discuss the document with your doctor.',
  'Добавлено в избранное': 'Added to favourites', 'Убрано из избранного': 'Removed from favourites',
  'Удалить документ? Файл будет удалён с этого устройства.': 'Delete this document? The file will be removed from this device.',
  'Документ удалён': 'Document deleted', 'Файл не найден на этом устройстве': 'File not found on this device', 'Страница 1 из': 'Page 1 of',
  'Дата': 'Date', 'Клиника': 'Clinic', 'реф.': 'ref.', '— из Aira': '— from Aira',
  'Найди анализы крови в середине 2025': 'Find blood tests from mid 2025',
  'Болела спина весь день, зафиксируй': 'My back hurt all day, log it',
  'Я не даю медицинских советов и не толкую результаты — это может сделать только врач.\n\nНо я могу быстро найти нужные документы, чтобы показать их на приёме.': 'I don’t give medical advice or interpret results. Only a doctor can do that.\n\nBut I can quickly find the documents to show at your appointment.',
  'Найти анализы крови': 'Find blood tests', 'q:Найди анализы крови': 'q:Find blood tests', 'Что ты умеешь?': 'What can you do?', 'q:Что ты умеешь?': 'q:What can you do?',
  'Привет{0}! Я Aira — храню твою медицинскую историю.\n\n• <b>Пришли фото или PDF</b> — я сохраню документ и разложу по полочкам\n• <b>Спроси</b>: «найди ЭКГ за прошлый год», «покажи рецепты»\n• <b>Запиши самочувствие</b>: «болела голова вечером, зафиксируй»\n\nЯ не ставлю диагнозы и не даю советов — только нахожу и показываю твои документы.': 'Hi{0}! I’m Aira, I keep your medical history.\n\n• <b>Send a photo or PDF</b> and I’ll save and sort it\n• <b>Ask</b>: “find ECG from last year”, “show prescriptions”\n• <b>Log how you feel</b>: “had a headache this evening, log it”\n\nI don’t diagnose or give advice. I only find and show your documents.',
  'Записал в дневник самочувствия:': 'Added to your diary:', 'Профиль': 'Profile', 'Профиль:': 'Profile:', 'Зона': 'Area', 'Время': 'Time',
  'Открыть «{0}»': 'Open “{0}”', 'Отменить': 'Undo', ' у {0}': ' for {0}',
  'Ничего не нашёл{0}{1}.\n\nПопробуй по-другому: «анализ крови», «ЭКГ», «рецепты», «справки», или укажи период — «в 2025», «прошлым летом».': 'Nothing found{0}{1}.\n\nTry “blood test”, “ECG”, “prescriptions”, “certificates”, or add a period: “in 2025”, “last summer”.',
  'Показать все документы': 'Show all documents', 'Нашёл {0} {1}{2}{3}:': 'Found {0} {1}{2}{3}:', '…и ещё {0}': '…and {0} more',
  'Документов{0}{1} не нашёл.': 'No documents found{0}{1}.', 'Записи о самочувствии:': 'Diary entries:', 'Перейти в профиль {0}': 'Go to {0} profile',
  'Запись удалена.': 'Entry deleted.', 'Готово': 'Done',
  'На тарифе {0} можно хранить до {1} файлов — лимит исчерпан.': 'The {0} plan stores up to {1} files. You’ve reached the limit.',
  'Тарифы': 'Plans', 'Поддерживаются фото и PDF': 'Only photos and PDFs are supported', 'Файл больше 25 МБ': 'The file is over 25 MB',
  'Не хватает места на телефоне, файл не сохранён': 'Not enough space on your phone, the file wasn’t saved',
  'дата загрузки': 'upload date', 'не определена': 'unknown', 'Принял твой документ!': 'Got your document!', 'Записал:': 'Saved as:',
  'Открыть': 'Open', 'Принял файл и сохранил.': 'File received and saved.',
  'Текст с фото в прототипе не распознаётся — подскажи, что это за документ:': 'This prototype can’t read text in photos yet. What kind of document is it?',
  'Тип не удалось определить автоматически — подскажи, что это за документ:': 'I couldn’t detect the type. What kind of document is it?',
  'Исправить вручную': 'Edit manually', 'Настройки': 'Settings', 'Профили семьи': 'Family profiles', 'Сейчас:': 'Now:', 'всего': 'total',
  'Тариф {0}': '{0} plan', 'Файлов:': 'Files:', 'из': 'of', 'Установить на телефон': 'Install on your phone',
  'Иконка на экране и работа без интернета': 'Home screen icon, works offline', 'Резервная копия': 'Backup',
  'Сохранить архив или восстановить на новом телефоне': 'Save your archive or restore it on a new phone', 'Язык': 'Language', 'Тема': 'Theme', 'Тёмная': 'Dark', 'Светлая': 'Light',
  'Данные и приватность': 'Data and privacy', 'Где хранятся документы': 'Where documents are stored',
  'Это прототип. Все документы и записи хранятся': 'This is a prototype. All documents and entries are stored', 'только на этом устройстве': 'only on this device',
  'в памяти приложения. Никуда не отправляются.': 'in the app’s storage. Nothing is sent anywhere.',
  'Если удалить приложение или очистить данные браузера, архив пропадёт. Сохраняйте резервную копию: Настройки → «Резервная копия».': 'If you delete the app or clear browser data, the archive is lost. Keep a backup: Settings → Backup.',
  'Aira не ставит диагнозы, не толкует анализы и не даёт медицинских рекомендаций. Она только хранит, находит и показывает ваши документы.': 'Aira does not diagnose, interpret tests or give medical advice. It only stores, finds and shows your documents.',
  'Демо-профиль «Студент Студентович» вымышлен.': 'The demo profile “Студент Студентович” is fictional.',
  'Aira появится на экране телефона': 'Aira will appear on your home screen', 'Установить Aira': 'Install Aira',
  'Откройте эту страницу в <b>Safari</b>': 'Open this page in <b>Safari</b>', 'Нажмите кнопку <b>«Поделиться»</b> (квадрат со стрелкой)': 'Tap <b>Share</b> (the square with an arrow)',
  'Выберите <b>«На экран „Домой“»</b> и нажмите «Добавить»': 'Choose <b>Add to Home Screen</b> and tap Add', 'Откройте эту страницу в <b>Chrome</b>': 'Open this page in <b>Chrome</b>',
  'Нажмите меню <b>⋮</b> справа вверху': 'Tap the <b>⋮</b> menu at the top right', 'Выберите <b>«Установить приложение»</b> или «Добавить на главный экран»': 'Choose <b>Install app</b> or Add to Home screen',
  'На iPhone архив в Safari и в установленном приложении раздельный. Сначала установите Aira, потом добавляйте документы. Уже добавленные можно перенести резервной копией.': 'On iPhone, Safari and the installed app keep separate archives. Install Aira first, then add documents. You can move existing ones with a backup.',
  'Установите Aira на телефон': 'Install Aira on your phone', 'Откроется и без интернета': 'Works offline too', 'Установить': 'Install', 'Скрыть': 'Hide',
  'Придумайте пароль, не короче 8 символов': 'Choose a password, at least 8 characters', 'Повторите пароль': 'Repeat the password', 'Сохранить копию': 'Save backup',
  'Все документы, профили и записи сохранятся в один зашифрованный файл. Переписка с Aira в него не входит. Без пароля файл не открыть, восстановить пароль нельзя.': 'All documents, profiles and entries go into one encrypted file. Your chat with Aira is not included. The file can’t be opened without the password, and the password can’t be recovered.',
  'Восстановить из копии': 'Restore from a backup', 'Заменит документы на этом устройстве': 'Replaces the documents on this device',
  'Пароли не совпадают': 'Passwords don’t match', 'Шифрую…': 'Encrypting…', 'Копия готова. Не забудьте пароль': 'Backup ready. Don’t forget the password', 'Не удалось создать копию': 'Couldn’t create the backup',
  'Восстановить архив': 'Restore archive', 'Пароль от копии «': 'Password for «', 'Заменить архив': 'Replace archive',
  'Документы и записи на этом устройстве будут заменены данными из копии.': 'Documents and entries on this device will be replaced with the backup.',
  'Восстанавливаю…': 'Restoring…', 'Архив восстановлен:': 'Archive restored:', 'Неверный пароль или файл повреждён': 'Wrong password or damaged file', 'Это не копия Aira': 'This isn’t an Aira backup', 'Не удалось восстановить': 'Couldn’t restore',
  'Изменить профиль': 'Edit profile', 'Удалить профиль': 'Delete profile', 'Профиль удалён': 'Profile deleted', 'Этот профиль удалён': 'This profile was deleted',
  'Это единственный профиль, поэтому удалить его нельзя.': 'This is the only profile, so it can’t be deleted.',
  'Удалить профиль «{0}»? Вместе с ним удалятся его документы ({1}) и записи. Вернуть их можно только из резервной копии.': 'Delete the “{0}” profile? Its documents ({1}) and entries will be deleted too. You can only get them back from a backup.',
  'Мой профиль': 'My profile', 'Заполнить профиль': 'Fill in profile', 'Пример': 'Example', 'Покажи рецепты': 'Show prescriptions',
  'Очистить чат': 'Clear chat', 'Очистить чат? Документы и записи останутся.': 'Clear the chat? Your documents and entries will stay.',
  'Фото': 'Photo', 'Выбрать из галереи': 'Choose from gallery', 'PDF с телефона': 'PDF from your phone', 'Сделать новое фото': 'Take a new photo',
  'Сбросить всё': 'Reset everything', 'Чистый профиль и пример, как при первом запуске': 'Empty profile and the example, as on first launch', 'Всё сброшено': 'Everything was reset',
  'Удалить все профили, документы и записи с этого устройства? Вернуть их можно только из резервной копии.': 'Delete all profiles, documents and entries from this device? You can only get them back from a backup.',
  'Добавьте Aira на главный экран': 'Add Aira to your home screen', 'Будет открываться как обычное приложение, даже без интернета.': 'It opens like a regular app, even offline.', 'Позже': 'Later',
  'Профили': 'Profiles', '+ Добавить члена семьи': '+ Add a family member', 'до': 'up to', 'семьи.': 'of your family.',
  'На тарифе {0} лимит членов семьи': 'Family limit reached on the {0} plan', 'Новый профиль': 'New profile', 'Имя и фамилия': 'Full name', 'Например, Маша Студентович': 'For example, Mary Smith',
  'Кем приходится': 'Relation', 'Возраст': 'Age', 'Рост, см': 'Height, cm', 'Вес, кг': 'Weight, kg', 'Сохранить': 'Save', 'Добавлен профиль:': 'Profile added:',
  'Я': 'Me', 'Сын': 'Son', 'Дочь': 'Daughter', 'Мама': 'Mother', 'Папа': 'Father', 'Брат': 'Brother', 'Сестра': 'Sister', 'Партнёр': 'Partner',
  'Членов семьи:': 'Family members:', 'Текущий тариф': 'Current plan', 'Подключить за {0}₽': 'Get for {0}₽', 'Перейти на Free': 'Switch to Free',
  'Прототип: оплата не подключена, тариф переключается сразу для демонстрации.': 'Prototype: payments are off, plans switch instantly for the demo.', 'Тариф {0} включён (демо, без оплаты)': '{0} plan is on (demo, no payment)',
  'Документ': 'Document', 'Название': 'Title', 'Тип': 'Type', 'Например, HELIX': 'For example, HELIX', 'Зона тела': 'Body area', 'Сохранено': 'Saved',
  'Медкарта': 'Medical record', 'Документы': 'Documents', 'Скопировано — вставьте в чат с врачом': 'Copied. Paste it into a chat with your doctor', 'Не удалось поделиться': 'Couldn’t share',
  'Не удалось загрузить демо-данные': 'Couldn’t load demo data', 'Есть новая версия. Нажмите, чтобы обновить': 'New version available. Tap to update',
  'Показатель': 'Test', 'Результат': 'Result', 'Ед.': 'Unit', 'Реф. знач.': 'Ref. range', 'Пациент': 'Patient', 'Заключение (текст документа):': 'Report (document text):', 'не указана': 'not set',
  'Анализ крови': 'Blood test', 'Биохимический анализ крови': 'Blood chemistry', 'Анализ мочи': 'Urine test', 'ЭКГ': 'ECG', 'Флюорография': 'Fluorography', 'МРТ': 'MRI', 'КТ': 'CT', 'Компьютерная томография': 'CT scan', 'Рентген': 'X-ray', 'Заключение врача': 'Doctor’s report', 'Стоматология': 'Dentistry', 'Рецепт': 'Prescription', 'Справка': 'Certificate', 'Другое': 'Other',
  'Анализы': 'Tests', 'Обследования': 'Scans', 'Заключения': 'Reports', 'Рецепты': 'Prescriptions', 'Справки': 'Certificates',
  'Голова': 'Head', 'Зубы и челюсть': 'Teeth and jaw', 'Сердце': 'Heart', 'Лёгкие': 'Lungs', 'Живот и ЖКТ': 'Stomach', 'Спина': 'Back', 'Колено': 'Knee',
  'Загрузка фото, PDF и скриншотов': 'Upload photos, PDFs and screenshots', 'До 20 файлов за всё время': 'Up to 20 files in total', 'До 3 AI-запросов в месяц': 'Up to 3 AI requests a month',
  'Всё из Free': 'Everything in Free', 'До 50 файлов': 'Up to 50 files', 'До 7 AI-запросов в месяц': 'Up to 7 AI requests a month', 'Поиск документов и AI-сводка': 'Document search and AI summary',
  'Цифровой двойник — можно поделиться с семьёй': 'Digital twin you can share with family', '1 член семьи, без рекламы': '1 family member, no ads', 'Всё из Pro': 'Everything in Pro', 'Без ограничений на файлы и AI-запросы': 'Unlimited files and AI requests', 'До 2 членов семьи': 'Up to 2 family members',
  'Назад': 'Back', 'Быстрые действия': 'Quick actions', 'Закрыть': 'Close', 'Сообщение': 'Message', 'Прикрепить файл': 'Attach a file', 'Команды': 'Commands', 'Отправить': 'Send',
  'Загружаю 3D-модель…': 'Loading 3D model…', 'Поделиться медкартой': 'Share medical record', 'Сводка': 'Summary',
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
    if (Object.hasOwn(EN, k)) { const src = n.data; fixed.push(() => { n.data = src.replace(k, () => t(k)); }); }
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
