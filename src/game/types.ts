// Бренды
export type BrandId = 'egger' | 'hettich' | 'agt' | 'cleaf' | 'slotex'

export interface Brand {
  id: BrandId
  name: string
  category: string
  weight: number // вес в корзине лида (0-1)
  margin: number // маржа (0-1)
}

export const BRANDS: Record<BrandId, Brand> = {
  egger: { id: 'egger', name: 'EGGER', category: 'ЛДСП, кромка, плиты', weight: 0.35, margin: 0.28 },
  hettich: { id: 'hettich', name: 'Hettich', category: 'Фурнитура, петли, ящики', weight: 0.25, margin: 0.34 },
  agt: { id: 'agt', name: 'AGT', category: 'МДФ-профиль, фасады', weight: 0.15, margin: 0.38 },
  cleaf: { id: 'cleaf', name: 'Cleaf', category: 'Декоративные панели', weight: 0.15, margin: 0.42 },
  slotex: { id: 'slotex', name: 'Slotex', category: 'HPL-пластики', weight: 0.10, margin: 0.46 }
}

// Типы лидов
export type LeadType = 'online' | 'wholesale'
export type LeadSource = 'marketing' | 'b2b' | 'exhibition' | 'visit' | 'referral' | 'overflow'
export type LeadStatus = 'waiting' | 'processing' | 'fulfilled' | 'lost'

export interface Lead {
  id: string
  type: LeadType
  clientName: string
  brands: BrandId[]
  potentialCheck: number
  ttl: number // секунд до истечения
  source: LeadSource
  status: LeadStatus
  createdAt: number
  branchId?: string
}

// Роли менеджеров
export type ManagerRole = 'ecom' | 'opt' | 'dev' | 'brand'
export type ManagerGrade = 1 | 2 | 3 | 4 // Джун, Мидл, Сеньор, РОП
export type ManagerStatus = 'idle' | 'working' | 'adaptating' | 'fired'

export interface Manager {
  id: string
  role: ManagerRole
  grade: ManagerGrade
  level: number
  xp: number
  salary: number
  cabinetId: string | null
  status: ManagerStatus
  currentTask: string | null
  adaptUntil: number | null
  brandId?: BrandId // для бренд-менеджера
  fired: boolean
}

// Кабинеты
export type CabinetId = 'internet' | 'wholesale' | 'development'

export interface Cabinet {
  id: CabinetId
  name: string
  unlockedAtLevel: number
  unlockCost: number
  dailyRent: number
  desks: number
  managers: string[] // IDs менеджеров
}

// Сделки
export type DealStage = 'negotiation' | 'contract' | 'warehouse' | 'logistics' | 'accounting' | 'completed'
export type DealStatus = 'active' | 'completed' | 'failed'

export interface Deal {
  id: string
  customerId: string
  managerId: string
  brands: BrandId[]
  check: number
  costPrice: number
  margin: number
  stage: DealStage
  source: LeadType
  status: DealStatus
  stageTimer: number
  failReason?: string
  createdAt: number
  branchId?: string
}

// Клиенты
export type CustomerStatus = 'active' | 'lost' | 'regular'
export type CustomerDirection = 'egger' | 'hettich' | 'agt' | 'cleaf' | 'slotex'

export interface Customer {
  id: string
  name: string
  segment: 'retail' | 'wholesale' | 'factory'
  source: string
  status: CustomerStatus
  loyalty: number // 0-100
  avgCheck: number
  orderFrequency: number // дней между заказами
  directions: Partial<Record<CustomerDirection, number>> // уровень закупок по брендам
  lostReason?: string
  returnSource?: string
  lastEvents: string[]
  lastOrderAt?: number
}

export interface LostCustomer extends Customer {
  status: 'lost'
  lostReason: string
  lostAt: number
}

export interface RegularCustomer extends Customer {
  status: 'regular'
  autoOrderEnabled: boolean
  nextAutoOrderAt: number
}

// Задачи прозвона
export type CallMode = 'reactivation' | 'upsell' | 'retention' | 'cold'

export interface CallTask {
  id: string
  customerId: string
  managerId: string
  mode: CallMode
  progress: number // 0-100
  estimatedTime: number // секунд
  startedAt: number
}

// Выезды
export type VisitType = 'cold' | 'warm' | 'partner'

export interface Visit {
  id: string
  type: VisitType
  managerId: string
  pointId?: string
  progress: number // 0-100
  estimatedTime: number
  startedAt: number
  result?: 'success' | 'fail'
  reward?: { check: number; customer?: Customer }
}

export interface ColdMapPoint {
  id: string
  name: string
  distance: number // км от офиса
  potential: 'low' | 'medium' | 'high'
  visited: boolean
}

// Финансы
export interface Loan {
  id: string
  type: 'short' | 'long'
  amount: number
  remainingAmount: number
  interestRate: number
  termDays: number
  daysRemaining: number
  dailyPayment: number
  takenAt: number
}

export interface PendingPayment {
  id: string
  dealId: string
  amount: number
  dueAt: number
  paid: boolean
}

// Кризис
export interface CrisisState {
  active: boolean
  type: 'market' | 'supplier' | 'logistics' | 'reputation'
  severity: 'light' | 'medium' | 'heavy'
  startedAt: number
  duration: number // дней
  effects: string[]
}

// Банкротство
export interface BankruptcyState {
  warning: boolean
  critical: boolean
  countdown: number // дней до банкротства
  lastWarningAt: number
}

// Склад
export interface WarehouseState {
  level: number
  capacity: number
  utilization: number // 0-1
  efficiency: number // 0-1
  upgradeCost: number
}

// Логистика
export interface LogisticsState {
  level: number
  speed: number // множитель скорости
  cost: number // стоимость доставки
  efficiency: number // 0-1
  upgradeCost: number
}

// Бухгалтерия
export interface AccountingState {
  level: number
  speed: number // множитель скорости обработки платежей
  debtProtection: number // защита при долгах
  upgradeCost: number
}

// Маркетинг
export interface MarketingState {
  level: number
  b2bLevel: number
  crmLevel: number
  dailyBudget: number
  effectiveness: number // множитель генерации лидов
}

// 1С дерево
export interface OneCTreeNode {
  id: string
  name: string
  description: string
  cost: number
  purchased: boolean
  parentId: string | null
  bonus: { type: string; value: number }
  children: string[]
}

export interface OneCTreeState {
  nodes: Record<string, OneCTreeNode>
  totalLevel: number
}

// Выставки
export interface ExhibitionState {
  active: boolean
  currentExhibition?: {
    id: string
    name: string
    cost: number
    duration: number // дней
    bonusLeadRate: number
    endsAt: number
  }
  history: Array<{ name: string; date: number; profit: number }>
}

// Рыночные события
export interface MarketEvent {
  id: string
  type: 'positive' | 'negative' | 'neutral'
  title: string
  description: string
  multiplier: number // множитель лидов
  duration: number // дней
  startedAt: number
}

export interface MiniEvent {
  id: string
  title: string
  description: string
  choices: Array<{ text: string; effect: () => void }>
}

// Сезонность
export interface SeasonState {
  currentSeason: 'winter' | 'spring' | 'summer' | 'autumn'
  dayInYear: number // 0-364
  seasonMultiplier: number
}

// Конкуренты
export interface CompetitorThreat {
  id: string
  name: string
  threatLevel: 'low' | 'medium' | 'high'
  active: boolean
  counterCost: number
  countered: boolean
}

// Филиал
export interface Branch {
  id: string
  name: string
  level: number
  cabinets: Cabinet[]
  managers: string[]
  marketingLevel: number
  leadQueue: Lead[]
  dailyProfit: number
  profitHistory: number[]
  active: boolean
  passiveIncomeEstimate: number
  unlockCost: number
  openedAt: number
}

// Компания
export interface Company {
  level: number
  reputation: number // 0-100
  xp: number
  xpToNextLevel: number
  branches: Branch[]
  mainBranch: Branch
}

// Достижения
export interface Achievement {
  id: string
  name: string
  description: string
  condition: (state: GameState) => boolean
  completed: boolean
  completedAt?: number
  reward: { money?: number; reputation?: number }
}

// Tutorial
export interface TutorialState {
  completed: boolean
  step: number
  hintsShown: Record<string, boolean>
}

// Настройки
export interface SettingsState {
  soundEnabled: boolean
  musicEnabled: boolean
  notificationsEnabled: boolean
  language: 'ru'
}

// Журнал событий
export interface GameEventLogEntry {
  id: string
  timestamp: number
  type: string
  message: string
  data?: Record<string, unknown>
}

// Офлайн отчет
export interface OfflineReport {
  offlineDuration: number // секунд
  effectiveDuration: number // с учетом 50% эффективности
  leadsGenerated: number
  dealsCompleted: number
  profitEarned: number
  eventsOccurred: GameEventLogEntry[]
}

// Игровое состояние
export interface GameState {
  // Основное
  money: number
  day: number
  time: number // внутри дня 0-1
  paused: boolean
  
  // Компания
  company: Company
  
  // Кабинеты главного филиала
  cabinets: Record<CabinetId, Cabinet>
  
  // Менеджеры
  managers: Record<string, Manager>
  
  // Лиды
  leadQueue: Lead[]
  
  // Сделки
  deals: Record<string, Deal>
  
  // Клиенты
  customers: Record<string, Customer>
  lostCustomers: Record<string, LostCustomer>
  regularCustomers: Record<string, RegularCustomer>
  
  // Задачи
  callTasks: CallTask[]
  visits: Visit[]
  coldPoints: ColdMapPoint[]
  
  // Финансы
  loans: Loan[]
  pendingPayments: PendingPayment[]
  
  // Состояния систем
  crisis: CrisisState | null
  bankruptcy: BankruptcyState
  warehouse: WarehouseState
  logistics: LogisticsState
  accounting: AccountingState
  marketing: MarketingState
  
  // Прогресс
  oneCTree: OneCTreeState
  exhibitions: ExhibitionState
  marketEvent: MarketEvent | null
  season: SeasonState
  competitors: CompetitorThreat[]
  
  // Достижения
  achievements: Achievement[]
  
  // Tutorial и настройки
  tutorial: TutorialState
  settings: SettingsState
  
  // Журнал
  eventLog: GameEventLogEntry[]
  
  // Сохранение
  lastSaveTime: number
  lastOfflineTime: number
}

// Данные сохранения
export interface SaveData {
  version: number
  savedAt: number
  state: GameState
}
