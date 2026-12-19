export const profileCovers = [
  { id: 'winter', name: 'Синий час', category: 'Зима', image: 'winter.jpg', color: '#283e65' },
  { id: 'holiday', name: 'Огни праздника', category: 'Зима', image: 'holiday.jpg', color: '#493d5c' },
  { id: 'snow-city', name: 'Снежный город', category: 'Зима', image: 'snow-city.jpg', color: '#41364f' },
  { id: 'winter-stars', name: 'Зимняя ночь', category: 'Зима', image: 'winter-stars.jpg', color: '#282634' },
  { id: 'city', name: 'Ночной ритм', category: 'Город', image: 'city.jpg', color: '#382a4c' },
  { id: 'mountain', name: 'Горизонт', category: 'Природа', image: 'mountain.jpg', color: '#788f89' },
  { id: 'spring', name: 'Цветущая весна', category: 'Природа', image: 'spring.jpg', color: '#be8ca8' },
  { id: 'summer', name: 'Летний берег', category: 'Природа', image: 'summer.jpg', color: '#287f9e' },
  { id: 'autumn', name: 'Золотой лес', category: 'Природа', image: 'autumn.jpg', color: '#9b6c43' },
  { id: 'space', name: 'Млечный путь', category: 'Космос', image: 'space.jpg', color: '#171e46' },
  { id: 'aurora', name: 'Сиреневая волна', category: 'Абстракция', image: '', color: 'radial-gradient(ellipse at 18% 20%,#b1a3ff 0%,transparent 55%),radial-gradient(ellipse at 85% 20%,#ffc9ee 0%,transparent 50%),linear-gradient(125deg,#382b80,#9d65ce)' },
  { id: 'digital', name: 'Digital horizon', category: 'Абстракция', image: '', color: 'radial-gradient(ellipse at 78% 15%,#bd23ff 0%,transparent 45%),linear-gradient(120deg,#152344,#30266e 70%,#2b8a99)' },
] as const;
export type ProfileCoverId = typeof profileCovers[number]['id'];
export const defaultCover = 'aurora';
export const isProfileCover = (value: unknown): value is ProfileCoverId => profileCovers.some(cover => cover.id === value);
