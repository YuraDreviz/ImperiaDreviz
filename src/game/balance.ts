import { BrandId, ManagerRole, ManagerGrade } from './types'

// =====================================================
// БРЕНДЫ
// =====================================================
export const BRAND_WEIGHTS: Record<BrandId, number> = {
  egger: 0.35,
  hettich: 0.25,
  agt: 0.15,
  cleaf: 0.15,
  slotex: 0.10
}

export const BRAND_MARGINS: Record<BrandId, number> = {
  egger: 0.28,
  hettich: 0.34,
  agt: 0.38,
  cleaf: 0.42,
  slotex: 0.46
}

// =====================================================
// КАБИНЕТЫ
// =====================================================
export const CABINET_CONFIG = {
  internet: {
    id: 'internet' as const,
    name: 'Интернет-магазин',
    unlockedAtLevel: 1,
    unlockCost: 0,
    dailyRent: 0,
    desks: 8
  },
  wholesale: {
    id: 'wholesale' as const,
    name: 'Оптовые продажи',
    unlockedAtLevel: 3,
    unlockCost: 25000,
    dailyRent: 4000,
    desks: 8
  },
  development: {
    id: 'development' as const,
    name: 'Отдел развития',
    unlockedAtLevel: 5,
    unlockCost: 40000,
    dailyRent: 6000,
    desks: 8
  }
}

// =====================================================
// МЕНЕДЖЕРЫ - Роли и зарплаты
// =====================================================
export const MANAGER_BASE_SALARIES: Record<ManagerRole, number> = {
  ecom: 1500,
  opt: 3000,
  dev: 2500,
  brand: 4000
}

export const MANAGER_HIRE_COSTS: Record<ManagerRole, number> = {
  ecom: 10000,
  opt: 40000,
  dev: 30000,
  brand: 80000
}

export const MANAGER_HIRE_COST_GROWTH = 1.35

export const GRADE_MULTIPLIERS: Record<ManagerGrade, number> = {
  1: 1,
  2: 1.6,
  3: 2.5,
  4: 4
}

export const GRADE_PROCESSING_TIMES: Record<ManagerGrade, number> = {
  1: 10, // секунд
  2: 7,
  3: 5,
  4: 3
}

export const GRADE_PROMOTION_COSTS = {
  '1->2': (baseSalary: number) => baseSalary * 5,
  '2->3': (baseSalary: number) => baseSalary * 25,
  '3->4': (baseSalary: number) => baseSalary * 120
}

export const GRADE_CONVERSION_BONUS: Record<ManagerGrade, number> = {
  1: 0,
  2: 0.05,
  3: 0.12,
  4: 0.22
}

// =====================================================
// ЛИДЫ
// =====================================================
export const BASE_LEAD_RATE_PER_MINUTE = 5
export const ONLINE_LEAD_BASE_CHECK = 5000
export const WHOLESALE_LEAD_BASE_CHECK = 80000
export const LEAD_CHECK_VARIATION = 0.3 // ±30%

export const ONLINE_LEAD_TTL = 90 // секунд
export const WHOLESALE_LEAD_TTL = 240 // секунд

export const QUEUE_BASE_CAPACITY = 40
export const QUEUE_ABSOLUTE_MAX = 250

export const LOST_CUSTOMER_POTENTIAL_MULTIPLIER = {
  burned: 0.85,
  refused: 0.85,
  overflow: 0.6
}

// =====================================================
// ОБРАБОТКА ЛИДОВ
// =====================================================
export const DIRECTOR_INTERCEPT_COOLDOWN = 8 // секунд
export const DIRECTOR_INTERCEPT_TIME = 3 // секунд
export const DIRECTOR_INTERCEPT_BONUS = 0.15 // +15% конверсии
export const DIRECTOR_INTERCEPT_XP = 2

export const DEBT_EFFICIENCY_BASE = 0.75
export const DEBT_EFFICIENCY_ACCOUNTING_BONUS = 0.03
export const DEBT_EFFICIENCY_MAX = 0.95

export const CONVERSION_CAP = 0.95

export const LEVEL_PROCESSING_SPEED_BONUS = 0.1 // -10% за уровень
export const LEVEL_CONVERSION_BONUS = 0.05 // +5% за уровень
export const LEVEL_CHECK_BONUS = 0.02 // +2% за уровень
export const LEVEL_SALARY_BONUS = 0.08 // +8% за уровень

export const XP_PER_DEAL = 1
export const XP_FORMULA = (level: number) => 5 + (level - 1) * 4

export const ADAPTATION_PENALTY = 0.25 // -25% эффективности
export const ADAPTATION_DURATION = 3600 // 1 игровой час в секундах

// =====================================================
// КОМПАНИЯ И УРОВНИ
// =====================================================
export const COMPANY_LEVEL_XP_BASE = 100
export const COMPANY_LEVEL_XP_GROWTH = 1.5

export const REPUTATION_GAIN_PER_DEAL = 0.5
export const REPUTATION_LOSS_PER_FAIL = 1

// =====================================================
// ФИНАНСЫ
// =====================================================
export const STARTING_MONEY = 100000

export const LOAN_TYPES = {
  short: {
    maxAmount: 50000,
    interestRate: 0.15, // 15%
    termDays: 7
  },
  long: {
    maxAmount: 200000,
    interestRate: 0.25, // 25%
    termDays: 30
  }
}

export const BANKRUPTCY_WARNING_THRESHOLD = 10000
export const BANKRUPTCY_CRITICAL_THRESHOLD = 0
export const BANKRUPTCY_COUNTDOWN_DAYS = 7

// =====================================================
// СКЛАД, ЛОГИСТИКА, БУХГАЛТЕРИЯ
// =====================================================
export const WAREHOUSE_BASE_UPGRADE_COST = 50000
export const WAREHOUSE_LEVEL_BONUS = 0.1 // +10% емкости за уровень

export const LOGISTICS_BASE_UPGRADE_COST = 40000
export const LOGISTICS_SPEED_BONUS = 0.05 // +5% скорости за уровень

export const ACCOUNTING_BASE_UPGRADE_COST = 30000
export const ACCOUNTING_SPEED_BONUS = 0.05 // +5% скорости за уровень

// =====================================================
// МАРКЕТИНГ
// =====================================================
export const MARKETING_BASE_COST = 5000
export const MARKETING_EFFECTIVENESS = 0.15 // +15% лидов за уровень
export const B2B_EFFECTIVENESS = 0.04 // +4% оптовых лидов за уровень
export const CRM_CONVERSION_BONUS = 0.05 // +5% конверсии за уровень

// =====================================================
// СЕЗОННОСТЬ
// =====================================================
export const SEASON_MULTIPLIERS = {
  winter: 0.8,
  spring: 1.2,
  summer: 1.0,
  autumn: 1.1
}

export const DAYS_PER_SEASON = 91

// =====================================================
// ПРОЧИЕ КОНСТАНТЫ
// =====================================================
export const MAX_MANAGERS_TOTAL = 24
export const MAX_BRAND_MANAGERS = 5

export const TICK_RATE = 10 // тиков в секунду
export const TICK_DURATION = 100 // мс на тик
export const GAME_DAY_SECONDS = 60 // 60 реальных секунд = 1 игровой день
export const AUTOSAVE_INTERVAL = 5 // секунд

export const OFFLINE_EFFICIENCY = 0.5
export const OFFLINE_MIN_DURATION = 90 // секунд
export const OFFLINE_MAX_HOURS = 8

export const BRAND_MANAGER_CONVERSION_BONUS = 0.10 // +10% за уровень по бренду
export const BRAND_MANAGER_CHECK_BONUS = 0.05 // +5% за уровень по бренду
export const BRAND_MANAGER_PROMO_DURATION = 600 // 10 минут
export const BRAND_MANAGER_PROMO_COOLDOWN = 1800 // 30 минут

export const DEV_MANAGER_PENALTY_CONVERSION = 0.85
export const DEV_MANAGER_PENALTY_TIME = 1.2

export const CALL_TASK_BASE_TIME = 30 // секунд
export const VISIT_BASE_TIME = 120 // секунд

export const ACHIEVEMENT_REWARD_BASE = 10000
export const EXHIBITION_BASE_COST = 15000
export const EXHIBITION_BASE_DURATION = 3 // дня
export const EXHIBITION_LEAD_BONUS = 0.5 // +50% лидов
