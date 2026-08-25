import { GameState, Manager, Lead, Deal } from '../types'
import { rng } from '../rng'
import { 
  GRADE_PROCESSING_TIMES, LEVEL_PROCESSING_SPEED_BONUS, ADAPTATION_PENALTY,
  DEBT_EFFICIENCY_BASE, DEBT_EFFICIENCY_ACCOUNTING_BONUS, DEBT_EFFICIENCY_MAX,
  CONVERSION_CAP, GRADE_CONVERSION_BONUS, LEVEL_CONVERSION_BONUS, BRAND_MANAGER_CONVERSION_BONUS,
  BRAND_MANAGER_CHECK_BONUS, LEVEL_CHECK_BONUS, DIRECTOR_INTERCEPT_BONUS,
  XP_PER_DEAL, XP_FORMULA, REPUTATION_GAIN_PER_DEAL, REPUTATION_LOSS_PER_FAIL,
  DEV_MANAGER_PENALTY_CONVERSION, DEV_MANAGER_PENALTY_TIME, BRAND_MARGINS
} from '../balance'
import { logEvent } from '../selectors'

// Начинает обработку лида менеджером
export function startLeadProcessing(state: GameState, leadId: string, managerId: string): void {
  const manager = state.managers[managerId]
  if (!manager || manager.status !== 'idle') return
  
  const leadIndex = state.leadQueue.findIndex(l => l.id === leadId)
  if (leadIndex === -1) return
  
  const lead = state.leadQueue[leadIndex]
  
  // Удаляем лид из очереди
  state.leadQueue.splice(leadIndex, 1)
  
  // Рассчитываем время обработки
  const processingTime = calculateProcessingTime(state, manager, lead)
  
  // Создаём сделку
  const deal: Deal = {
    id: `deal_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
    customerId: `cust_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
    managerId: manager.id,
    brands: [...lead.brands],
    check: calculateDealCheck(state, manager, lead),
    costPrice: calculateCostPrice(lead),
    margin: 0, // будет рассчитано
    stage: 'negotiation',
    source: lead.type,
    status: 'active',
    stageTimer: processingTime,
    createdAt: Date.now(),
    branchId: lead.branchId
  }
  
  deal.margin = deal.check - deal.costPrice
  
  state.deals[deal.id] = deal
  
  // Обновляем статус менеджера
  manager.status = 'working'
  manager.currentTask = `deal:${deal.id}`
  
  logEvent(state, 'deal_started', `Менеджер ${manager.role} начал обработку лида`, { dealId: deal.id, leadId: lead.id })
}

// Рассчитывает время обработки лида
function calculateProcessingTime(state: GameState, manager: Manager, lead: Lead): number {
  let baseTime = GRADE_PROCESSING_TIMES[manager.grade]
  
  // Бонус от уровня менеджера
  const levelBonus = 1 - manager.level * LEVEL_PROCESSING_SPEED_BONUS
  
  // Штраф адаптации
  const adaptationPenalty = manager.adaptUntil && manager.adaptUntil > Date.now()
    ? 1 + ADAPTATION_PENALTY
    : 1
  
  // Штраф долга
  let debtPenalty = 1
  if (state.money < 0) {
    const efficiency = Math.min(DEBT_EFFICIENCY_MAX, DEBT_EFFICIENCY_BASE + state.accounting.level * DEBT_EFFICIENCY_ACCOUNTING_BONUS)
    debtPenalty = 1 / efficiency
  }
  
  // Штраф для dev-менеджеров на обычных лидах
  const rolePenalty = manager.role === 'dev' && lead.type === 'online'
    ? DEV_MANAGER_PENALTY_TIME
    : 1
  
  // Бонусы от 1С
  const oneCBonus = 1 - (state.oneCTree.totalLevel * 0.02) // 2% за уровень 1С
  
  return baseTime * levelBonus * adaptationPenalty * debtPenalty * rolePenalty * oneCBonus
}

// Рассчитывает итоговый чек сделки
function calculateDealCheck(state: GameState, manager: Manager, lead: Lead): number {
  let check = lead.potentialCheck
  
  // Бонус от уровня менеджера
  check *= 1 + manager.level * LEVEL_CHECK_BONUS
  
  // Бонус бренд-менеджеров
  for (const brandId of lead.brands) {
    const brandManager = findBrandManager(state, brandId)
    if (brandManager) {
      check *= 1 + brandManager.level * BRAND_MANAGER_CHECK_BONUS
    }
  }
  
  // Небольшой разброс
  check *= 0.95 + rng.next() * 0.1
  
  return Math.round(check)
}

// Рассчитывает себестоимость
function calculateCostPrice(lead: Lead): number {
  let totalMargin = 0
  let totalWeight = 0
  
  for (const brandId of lead.brands) {
    const weight = 1 / lead.brands.length
    const margin = BRAND_MARGINS[brandId]
    totalMargin += weight * margin
    totalWeight += weight
  }
  
  const avgMargin = totalMargin / totalWeight
  return Math.round(lead.potentialCheck * (1 - avgMargin))
}

// Находит бренд-менеджера для бренда
function findBrandManager(state: GameState, brandId: string): Manager | undefined {
  return Object.values(state.managers).find(m => 
    m.role === 'brand' && 
    m.brandId === brandId &&
    !m.fired
  )
}

// Рассчитывает конверсию сделки
export function calculateConversionChance(state: GameState, manager: Manager, lead: Lead): number {
  // Базовая конверсия по типу лида
  const baseConversion = lead.type === 'online' ? 0.4 : 0.6
  
  // Бонус грейда
  const gradeBonus = GRADE_CONVERSION_BONUS[manager.grade]
  
  // Бонус уровня менеджера
  const levelBonus = manager.level * LEVEL_CONVERSION_BONUS
  
  // Бонус CRM
  const crmBonus = state.marketing.crmLevel * 0.05
  
  // Бонус бренд-менеджеров
  let brandBonus = 0
  for (const brandId of lead.brands) {
    const brandManager = findBrandManager(state, brandId)
    if (brandManager) {
      brandBonus += brandManager.level * BRAND_MANAGER_CONVERSION_BONUS
    }
  }
  
  // Сезонный множитель
  const seasonMultiplier = state.season.seasonMultiplier
  
  // Множитель события рынка
  const marketMultiplier = state.marketEvent?.multiplier ?? 1
  
  // Штраф для dev-менеджеров
  const rolePenalty = manager.role === 'dev' && lead.type === 'online'
    ? DEV_MANAGER_PENALTY_CONVERSION
    : 1
  
  let conversion = baseConversion * (1 + gradeBonus + levelBonus + crmBonus + brandBonus) * seasonMultiplier * marketMultiplier * rolePenalty
  
  // Директор перехват
  if (isDirectorIntercepting(state)) {
    conversion *= 1 + DIRECTOR_INTERCEPT_BONUS
  }
  
  return Math.min(conversion, CONVERSION_CAP)
}

// Проверяет, может ли директор перехватить лид
export function isDirectorIntercepting(_state: GameState): boolean {
  // Упрощённая проверка - можно расширить механикой директора
  return false
}

// Завершает сделку успешно
export function completeDeal(state: GameState, dealId: string): void {
  const deal = state.deals[dealId]
  if (!deal) return
  
  deal.status = 'completed'
  deal.stage = 'completed'
  
  // Добавляем деньги
  state.money += deal.check
  
  // Создаём клиента
  const customer = {
    id: deal.customerId,
    name: `Клиент ${deal.customerId.substr(-4)}`,
    segment: (deal.source === 'wholesale' ? 'wholesale' : 'retail') as 'retail' | 'wholesale' | 'factory',
    source: 'deal',
    status: 'active' as const,
    loyalty: 50,
    avgCheck: deal.check,
    orderFrequency: 30,
    directions: {},
    lastEvents: [`Сделка #${dealId.substr(-6)} завершена`]
  }
  
  state.customers[customer.id] = customer
  
  // XP и репутация
  const manager = state.managers[deal.managerId]
  if (manager) {
    manager.xp += XP_PER_DEAL
    checkManagerLevelUp(manager)
  }
  
  state.company.reputation = Math.min(100, state.company.reputation + REPUTATION_GAIN_PER_DEAL)
  state.company.xp += deal.check / 1000 // XP от суммы сделки
  
  logEvent(state, 'deal_completed', `Сделка завершена на сумму ${deal.check}₽`, { dealId, check: deal.check })
  
  // Освобождаем менеджера
  if (manager) {
    manager.status = 'idle'
    manager.currentTask = null
  }
  
  delete state.deals[dealId]
}

// Проваливает сделку
export function failDeal(state: GameState, dealId: string, reason: string): void {
  const deal = state.deals[dealId]
  if (!deal) return
  
  deal.status = 'failed'
  deal.failReason = reason
  
  const manager = state.managers[deal.managerId]
  if (manager) {
    manager.status = 'idle'
    manager.currentTask = null
  }
  
  state.company.reputation = Math.max(0, state.company.reputation - REPUTATION_LOSS_PER_FAIL)
  
  logEvent(state, 'deal_failed', `Сделка провалена: ${reason}`, { dealId, reason })
  
  delete state.deals[dealId]
}

// Проверяет повышение уровня менеджера
function checkManagerLevelUp(manager: Manager): void {
  const xpNeeded = XP_FORMULA(manager.level)
  if (manager.xp >= xpNeeded) {
    manager.level++
    manager.xp = 0
    manager.salary = Math.round(manager.salary * 1.08) // +8% за уровень
  }
}

// Обновляет прогресс сделок
export function updateDeals(state: GameState, deltaTime: number): void {
  for (const dealId of Object.keys(state.deals)) {
    const deal = state.deals[dealId]
    if (deal.status !== 'active') continue
    
    deal.stageTimer -= deltaTime
    
    if (deal.stageTimer <= 0) {
      // Проверяем успех сделки
      const manager = state.managers[deal.managerId]
      if (manager) {
        const conversionChance = calculateConversionChance(state, manager, {
          id: deal.id,
          type: deal.source,
          clientName: '',
          brands: deal.brands,
          potentialCheck: deal.check,
          ttl: 0,
          source: 'marketing',
          status: 'waiting',
          createdAt: Date.now()
        })
        
        if (rng.chance(conversionChance)) {
          completeDeal(state, dealId)
        } else {
          failDeal(state, dealId, 'Клиент отказался')
        }
      }
    }
  }
}
