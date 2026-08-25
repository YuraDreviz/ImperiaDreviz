import { GameState, CabinetId, Manager, Deal, Customer, LostCustomer, RegularCustomer } from './types'
import { CABINET_CONFIG, STARTING_MONEY, COMPANY_LEVEL_XP_BASE } from './balance'

// Создаёт начальное состояние игры
export function createInitialState(): GameState {
  const mainBranch = {
    id: 'main',
    name: 'Главный офис',
    level: 1,
    cabinets: [
      { ...CABINET_CONFIG.internet, managers: [] },
      { ...CABINET_CONFIG.wholesale, managers: [] },
      { ...CABINET_CONFIG.development, managers: [] }
    ],
    managers: [],
    marketingLevel: 1,
    leadQueue: [],
    dailyProfit: 0,
    profitHistory: [],
    active: true,
    passiveIncomeEstimate: 0,
    unlockCost: 0,
    openedAt: Date.now()
  }

  return {
    money: STARTING_MONEY,
    day: 1,
    time: 0,
    paused: false,

    company: {
      level: 1,
      reputation: 50,
      xp: 0,
      xpToNextLevel: COMPANY_LEVEL_XP_BASE,
      branches: [mainBranch],
      mainBranch
    },

    cabinets: {
      internet: { ...CABINET_CONFIG.internet, managers: [] },
      wholesale: { ...CABINET_CONFIG.wholesale, managers: [] },
      development: { ...CABINET_CONFIG.development, managers: [] }
    },

    managers: {},
    leadQueue: [],
    deals: {},
    customers: {},
    lostCustomers: {},
    regularCustomers: {},

    callTasks: [],
    visits: [],
    coldPoints: [],

    loans: [],
    pendingPayments: [],

    crisis: null,
    bankruptcy: {
      warning: false,
      critical: false,
      countdown: 7,
      lastWarningAt: 0
    },

    warehouse: {
      level: 1,
      capacity: 100,
      utilization: 0,
      efficiency: 1,
      upgradeCost: 50000
    },

    logistics: {
      level: 1,
      speed: 1,
      cost: 1,
      efficiency: 1,
      upgradeCost: 40000
    },

    accounting: {
      level: 1,
      speed: 1,
      debtProtection: 0.75,
      upgradeCost: 30000
    },

    marketing: {
      level: 1,
      b2bLevel: 1,
      crmLevel: 1,
      dailyBudget: 5000,
      effectiveness: 1
    },

    oneCTree: {
      nodes: {},
      totalLevel: 0
    },

    exhibitions: {
      active: false,
      history: []
    },

    marketEvent: null,
    season: {
      currentSeason: 'spring',
      dayInYear: 0,
      seasonMultiplier: 1.2
    },

    competitors: [],
    achievements: [],

    tutorial: {
      completed: false,
      step: 0,
      hintsShown: {}
    },

    settings: {
      soundEnabled: true,
      musicEnabled: true,
      notificationsEnabled: true,
      language: 'ru'
    },

    eventLog: [],
    lastSaveTime: Date.now(),
    lastOfflineTime: Date.now()
  }
}

// Подсчитывает количество менеджеров по роли
export function countManagersByRole(state: GameState, role: string): number {
  return Object.values(state.managers).filter(m => m.role === role && !m.fired).length
}

// Подсчитывает общее количество активных менеджеров
export function countActiveManagers(state: GameState): number {
  return Object.values(state.managers).filter(m => !m.fired).length
}

// Проверяет, есть ли свободное место в кабинете
export function hasFreeDesk(state: GameState, cabinetId: CabinetId): boolean {
  const cabinet = state.cabinets[cabinetId]
  if (!cabinet) return false
  const activeManagers = cabinet.managers.filter(id => {
    const manager = state.managers[id]
    return manager && !manager.fired
  }).length
  return activeManagers < cabinet.desks
}

// Получает доступные столы в кабинете
export function getAvailableDesks(state: GameState, cabinetId: CabinetId): number {
  const cabinet = state.cabinets[cabinetId]
  if (!cabinet) return 0
  const activeManagers = cabinet.managers.filter(id => {
    const manager = state.managers[id]
    return manager && !manager.fired
  }).length
  return cabinet.desks - activeManagers
}

// Проверяет, открыт ли кабинет на текущем уровне компании
export function isCabinetUnlocked(state: GameState, cabinetId: CabinetId): boolean {
  const cabinet = state.cabinets[cabinetId]
  if (!cabinet) return false
  return state.company.level >= cabinet.unlockedAtLevel
}

// Находит idle менеджеров для обработки лидов
export function findIdleManagers(state: GameState, cabinetId?: CabinetId): Manager[] {
  return Object.values(state.managers).filter(m => 
    !m.fired && 
    m.status === 'idle' &&
    (!cabinetId || m.cabinetId === cabinetId)
  )
}

// Находит менеджера по ID
export function getManagerById(state: GameState, managerId: string): Manager | undefined {
  return state.managers[managerId]
}

// Находит сделку по ID
export function getDealById(state: GameState, dealId: string): Deal | undefined {
  return state.deals[dealId]
}

// Находит клиента по ID
export function getCustomerById(state: GameState, customerId: string): Customer | LostCustomer | RegularCustomer | undefined {
  return state.customers[customerId] || state.lostCustomers[customerId] || state.regularCustomers[customerId]
}

// Подсчитывает общую зарплату всех менеджеров за день
export function calculateTotalSalary(state: GameState): number {
  return Object.values(state.managers)
    .filter(m => !m.fired)
    .reduce((sum, m) => sum + m.salary, 0)
}

// Подсчитывает ежедневную аренду кабинетов
export function calculateDailyRent(state: GameState): number {
  return Object.values(state.cabinets)
    .filter(c => c.unlockedAtLevel <= state.company.level)
    .reduce((sum, c) => sum + c.dailyRent, 0)
}

// Добавляет запись в журнал событий
export function logEvent(state: GameState, type: string, message: string, data?: Record<string, unknown>): void {
  state.eventLog.unshift({
    id: `evt_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
    timestamp: Date.now(),
    type,
    message,
    data
  })
  
  // Храним только последние 100 записей
  if (state.eventLog.length > 100) {
    state.eventLog = state.eventLog.slice(0, 100)
  }
}
