import { GameState, Manager, ManagerRole, ManagerGrade, CabinetId } from '../types'
import { 
  MANAGER_BASE_SALARIES, MANAGER_HIRE_COSTS, MANAGER_HIRE_COST_GROWTH,
  GRADE_MULTIPLIERS, MAX_MANAGERS_TOTAL, MAX_BRAND_MANAGERS,
  ADAPTATION_DURATION
} from '../balance'
import { countManagersByRole, countActiveManagers, logEvent } from '../selectors'

// Нанимает нового менеджера
export function hireManager(
  state: GameState, 
  role: ManagerRole, 
  cabinetId: CabinetId,
  brandId?: string
): { success: boolean; error?: string; managerId?: string } {
  // Проверка лимита менеджеров
  if (countActiveManagers(state) >= MAX_MANAGERS_TOTAL) {
    return { success: false, error: 'Достигнут лимит менеджеров' }
  }
  
  // Проверка лимита бренд-менеджеров
  if (role === 'brand') {
    if (countManagersByRole(state, 'brand') >= MAX_BRAND_MANAGERS) {
      return { success: false, error: 'Достигнут лимит бренд-менеджеров' }
    }
    if (!brandId) {
      return { success: false, error: 'Не указан бренд для бренд-менеджера' }
    }
    // Проверка, нет ли уже бренд-менеджера этого бренда
    const existingBrandManager = Object.values(state.managers).find(
      m => m.role === 'brand' && m.brandId === brandId && !m.fired
    )
    if (existingBrandManager) {
      return { success: false, error: 'У этого бренда уже есть менеджер' }
    }
  }
  
  // Проверка места в кабинете
  const cabinet = state.cabinets[cabinetId]
  if (!cabinet) {
    return { success: false, error: 'Кабинет не найден' }
  }
  
  const activeInCabinet = cabinet.managers.filter(id => {
    const m = state.managers[id]
    return m && !m.fired
  }).length
  
  if (activeInCabinet >= cabinet.desks) {
    return { success: false, error: 'Нет свободных мест в кабинете' }
  }
  
  // Расчёт стоимости найма
  const existingCount = countManagersByRole(state, role)
  const hireCost = Math.round(MANAGER_HIRE_COSTS[role] * Math.pow(MANAGER_HIRE_COST_GROWTH, existingCount))
  
  // Проверка денег
  if (state.money < hireCost) {
    return { success: false, error: `Недостаточно денег. Нужно ${hireCost}₽` }
  }
  
  // Создаём менеджера
  const baseSalary = MANAGER_BASE_SALARIES[role] * GRADE_MULTIPLIERS[1] // Джун
  const managerId = `mgr_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`
  
  const manager: Manager = {
    id: managerId,
    role,
    grade: 1,
    level: 1,
    xp: 0,
    salary: baseSalary,
    cabinetId,
    status: 'idle',
    currentTask: null,
    adaptUntil: null,
    brandId: brandId as any,
    fired: false
  }
  
  state.managers[managerId] = manager
  cabinet.managers.push(managerId)
  
  // Списываем деньги
  state.money -= hireCost
  
  logEvent(state, 'manager_hired', `Нанят менеджер ${getRoleName(role)}`, { managerId, role, hireCost })
  
  return { success: true, managerId }
}

// Увольняет менеджера
export function fireManager(state: GameState, managerId: string): { success: boolean; error?: string } {
  const manager = state.managers[managerId]
  if (!manager || manager.fired) {
    return { success: false, error: 'Менеджер не найден' }
  }
  
  // Расчёт пособия
  const severancePay = manager.salary * 2
  
  if (state.money < severancePay) {
    return { success: false, error: `Недостаточно денег для выплаты пособия (${severancePay}₽)` }
  }
  
  // Прерываем текущую задачу
  if (manager.currentTask) {
    handleTaskInterruption(state, manager)
  }
  
  // Удаляем из кабинета
  if (manager.cabinetId) {
    const cabinet = state.cabinets[manager.cabinetId as keyof typeof state.cabinets]
    if (cabinet) {
      cabinet.managers = cabinet.managers.filter((id: string) => id !== managerId)
    }
  }
  
  // Выплачиваем пособие и помечаем как уволенного
  state.money -= severancePay
  manager.fired = true
  manager.status = 'fired'
  
  logEvent(state, 'manager_fired', `Уволен менеджер ${getRoleName(manager.role)}`, { managerId, severancePay })
  
  return { success: true }
}

// Обрабатывает прерывание задачи
function handleTaskInterruption(state: GameState, manager: Manager): void {
  if (!manager.currentTask) return
  
  const [taskType, taskId] = manager.currentTask.split(':')
  
  if (taskType === 'deal') {
    // Возвращаем лид в очередь или отменяем сделку
    const deal = state.deals[taskId]
    if (deal) {
      delete state.deals[taskId]
      logEvent(state, 'deal_cancelled', `Сделка отменена из-за увольнения менеджера`, { dealId: taskId })
    }
  } else if (taskType === 'call') {
    // Отменяем задачу прозвона
    state.callTasks = state.callTasks.filter(t => t.id !== taskId)
  } else if (taskType === 'visit') {
    // Завершаем выезд с пониженной наградой
    const visit = state.visits.find(v => v.id === taskId)
    if (visit && visit.progress > 50) {
      visit.result = 'success'
      // Половинная награда
    } else if (visit) {
      visit.result = 'fail'
    }
  }
}

// Повышает грейд менеджера
export function promoteManager(state: GameState, managerId: string): { success: boolean; error?: string } {
  const manager = state.managers[managerId]
  if (!manager || manager.fired) {
    return { success: false, error: 'Менеджер не найден' }
  }
  
  if (manager.grade >= 4) {
    return { success: false, error: 'Максимальный грейд достигнут' }
  }
  
  // Расчёт стоимости повышения
  const baseSalary = MANAGER_BASE_SALARIES[manager.role]
  let cost: number
  
  switch (manager.grade) {
    case 1:
      cost = baseSalary * 5
      break
    case 2:
      cost = baseSalary * 25
      break
    case 3:
      cost = baseSalary * 120
      break
    default:
      return { success: false, error: 'Неизвестный грейд' }
  }
  
  if (state.money < cost) {
    return { success: false, error: `Недостаточно денег. Нужно ${cost}₽` }
  }
  
  // Повышаем грейд
  const newGrade = (manager.grade + 1) as ManagerGrade
  manager.grade = newGrade
  manager.salary = Math.round(MANAGER_BASE_SALARIES[manager.role] * GRADE_MULTIPLIERS[newGrade])
  state.money -= cost
  
  logEvent(state, 'manager_promoted', `Менеджер повышен до грейда ${manager.grade}`, { managerId, newGrade: manager.grade, cost })
  
  return { success: true }
}

// Пересаживает менеджера в другой кабинет
export function transferManager(
  state: GameState, 
  managerId: string, 
  targetCabinetId: CabinetId
): { success: boolean; error?: string } {
  const manager = state.managers[managerId]
  if (!manager || manager.fired) {
    return { success: false, error: 'Менеджер не найден' }
  }
  
  const targetCabinet = state.cabinets[targetCabinetId]
  if (!targetCabinet) {
    return { success: false, error: 'Целевой кабинет не найден' }
  }
  
  // Проверка, что кабинет открыт
  if (state.company.level < targetCabinet.unlockedAtLevel) {
    return { success: false, error: 'Кабинет ещё не открыт' }
  }
  
  // Проверка места
  const activeInTarget = targetCabinet.managers.filter(id => {
    const m = state.managers[id]
    return m && !m.fired
  }).length
  
  if (activeInTarget >= targetCabinet.desks) {
    return { success: false, error: 'Нет мест в целевом кабинете' }
  }
  
  // Удаляем из старого кабинета
  if (manager.cabinetId) {
    const oldCabinet = state.cabinets[manager.cabinetId as keyof typeof state.cabinets]
    if (oldCabinet) {
      oldCabinet.managers = oldCabinet.managers.filter((id: string) => id !== managerId)
    }
  }
  
  // Добавляем в новый кабинет
  manager.cabinetId = targetCabinetId
  targetCabinet.managers.push(managerId)
  
  // Штраф адаптации
  manager.adaptUntil = Date.now() + ADAPTATION_DURATION
  manager.status = 'adaptating'
  
  logEvent(state, 'manager_transferred', `Менеджер переведён в ${targetCabinet.name}`, { managerId, targetCabinetId })
  
  return { success: true }
}

// Обновляет статус адаптации менеджеров
export function updateAdaptation(state: GameState): void {
  const now = Date.now()
  
  for (const manager of Object.values(state.managers)) {
    if (manager.fired) continue
    
    if (manager.adaptUntil && now >= manager.adaptUntil) {
      manager.adaptUntil = null
      if (manager.status === 'adaptating') {
        manager.status = 'idle'
      }
    }
  }
}

// Получает название роли на русском
function getRoleName(role: ManagerRole): string {
  const names: Record<ManagerRole, string> = {
    ecom: 'Менеджер интернет-магазина',
    opt: 'Оптовый менеджер',
    dev: 'Менеджер по развитию',
    brand: 'Бренд-менеджер'
  }
  return names[role]
}

// Находит свободного менеджера для обработки лида
export function findBestManagerForLead(state: GameState, leadType: string): Manager | null {
  const candidates = Object.values(state.managers).filter(m => 
    !m.fired && 
    m.status === 'idle' &&
    canProcessLead(m, leadType)
  )
  
  if (candidates.length === 0) return null
  
  // Сортируем по эффективности (грейд, уровень)
  candidates.sort((a, b) => {
    const scoreA = a.grade * 10 + a.level
    const scoreB = b.grade * 10 + b.level
    return scoreB - scoreA
  })
  
  return candidates[0]
}

// Проверяет, может ли менеджер обрабатывать данный тип лида
function canProcessLead(manager: Manager, leadType: string): boolean {
  if (manager.role === 'brand') return false // Бренд-менеджеры не обрабатывают лиды
  
  if (manager.role === 'ecom' && leadType === 'wholesale') return false
  if (manager.role === 'opt' && leadType === 'online') return false
  
  // Dev-менеджеры могут обрабатывать любые лиды, но хуже
  return true
}
