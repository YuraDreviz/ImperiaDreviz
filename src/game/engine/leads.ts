import { GameState, BrandId, Lead, LostCustomer } from '../types'
import { rng, generateClientName } from '../rng'
import { 
  BRAND_WEIGHTS, ONLINE_LEAD_BASE_CHECK, WHOLESALE_LEAD_BASE_CHECK, 
  LEAD_CHECK_VARIATION, ONLINE_LEAD_TTL, WHOLESALE_LEAD_TTL, QUEUE_ABSOLUTE_MAX,
  LOST_CUSTOMER_POTENTIAL_MULTIPLIER, BASE_LEAD_RATE_PER_MINUTE, MARKETING_EFFECTIVENESS,
  B2B_EFFECTIVENESS
} from '../balance'

// Генерирует случайные бренды для лида (1-3 бренда)
function generateBrands(): BrandId[] {
  const brandIds = Object.keys(BRAND_WEIGHTS) as BrandId[]
  const count = rng.int(1, 3)
  const selected: BrandId[] = []
  
  // Взвешенный выбор брендов
  const available = [...brandIds]
  for (let i = 0; i < count && available.length > 0; i++) {
    const totalWeight = available.reduce((sum, id) => sum + BRAND_WEIGHTS[id], 0)
    let random = rng.next() * totalWeight
    
    for (let j = 0; j < available.length; j++) {
      random -= BRAND_WEIGHTS[available[j]]
      if (random <= 0) {
        selected.push(available[j])
        available.splice(j, 1)
        break
      }
    }
  }
  
  return selected
}

// Генерирует новый лид
export function generateLead(state: GameState): Lead | null {
  // Проверка переполнения очереди
  if (state.leadQueue.length >= QUEUE_ABSOLUTE_MAX) {
    return null
  }
  
  const isWholesale = rng.chance(getWholesaleRatio(state))
  const brands = generateBrands()
  
  const baseCheck = isWholesale ? WHOLESALE_LEAD_BASE_CHECK : ONLINE_LEAD_BASE_CHECK
  const variation = 1 + rng.range(-LEAD_CHECK_VARIATION, LEAD_CHECK_VARIATION)
  const potentialCheck = Math.round(baseCheck * variation)
  
  const lead: Lead = {
    id: `lead_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
    type: isWholesale ? 'wholesale' : 'online',
    clientName: generateClientName(),
    brands,
    potentialCheck,
    ttl: isWholesale ? WHOLESALE_LEAD_TTL : ONLINE_LEAD_TTL,
    source: 'marketing',
    status: 'waiting',
    createdAt: Date.now(),
    branchId: 'main'
  }
  
  return lead
}

// Получает долю оптовых лидов
function getWholesaleRatio(state: GameState): number {
  const b2bLevel = state.marketing.b2bLevel
  const ratio = Math.min(0.7, 0.3 + b2bLevel * B2B_EFFECTIVENESS)
  return ratio
}

// Расчитывает скорость генерации лидов в минуту
export function calculateLeadRatePerMinute(state: GameState): number {
  const base = BASE_LEAD_RATE_PER_MINUTE
  
  const marketingBonus = 1 + (state.marketing.level - 1) * MARKETING_EFFECTIVENESS
  const companyLevelBonus = 1 + (state.company.level - 1) * 0.08
  const reputationBonus = 1 + (state.company.reputation / 100) * 0.1
  const branchBonus = 1 + (state.company.branches.length - 1) * 0.2
  const seasonMultiplier = state.season.seasonMultiplier
  
  const exhibitionBonus = state.exhibitions.active && state.exhibitions.currentExhibition 
    ? 1 + state.exhibitions.currentExhibition.bonusLeadRate 
    : 1
  
  const marketEventMultiplier = state.marketEvent?.multiplier ?? 1
  
  return base * marketingBonus * companyLevelBonus * reputationBonus * branchBonus * seasonMultiplier * exhibitionBonus * marketEventMultiplier
}

// Добавляет лид в очередь или отправляет в потерянные при переполнении
export function addLeadToQueue(state: GameState, lead: Lead): void {
  const queueCapacity = getQueueCapacity(state)
  
  if (state.leadQueue.length >= queueCapacity && state.leadQueue.length < QUEUE_ABSOLUTE_MAX) {
    // Переполнение обычной ёмкости, но есть место в абсолютном максимуме
    lead.source = 'overflow'
    lead.potentialCheck = Math.round(lead.potentialCheck * LOST_CUSTOMER_POTENTIAL_MULTIPLIER.overflow)
    state.leadQueue.push(lead)
  } else if (state.leadQueue.length >= QUEUE_ABSOLUTE_MAX) {
    // Абсолютное переполнение - сразу в потерянные
    convertLeadToLostCustomer(state, lead, 'Переполнение очереди')
  } else {
    state.leadQueue.push(lead)
  }
}

// Получает ёмкость очереди лидов
function getQueueCapacity(state: GameState): number {
  let capacity = 40 // базовая
  
  capacity += state.marketing.level * 5
  capacity += state.marketing.crmLevel * 10
  capacity += state.company.branches.length * 10
  
  return Math.min(capacity, QUEUE_ABSOLUTE_MAX)
}

// Конвертирует лид в потерянного клиента
export function convertLeadToLostCustomer(state: GameState, lead: Lead, reason: string): void {
  const customer: LostCustomer = {
    id: `customer_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
    name: lead.clientName,
    segment: lead.type === 'wholesale' ? 'wholesale' : 'retail',
    source: lead.source,
    status: 'lost',
    loyalty: 20,
    avgCheck: lead.potentialCheck,
    orderFrequency: 30,
    directions: {},
    lostReason: reason,
    lostAt: Date.now(),
    lastEvents: [`Потерян: ${reason}`]
  }
  
  state.lostCustomers[customer.id] = customer
}

// Обновляет TTL лидов и удаляет истёкшие
export function updateLeadTTL(state: GameState, deltaTime: number): void {
  const expiredLeads: Lead[] = []
  
  state.leadQueue = state.leadQueue.filter(lead => {
    lead.ttl -= deltaTime
    
    if (lead.ttl <= 0) {
      expiredLeads.push(lead)
      return false
    }
    
    return true
  })
  
  // Истёкшие лиды идут в потерянные
  for (const lead of expiredLeads) {
    convertLeadToLostCustomer(state, lead, 'Сгорел по времени')
  }
}

// Удаляет лид из очереди
export function removeLeadFromQueue(state: GameState, leadId: string): void {
  state.leadQueue = state.leadQueue.filter(l => l.id !== leadId)
}

// Находит лиды с конкретным брендом
export function findLeadsWithBrand(state: GameState, brandId: BrandId): Lead[] {
  return state.leadQueue.filter(lead => lead.brands.includes(brandId))
}
