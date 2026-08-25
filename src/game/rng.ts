// Простой seeded RNG для детерминированной случайности
export class SeededRandom {
  private seed: number

  constructor(seed?: number) {
    this.seed = seed ?? Date.now()
  }

  // Linear Congruential Generator
  next(): number {
    this.seed = (this.seed * 1103515245 + 12345) & 0x7fffffff
    return this.seed / 0x7fffffff
  }

  // Случайное число в диапазоне [min, max]
  range(min: number, max: number): number {
    return min + this.next() * (max - min)
  }

  // Случайное целое в диапазоне [min, max]
  int(min: number, max: number): number {
    return Math.floor(this.range(min, max + 1))
  }

  // Случайный элемент из массива
  pick<T>(array: T[]): T {
    return array[this.int(0, array.length - 1)]
  }

  // Проверка шанса (0-1)
  chance(probability: number): boolean {
    return this.next() < probability
  }

  // Перемешивание массива (Fisher-Yates)
  shuffle<T>(array: T[]): T[] {
    const result = [...array]
    for (let i = result.length - 1; i > 0; i--) {
      const j = this.int(0, i)
      ;[result[i], result[j]] = [result[j], result[i]]
    }
    return result
  }

  // Сброс сидa
  reseed(seed: number): void {
    this.seed = seed
  }
}

// Глобальный экземпляр RNG
export const rng = new SeededRandom()

// Функции для генерации случайных имен
const MALE_NAMES = [
  'Александр', 'Дмитрий', 'Максим', 'Сергей', 'Андрей', 'Алексей', 'Артем', 'Илья', 'Кирилл', 'Михаил',
  'Владимир', 'Николай', 'Петр', 'Олег', 'Евгений', 'Иван', 'Антон', 'Павел', 'Роман', 'Виктор'
]

const FEMALE_NAMES = [
  'Анна', 'Мария', 'Елена', 'Дарья', 'Алина', 'Ирина', 'Екатерина', 'Арина', 'Полина', 'Ольга',
  'Юлия', 'Татьяна', 'Светлана', 'Наталья', 'Вероника', 'Виктория', 'Ксения', 'Анастасия', 'Валерия', 'София'
]

const LAST_NAMES = [
  'Иванов', 'Смирнов', 'Кузнецов', 'Попов', 'Васильев', 'Петров', 'Соколов', 'Михайлов', 'Новиков', 'Федоров',
  'Морозов', 'Волков', 'Алексеев', 'Лебедев', 'Семенов', 'Егоров', 'Павлов', 'Козлов', 'Степанов', 'Николаев'
]

const COMPANY_NAMES = [
  'Мебель-Мастер', 'ЛесПром', 'Фасад-Групп', 'Декор-Профи', 'СтройКомплект', 'МебельТорг', 'Элит-Фурнитура',
  'Профи-Мебель', 'Интер-Дизайн', 'Фабрика Уюта', 'Древ-Техно', 'Пласт-Сервис', 'Кромка-Люкс', 'Фурнитур-Опт'
]

export function generateClientName(): string {
  const isCompany = rng.chance(0.4) // 40% компаний
  if (isCompany) {
    return rng.pick(COMPANY_NAMES)
  }
  
  const isMale = rng.chance(0.5)
  const firstName = rng.pick(isMale ? MALE_NAMES : FEMALE_NAMES)
  const lastName = rng.pick(LAST_NAMES)
  return `${firstName} ${lastName}`
}

export function generateSeed(): number {
  return Date.now()
}
