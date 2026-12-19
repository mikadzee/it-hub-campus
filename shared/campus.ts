export const events = [
  { id: 'frontend-lab', city: 'Ставрополь', title: 'Frontend Lab: от макета до Vue', category: 'Воркшоп', date: '12 декабря', time: '16:00–18:00', place: 'Ставрополь · аудитория 204', organizer: 'Клуб разработчиков', description: 'Разберём макет в Figma и соберём адаптивный интерфейс на Vue. Возьми ноутбук и приходи с любым уровнем подготовки.', mark: '↗', past: false },
  { id: 'project-demo', city: 'Ставрополь', title: 'Демо студенческих проектов', category: 'Демо-день', date: '16 декабря', time: '15:30–17:00', place: 'Ставрополь · актовый зал', organizer: 'Проектный офис', description: 'Команды покажут прототипы, расскажут о решениях и ответят на вопросы.', mark: '✳', past: false },
  { id: 'game-night', city: 'Ставрополь', title: 'Вечер студенческих игр', category: 'Встреча', date: '27 ноября', time: '17:00–19:00', place: 'Ставрополь · зона отдыха', organizer: 'Студсовет', description: 'Встреча команд и знакомство с играми, которые собрали студенты.', mark: '✦', past: true },
]

export const sections = {
  students: { title: 'Люди', subtitle: 'Найди ребят со схожими интересами', items: [
    { id: 'polina', title: 'Полина К.', category: 'Дизайн · 2 курс', description: 'Проектирую интерфейсы и ищу команду для хакатона.', tags: ['Figma', 'UX'] },
    { id: 'artem', title: 'Артём М.', category: 'Разработка · 1 курс', description: 'Собираю веб-приложения и могу помочь с фронтендом.', tags: ['Vue', 'TypeScript'] },
  ] },
  projects: { title: 'Проекты', subtitle: 'Посмотри, что делают студенты, и найди команду', items: [
    { id: 'shift', city: 'Ставрополь', openRole: 'Разработчик интерфейсов', title: 'Shift', category: 'Идёт набор', description: 'Помогаем студентам планировать командную работу. Ищем разработчика интерфейсов.', tags: ['Vue', 'TypeScript'] },
    { id: 'campus-map', city: 'Ставрополь', title: 'Карта кампуса', category: 'Прототип', description: 'Интерактивная карта аудиторий и пространств колледжа.', tags: ['Figma', 'UX'] },
  ] },
  ideas: { title: 'Идеи и обсуждения', subtitle: 'Предложи идею, задай вопрос или обсуди проект с другими студентами.', items: [
    { id: 'study-room', categorySlug: 'campus', city: 'Ставрополь', title: 'Вечерняя проектная аудитория', category: 'Обсуждение', description: 'Открывать свободный кабинет для командной работы после пар.', tags: ['Кампус'] },
    { id: 'design-club', categorySlug: 'design', city: 'Ставрополь', title: 'Клуб разбора интерфейсов', category: 'Новое', description: 'Раз в неделю обсуждать студенческие работы и давать обратную связь.', tags: ['Сообщество'] },
  ] },
}
