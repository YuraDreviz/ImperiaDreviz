import { GameState } from '../types'

const SAVE_KEY = 'dreviz_save_v1'
const SAVE_VERSION = 1

// Сохраняет игру в localStorage
export function saveGame(state: GameState): void {
  try {
    const saveData = {
      version: SAVE_VERSION,
      savedAt: Date.now(),
      state: JSON.parse(JSON.stringify(state)) // Глубокая копия
    }
    
    localStorage.setItem(SAVE_KEY, JSON.stringify(saveData))
  } catch (error) {
    console.error('Failed to save game:', error)
  }
}

// Загружает игру из localStorage
export function loadGame(): GameState | null {
  try {
    const saved = localStorage.getItem(SAVE_KEY)
    if (!saved) return null
    
    const saveData = JSON.parse(saved)
    
    // Проверка версии и миграция
    if (saveData.version !== SAVE_VERSION) {
      migrateSave(saveData)
    }
    
    // Валидация
    if (!validateSave(saveData)) {
      return null
    }
    
    return saveData.state as GameState
  } catch (error) {
    console.error('Failed to load game:', error)
    return null
  }
}

// Миграция сохранений между версиями
function migrateSave(saveData: any): void {
  // Здесь будет логика миграции при изменении версии
  // Пока просто обновляем версию
  saveData.version = SAVE_VERSION
}

// Валидация сохранения
function validateSave(saveData: any): boolean {
  if (!saveData.state) return false
  
  const state = saveData.state
  
  // Обязательные поля
  if (typeof state.money !== 'number') return false
  if (typeof state.day !== 'number') return false
  if (!state.company) return false
  if (!state.cabinets) return false
  if (!state.managers) return false
  
  return true
}

// Очищает сохранение
export function clearSave(): void {
  localStorage.removeItem(SAVE_KEY)
}

// Экспорт сохранения в строку
export function exportSave(): string | null {
  const state = loadGame()
  if (!state) return null
  
  return btoa(JSON.stringify({
    version: SAVE_VERSION,
    savedAt: Date.now(),
    state
  }))
}

// Импорт сохранения из строки
export function importSave(encoded: string): boolean {
  try {
    const decoded = atob(encoded)
    const saveData = JSON.parse(decoded)
    
    if (!validateSave(saveData)) {
      return false
    }
    
    localStorage.setItem(SAVE_KEY, JSON.stringify(saveData))
    return true
  } catch (error) {
    console.error('Failed to import save:', error)
    return false
  }
}
