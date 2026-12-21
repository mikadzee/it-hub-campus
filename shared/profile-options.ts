export interface ProfileOptionGroup {
  label: string;
  options: string[];
}

// Shared by registration, account settings and API validation.
export const skillGroups: ProfileOptionGroup[] = [
  { label: 'Языки программирования', options: [
    'JavaScript', 'TypeScript', 'Python', 'Java', 'C', 'C++', 'C#', 'Go', 'Rust', 'Kotlin', 'Swift',
    'PHP', 'Ruby', 'Dart', 'Scala', 'R', 'Lua', 'MATLAB', 'Julia', 'Delphi', 'Assembly', 'Bash',
    'PowerShell', 'SQL', '1С',
  ] },
  { label: 'Frontend и мобильная разработка', options: [
    'Frontend-разработка', 'HTML', 'CSS', 'SCSS', 'Sass', 'Less', 'Tailwind CSS', 'Bootstrap', 'React', 'Next.js',
    'Vue.js', 'Nuxt', 'Angular', 'Svelte', 'Astro', 'jQuery', 'Redux', 'Pinia', 'Vite', 'Webpack',
    'React Native', 'Flutter', 'SwiftUI', 'Jetpack Compose', 'Адаптивная вёрстка', 'Веб-доступность',
    'WebGL', 'Three.js', 'GSAP', 'Framer Motion', 'PWA',
  ] },
  { label: 'Backend, базы данных и API', options: [
    'Backend-разработка', 'Node.js', 'Express', 'NestJS', 'Django', 'Flask', 'FastAPI', 'Spring Boot', 'ASP.NET Core',
    'Laravel', 'Ruby on Rails', 'REST API', 'GraphQL', 'WebSocket', 'gRPC', 'PostgreSQL', 'MySQL',
    'SQLite', 'MongoDB', 'Redis', 'Firebase', 'Supabase', 'Prisma', 'ORM', 'Elasticsearch',
    'RabbitMQ', 'Apache Kafka', 'Микросервисы', 'Проектирование баз данных',
  ] },
  { label: 'Инфраструктура и безопасность', options: [
    'Git', 'GitHub', 'GitLab', 'Docker', 'Kubernetes', 'Linux', 'Windows Server', 'Nginx', 'Apache',
    'CI/CD', 'GitHub Actions', 'Terraform', 'Ansible', 'AWS', 'Google Cloud', 'Microsoft Azure',
    'Railway', 'Vercel', 'Компьютерные сети', 'Cisco', 'TCP/IP', 'DNS', 'Администрирование',
    'Кибербезопасность', 'Пентест', 'OWASP', 'Wireshark', 'Криптография', 'Мониторинг',
  ] },
  { label: 'Данные и искусственный интеллект', options: [
    'Машинное обучение', 'Глубокое обучение', 'Анализ данных', 'Визуализация данных',
    'Pandas', 'NumPy', 'Scikit-learn', 'TensorFlow', 'PyTorch', 'Jupyter', 'OpenCV',
    'NLP', 'LLM', 'Prompt Engineering', 'RAG', 'Статистика', 'Excel', 'Google Sheets',
    'Power BI', 'Tableau', 'ETL', 'Data Engineering', 'Data Science',
  ] },
  { label: 'Тестирование и качество', options: [
    'Ручное тестирование', 'Автоматизированное тестирование', 'Unit-тестирование',
    'Интеграционное тестирование', 'Playwright', 'Cypress', 'Jest', 'Vitest', 'Postman',
    'Selenium', 'Тестирование API', 'Составление тест-кейсов', 'Отладка', 'Code Review',
  ] },
  { label: 'Дизайн и визуальные коммуникации', options: [
    'Figma', 'UX/UI', 'UX-исследования', 'Прототипирование', 'Дизайн-системы', 'Графический дизайн',
    'Веб-дизайн', 'Mobile UI', 'Типографика', 'Композиция', 'Цветокоррекция', 'Иллюстрация',
    'Брендинг', 'Adobe Photoshop', 'Adobe Illustrator', 'Adobe InDesign', 'Canva', 'Tilda',
    'Webflow', 'Framer', 'Sketch', 'After Effects', 'Motion Design', 'Blender', 'Cinema 4D',
    '3D-моделирование', '3D-анимация', 'CAD', 'AutoCAD', 'Fusion 360', 'Фотография',
  ] },
  { label: 'Медиа и создание контента', options: [
    'Видеомонтаж', 'Adobe Premiere Pro', 'DaVinci Resolve', 'Final Cut Pro', 'CapCut',
    'Съёмка видео', 'Ретушь фотографий', 'Сценарное мастерство', 'Копирайтинг',
    'Сторителлинг', 'Подкастинг', 'Sound Design', 'Звукозапись', 'FL Studio', 'Ableton Live',
    'Музыкальное продюсирование', 'OBS Studio', 'Ведение блога', 'Публичные выступления',
  ] },
  { label: 'Игры, электроника и инженерия', options: [
    'Unity', 'Unreal Engine', 'Godot', 'Game Design', 'Level Design', 'Пиксель-арт',
    'Анимация персонажей', 'Робототехника', 'Arduino', 'Raspberry Pi', 'ESP32', 'IoT',
    '3D-печать', 'Электроника', 'Пайка', 'Сборка ПК', 'Embedded-разработка',
  ] },
  { label: 'Бизнес, продукт и маркетинг', options: [
    'Product Management', 'Project Management', 'Agile', 'Scrum', 'Kanban', 'Jira', 'Notion',
    'Бизнес-анализ', 'Продуктовая аналитика', 'Исследование рынка', 'Маркетинг', 'SMM',
    'SEO', 'Таргетированная реклама', 'Контент-маркетинг', 'Продажи', 'Переговоры',
    'Финансовое планирование', 'Предпринимательство', 'Презентации', 'Microsoft Office',
    'Управление командой', 'Организация мероприятий',
  ] },
  { label: 'Коммуникация и языки', options: [
    'Командная работа', 'Лидерство', 'Критическое мышление', 'Тайм-менеджмент',
    'Решение задач', 'Креативное мышление', 'Наставничество', 'Деловая переписка',
    'Английский язык', 'Немецкий язык', 'Французский язык', 'Испанский язык',
    'Китайский язык', 'Японский язык', 'Корейский язык', 'Арабский язык',
    'Турецкий язык', 'Перевод', 'Русская жестовая речь',
  ] },
  { label: 'Практические и творческие навыки', options: [
    'Рисование', 'Живопись', 'Вокал', 'Гитара', 'Фортепиано', 'Танцы', 'Актёрское мастерство',
    'Кулинария', 'Шитьё', 'Вязание', 'Первая помощь', 'Спортивное судейство',
    'Тренерская деятельность', 'Волонтёрство', 'Научные исследования', 'Работа с источниками',
  ] },
];

export const interestGroups: ProfileOptionGroup[] = [
  { label: 'Технологии и наука', options: [
    'Технологии', 'Программирование', 'Веб-разработка', 'Мобильные приложения', 'Искусственный интеллект',
    'Кибербезопасность', 'Робототехника', 'Электроника', 'Компьютерные сети', 'Разработка игр',
    'Космос', 'Астрономия', 'Математика', 'Физика', 'Химия', 'Биология', 'Медицина',
    'Инженерия', 'Научпоп', 'Гаджеты', 'Сборка компьютеров', '3D-печать', 'Блокчейн',
    'Open Source', 'Хакатоны', 'Олимпиады', 'Виртуальная реальность', 'Экология',
  ] },
  { label: 'Дизайн и творчество', options: [
    'Дизайн', 'UX/UI-дизайн', 'Графический дизайн', 'Дизайн интерьеров', 'Архитектура', 'Мода',
    'Рисование', 'Живопись', 'Скетчинг', 'Иллюстрация', 'Каллиграфия', 'Фотография',
    'Видеосъёмка', 'Видеомонтаж', 'Анимация', '3D-графика', 'Моушн-дизайн',
    'Керамика', 'Скульптура', 'Рукоделие', 'Вязание', 'Шитьё', 'Оригами', 'DIY',
    'Косплей', 'Коллекционирование', 'Музеи', 'Выставки',
  ] },
  { label: 'Спорт и активный отдых', options: [
    'Спорт', 'Футбол', 'Баскетбол', 'Волейбол', 'Пляжный волейбол', 'Хоккей', 'Теннис',
    'Настольный теннис', 'Бадминтон', 'Плавание', 'Бег', 'Лёгкая атлетика', 'Велоспорт',
    'Тренажёрный зал', 'Калистеника', 'Воркаут', 'Кроссфит', 'Пауэрлифтинг', 'Тяжёлая атлетика',
    'Бодибилдинг', 'Фитнес', 'Йога', 'Пилатес', 'Гимнастика', 'Стретчинг', 'Акробатика',
    'ММА', 'Бокс', 'Кикбоксинг', 'Муай-тай', 'Вольная борьба', 'Греко-римская борьба', 'Самбо',
    'Дзюдо', 'Карате', 'Тхэквондо', 'Грэпплинг', 'Бразильское джиу-джитсу', 'Фехтование',
    'Скалолазание', 'Альпинизм', 'Лыжи', 'Сноуборд', 'Фигурное катание', 'Скейтбординг',
    'Ролики', 'Сёрфинг', 'Дайвинг', 'Паркур', 'Автоспорт', 'Картинг', 'Стрельба из лука',
    'Шахматы', 'Шашки', 'Спортивное ориентирование', 'Боулинг', 'Бильярд',
  ] },
  { label: 'Игры и развлечения', options: [
    'Игры', 'Видеоигры', 'Киберспорт', 'Стратегии', 'Шутеры', 'RPG', 'Инди-игры', 'Симуляторы',
    'Minecraft', 'Counter-Strike 2', 'Dota 2', 'Valorant', 'Fortnite', 'Roblox',
    'League of Legends', 'Genshin Impact', 'Настольные игры', 'Карточные игры',
    'Головоломки', 'Квесты', 'Dungeons & Dragons', 'Стриминг', 'Квизы',
  ] },
  { label: 'Музыка, кино и культура', options: [
    'Музыка', 'Рок', 'Хип-хоп', 'Рэп', 'Поп-музыка', 'Джаз', 'Классическая музыка',
    'Электронная музыка', 'K-pop', 'Концерты', 'Вокал', 'Гитара', 'Фортепиано',
    'Барабаны', 'DJ', 'Создание музыки', 'Танцы', 'Хип-хоп танцы', 'Брейк-данс',
    'Кино', 'Сериалы', 'Аниме', 'Манга', 'Комиксы', 'Театр', 'Стендап', 'Подкасты',
    'Чтение', 'Поэзия', 'Писательство', 'История', 'Культура народов', 'Изучение языков',
  ] },
  { label: 'Общество, бизнес и образование', options: [
    'Предпринимательство', 'Стартапы', 'Маркетинг', 'Экономика', 'Финансовая грамотность',
    'Инвестиции', 'Психология', 'Философия', 'Саморазвитие', 'Публичные выступления',
    'Блогинг', 'Журналистика', 'Волонтёрство', 'Студенческое самоуправление',
    'Организация мероприятий', 'Дебаты', 'Наставничество', 'Социальные проекты',
    'Образование', 'Изучение профессий', 'Юриспруденция',
  ] },
  { label: 'Образ жизни и путешествия', options: [
    'Путешествия', 'Туризм', 'Походы', 'Кемпинг', 'География', 'Природа',
    'Горные прогулки', 'Рыбалка', 'Наблюдение за птицами', 'Садоводство', 'Растения',
    'Животные', 'Кинология', 'Кулинария', 'Выпечка', 'Кофе', 'Чайная культура',
    'Гастрономия', 'Здоровый образ жизни', 'Медитация', 'Уход за собой',
    'Автомобили', 'Мотоциклы', 'Путешествия на автомобиле', 'Моделизм',
  ] },
];

const normalize = (value: string) => value.trim().toLocaleLowerCase('ru').replace(/ё/g, 'е');

const aliases: Record<string, string> = {
  vue: 'Vue.js', vuejs: 'Vue.js', 'vue 3': 'Vue.js', 'vue3': 'Vue.js',
  js: 'JavaScript', ts: 'TypeScript', reactjs: 'React', 'react.js': 'React', 'node': 'Node.js',
  nodejs: 'Node.js', 'nuxt 3': 'Nuxt', 'nuxt 4': 'Nuxt', 'nuxt.js': 'Nuxt',
  postgres: 'PostgreSQL', 'с++': 'C++', 'с#': 'C#', 'c sharp': 'C#',
  'ux': 'UX/UI', 'ui': 'UX/UI', 'ui/ux': 'UX/UI', 'machine learning': 'Машинное обучение',
  'пайтон': 'Python', 'питон': 'Python', 'фигма': 'Figma', 'джава': 'Java', 'джаваскрипт': 'JavaScript',
  ai: 'Искусственный интеллект', 'ии': 'Искусственный интеллект', 'mma': 'ММА',
  'бжж': 'Бразильское джиу-джитсу', 'bjj': 'Бразильское джиу-джитсу',
  'паркур': 'Паркур', 'cs2': 'Counter-Strike 2', 'кс2': 'Counter-Strike 2',
  'дота': 'Dota 2', 'майнкрафт': 'Minecraft', 'английский': 'Английский язык',
};

/** Match the input against the canonical label and its known search aliases. */
export function matchesProfileOption(option: string, query: string) {
  const term = normalize(query);
  return normalize(option).includes(term) || Object.entries(aliases).some(([alias, target]) =>
    target === option && alias.includes(term));
}

/** Accept current arrays and existing comma-separated API values. */
export function parseProfileOptions(value: unknown, groups: ProfileOptionGroup[]) {
  const available = new Map(groups.flatMap(group => group.options).map(option => [normalize(option), option]));
  const input = typeof value === 'string' ? value.split(',') : Array.isArray(value) ? value : null;
  if (!input) return null;
  const selected: string[] = [];
  const invalid: string[] = [];
  for (const raw of input) {
    if (typeof raw !== 'string') return null;
    const key = normalize(raw);
    if (!key) continue;
    const canonical = available.get(key) ?? available.get(normalize(Object.hasOwn(aliases, key) ? aliases[key]! : key));
    if (!canonical) invalid.push(raw);
    else if (!selected.includes(canonical)) selected.push(canonical);
  }
  return { selected, invalid };
}

export const profileOptionsMaxLength = 1000;

export function validateProfileOptions(value: unknown, groups: ProfileOptionGroup[]) {
  const parsed = parseProfileOptions(value, groups);
  if (!parsed || parsed.invalid.length) return null;
  const serialized = parsed.selected.join(', ');
  return serialized.length <= profileOptionsMaxLength ? serialized : null;
}
