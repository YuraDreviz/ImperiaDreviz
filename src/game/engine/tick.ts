import { GameState } from '../types'
import { GAME_DAY_SECONDS } from '../balance'
import { generateLead, addLeadToQueue, updateLeadTTL } from './leads'
import { updateDeals, startLeadProcessing } from './deals'
import { findBestManagerForLead, updateAdaptation } from './managers'

// Главный игровой тик (вызывается 10 раз в секунду)
export function gameTick(state: GameState): void {
  if (state.paused) return
  
  const deltaTime = 0.1 // 100мс на тик
  
  // Обновляем время
  state.time += deltaTime / GAME_DAY_SECONDS
  
  if (state.time >= 1) {
    state.time = 0
    state.day++
    onNewDay(state)
  }
  
  // Генерация лидов
  processLeadGeneration(state, deltaTime)
  
  // Обновление TTL лидов
  updateLeadTTL(state, deltaTime)
  
  // Распределение лидов по менеджерам
  distributeLeads(state)
  
  // Обновление сделок
  updateDeals(state, deltaTime)
  
  // Обновление адаптации менеджеров
  updateAdaptation(state)
  
  // Обновление задач прозвона
  updateCallTasks(state, deltaTime)
  
  // Обновление выездов
  updateVisits(state, deltaTime)
  
  // Проверка банкротства
  checkBankruptcy(state)
}

// Обработка генерации лидов
let leadAccumulator = 0

function processLeadGeneration(state: GameState, deltaTime: number): void {
  // Лиды генерируются только если есть место в очереди
  if (state.leadQueue.length >= 250) return
  
  const leadsPerSecond = calculateLeadsPerSecond(state)
  leadAccumulator += leadsPerSecond * deltaTime
  
  while (leadAccumulator >= 1) {
    const lead = generateLead(state)
    if (lead) {
      addLeadToQueue(state, lead)
    }
    leadAccumulator--
  }
}

// Расчитывает количество лидов в секунду
function calculateLeadsPerSecond(state: GameState): number {
  // Из balance: BASE_LEAD_RATE_PER_MINUTE = 5
  // С бонусами примерно 5-15 лидов в минуту = 0.08-0.25 лидов в секунду
  let rate = 5 / 60 // базовая ~0.083 лид/сек
  
  rate *= 1 + (state.marketing.level - 1) * 0.15
  rate *= 1 + (state.company.level - 1) * 0.08
  rate *= 1 + (state.company.reputation / 100) * 0.1
  rate *= state.season.seasonMultiplier
  
  if (state.exhibitions.active && state.exhibitions.currentExhibition) {
    rate *= 1 + state.exhibitions.currentExhibition.bonusLeadRate
  }
  
  if (state.marketEvent) {
    rate *= state.marketEvent.multiplier
  }
  
  return rate
}

// Автоматическое распределение лидов по менеджерам
function distributeLeads(state: GameState): void {
  // Обрабатываем лиды по очереди
  for (let i = state.leadQueue.length - 1; i >= 0; i--) {
    const lead = state.leadQueue[i]
    
    // Находим лучшего доступного менеджера
    const manager = findBestManagerForLead(state, lead.type)
    
    if (manager) {
      startLeadProcessing(state, lead.id, manager.id)
    }
  }
}

// Обновление задач прозвона
function updateCallTasks(state: GameState, deltaTime: number): void {
  for (const task of state.callTasks) {
    task.progress += (deltaTime / task.estimatedTime) * 100
    
    if (task.progress >= 100) {
      completeCallTask(state, task)
    }
  }
  
  // Удаляем завершённые задачи
  state.callTasks = state.callTasks.filter(t => t.progress < 100)
}

// Завершение задачи прозвона
function completeCallTask(state: GameState, task: any): void {
  const customer = state.lostCustomers[task.customerId] || state.customers[task.customerId]
  if (!customer) return
  
  const successChance = 0.3 + (task.mode === 'reactivation' ? 0.1 : 0)
  
  if (Math.random() < successChance) {
    // Успех - клиент возвращён или улучшен
    if ((customer as any).status === 'lost') {
      (customer as any).status = 'active'
      ;(customer as any).returnSource = 'call'
      delete (customer as any).lostReason
      delete (customer as any).lostAt
    }
    
    customer.loyalty = Math.min(100, customer.loyalty + 10)
    
    // XP менеджеру
    const manager = state.managers[task.managerId]
    if (manager) {
      manager.xp += task.mode === 'reactivation' ? 2 : 1
    }
  }
}

// Обновление выездов
function updateVisits(state: GameState, deltaTime: number): void {
  for (const visit of state.visits) {
    visit.progress += (deltaTime / visit.estimatedTime) * 100
    
    if (visit.progress >= 100) {
      completeVisit(state, visit)
    }
  }
  
  // Удаляем завершённые выезды
  state.visits = state.visits.filter(v => v.progress < 100)
}

// Завершение выезда
function completeVisit(state: GameState, visit: any): void {
  const successChance = visit.type === 'cold' ? 0.25 : 0.5
  
  if (Math.random() < successChance) {
    visit.result = 'success'
    
    // Создаём нового клиента или лид
    const newCheck = visit.type === 'cold' ? 50000 : 100000
    
    // XP менеджеру
    const manager = state.managers[visit.managerId]
    if (manager) {
      manager.xp += 2
    }
    
    state.money += newCheck
  } else {
    visit.result = 'fail'
  }
}

// Обработка нового дня
function onNewDay(state: GameState): void {
  // Списываем зарплаты
  const totalSalary = calculateTotalSalary(state)
  state.money -= totalSalary
  
  // Списываем аренду
  const totalRent = calculateDailyRent(state)
  state.money -= totalRent
  
  // Списываем платежи по кредитам
  for (const loan of state.loans) {
    loan.daysRemaining--
    state.money -= loan.dailyPayment
    loan.remainingAmount -= loan.dailyPayment
    
    if (loan.daysRemaining <= 0) {
      // Кредит погашен
      state.loans = state.loans.filter(l => l.id !== loan.id)
    }
  }
  
  // Обновляем сезонность
  state.season.dayInYear = (state.season.dayInYear + 1) % 365
  updateSeason(state)
  
  // Ежедневные события
  checkDailyEvents(state)
}

// Обновляет текущий сезон
function updateSeason(state: GameState): void {
  const day = state.season.dayInYear
  
  if (day < 91) {
    state.season.currentSeason = 'spring'
    state.season.seasonMultiplier = 1.2
  } else if (day < 182) {
    state.season.currentSeason = 'summer'
    state.season.seasonMultiplier = 1.0
  } else if (day < 273) {
    state.season.currentSeason = 'autumn'
    state.season.seasonMultiplier = 1.1
  } else {
    state.season.currentSeason = 'winter'
    state.season.seasonMultiplier = 0.8
  }
}

// Проверяет ежедневные события
function checkDailyEvents(state: GameState): void {
  // Шанс рыночного события
  if (Math.random() < 0.05 && !state.marketEvent) {
    generateMarketEvent(state)
  }
  
  // Проверка кризиса
  if (!state.crisis && Math.random() < 0.02) {
    startCrisis(state)
  }
  
  // Кризис может закончиться
  if (state.crisis) {
    state.crisis.duration--
    if (state.crisis.duration <= 0) {
      state.crisis = null
    }
  }
}

// Генерирует рыночное событие
function generateMarketEvent(state: GameState): void {
  const events = [
    { title: 'Рост спроса', multiplier: 1.3, type: 'positive' as const },
    { title: 'Падение рынка', multiplier: 0.7, type: 'negative' as const },
    { title: 'Стабильность', multiplier: 1.0, type: 'neutral' as const }
  ]
  
  const event = events[Math.floor(Math.random() * events.length)]
  
  state.marketEvent = {
    id: `evt_${Date.now()}`,
    type: event.type,
    title: event.title,
    description: '',
    multiplier: event.multiplier,
    duration: 3 + Math.floor(Math.random() * 5),
    startedAt: Date.now()
  }
}

// Начинает кризис
function startCrisis(state: GameState): void {
  const crises = [
    { type: 'market' as const, effects: ['Снижение спроса'] },
    { type: 'supplier' as const, effects: ['Задержки поставок'] },
    { type: 'logistics' as const, effects: ['Увеличение стоимости доставки'] }
  ]
  
  const crisis = crises[Math.floor(Math.random() * crises.length)]
  
  state.crisis = {
    active: true,
    type: crisis.type,
    severity: 'medium',
    startedAt: Date.now(),
    duration: 5 + Math.floor(Math.random() * 10),
    effects: crisis.effects
  }
}

// Проверяет состояние банкротства
function checkBankruptcy(state: GameState): void {
  if (state.money <= 0) {
    state.bankruptcy.countdown--
    
    if (state.bankruptcy.countdown <= 0) {
      // Игра окончена - банкротство
      state.paused = true
      // Здесь можно показать экран Game Over
    }
  } else {
    state.bankruptcy.countdown = 7
  }
}

// Подсчитывает общую зарплату
function calculateTotalSalary(state: GameState): number {
  return Object.values(state.managers)
    .filter(m => !m.fired)
    .reduce((sum, m) => sum + m.salary, 0)
}

// Подсчитывает ежедневную аренду
function calculateDailyRent(state: GameState): number {
  return Object.values(state.cabinets)
    .filter(c => c.unlockedAtLevel <= state.company.level)
    .reduce((sum, c) => sum + c.dailyRent, 0)
}
