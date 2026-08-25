import { useState, useEffect, useCallback } from 'react'
import { GameState } from '../game/types'
import { createInitialState } from '../game/selectors'
import { gameTick } from '../game/engine/tick'
import { saveGame, loadGame } from '../game/save/save'

// Хук для управления игровым состоянием
export function useGame() {
  const [state, setState] = useState<GameState | null>(null)
  const [loading, setLoading] = useState(true)

  // Инициализация игры
  useEffect(() => {
    const saved = loadGame()
    if (saved) {
      setState(saved)
    } else {
      setState(createInitialState())
    }
    setLoading(false)
  }, [])

  // Игровой цикл
  useEffect(() => {
    if (!state) return

    const intervalId = setInterval(() => {
      setState(prevState => {
        if (!prevState) return prevState
        
        const newState = { ...prevState }
        gameTick(newState)
        
        // Автосохранение каждые 5 секунд
        if (Math.floor(Date.now() / 1000) % 5 === 0) {
          saveGame(newState)
        }
        
        return newState
      })
    }, 100) // 10 тиков в секунду

    return () => clearInterval(intervalId)
  }, [state])

  // Сохранение при закрытии
  useEffect(() => {
    const handleBeforeUnload = () => {
      if (state) {
        state.lastOfflineTime = Date.now()
        saveGame(state)
      }
    }

    window.addEventListener('beforeunload', handleBeforeUnload)
    return () => window.removeEventListener('beforeunload', handleBeforeUnload)
  }, [state])

  // Действия игрока
  const hireManager = useCallback(() => {
    setState(prev => {
      if (!prev) return prev
      // Логика найма будет в actions
      return prev
    })
  }, [])

  const fireManager = useCallback(() => {
    setState(prev => {
      if (!prev) return prev
      // Логика увольнения
      return prev
    })
  }, [])

  const pauseGame = useCallback(() => {
    setState(prev => prev ? { ...prev, paused: true } : prev)
  }, [])

  const resumeGame = useCallback(() => {
    setState(prev => prev ? { ...prev, paused: false } : prev)
  }, [])

  return {
    state,
    loading,
    hireManager,
    fireManager,
    pauseGame,
    resumeGame
  }
}
