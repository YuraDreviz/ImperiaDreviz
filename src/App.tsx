import { useGame } from './hooks/useGame'

function App() {
  const { state, loading } = useGame()

  if (loading) {
    return (
      <div className="flex items-center justify-center h-screen bg-gradient-to-br from-slate-100 to-slate-200">
        <div className="text-center">
          <h1 className="text-3xl font-bold text-slate-800 mb-4">Древиз</h1>
          <p className="text-slate-600">Загрузка...</p>
        </div>
      </div>
    )
  }

  if (!state) {
    return (
      <div className="flex items-center justify-center h-screen bg-gradient-to-br from-slate-100 to-slate-200">
        <div className="text-center">
          <h1 className="text-3xl font-bold text-red-600 mb-4">Ошибка</h1>
          <p className="text-slate-600">Не удалось загрузить игру</p>
        </div>
      </div>
    )
  }

  return (
    <div className="h-screen w-full overflow-hidden bg-gradient-to-br from-slate-100 to-slate-200">
      {/* Header */}
      <header className="glass fixed top-0 left-0 right-0 z-50 px-4 py-3">
        <div className="flex items-center justify-between max-w-lg mx-auto">
          <div>
            <h1 className="text-xl font-bold text-slate-800">Древиз</h1>
            <p className="text-xs text-slate-600">Торговая империя</p>
          </div>
          <div className="text-right">
            <div className="text-lg font-bold text-emerald-600">
              {state.money.toLocaleString('ru-RU')} ₽
            </div>
            <div className="text-xs text-slate-600">
              День {state.day}
            </div>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="pt-20 pb-24 px-4 h-full overflow-y-auto scrollbar-thin">
        <div className="max-w-lg mx-auto space-y-4">
          {/* Quick Stats */}
          <div className="grid grid-cols-2 gap-3">
            <div className="glass rounded-xl p-4">
              <div className="text-xs text-slate-600 mb-1">Репутация</div>
              <div className="text-2xl font-bold text-slate-800">{state.company.reputation}</div>
            </div>
            <div className="glass rounded-xl p-4">
              <div className="text-xs text-slate-600 mb-1">Уровень</div>
              <div className="text-2xl font-bold text-slate-800">{state.company.level}</div>
            </div>
          </div>

          {/* Managers Count */}
          <div className="glass rounded-xl p-4">
            <h2 className="text-lg font-semibold text-slate-800 mb-3">Офис</h2>
            <div className="space-y-2">
              <div className="flex justify-between items-center">
                <span className="text-slate-600">Менеджеры</span>
                <span className="font-medium text-slate-800">
                  {Object.values(state.managers).filter((m: any) => !m.fired).length} / 24
                </span>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-slate-600">Лиды в очереди</span>
                <span className="font-medium text-slate-800">{state.leadQueue.length}</span>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-slate-600">Активные сделки</span>
                <span className="font-medium text-slate-800">
                  {Object.values(state.deals).filter((d: any) => d.status === 'active').length}
                </span>
              </div>
            </div>
          </div>

          {/* Cabinets Status */}
          <div className="glass rounded-xl p-4">
            <h2 className="text-lg font-semibold text-slate-800 mb-3">Кабинеты</h2>
            <div className="space-y-3">
              {Object.values(state.cabinets).map((cabinet: any) => (
                <div key={cabinet.id} className="border border-slate-200 rounded-lg p-3">
                  <div className="flex justify-between items-center mb-2">
                    <span className="font-medium text-slate-700">{cabinet.name}</span>
                    <span className={`text-xs px-2 py-1 rounded ${
                      state.company.level >= cabinet.unlockedAtLevel 
                        ? 'bg-emerald-100 text-emerald-700' 
                        : 'bg-slate-200 text-slate-500'
                    }`}>
                      {state.company.level >= cabinet.unlockedAtLevel ? 'Открыт' : `Ур. ${cabinet.unlockedAtLevel}`}
                    </span>
                  </div>
                  <div className="text-sm text-slate-600">
                    Столов: {cabinet.managers.filter((id: string) => !state.managers[id]?.fired).length} / {cabinet.desks}
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Season Info */}
          <div className="glass rounded-xl p-4">
            <h2 className="text-lg font-semibold text-slate-800 mb-2">Сезон</h2>
            <div className="flex items-center justify-between">
              <span className="text-slate-600 capitalize">
                {state.season.currentSeason === 'winter' && 'Зима'}
                {state.season.currentSeason === 'spring' && 'Весна'}
                {state.season.currentSeason === 'summer' && 'Лето'}
                {state.season.currentSeason === 'autumn' && 'Осень'}
              </span>
              <span className={`text-sm font-medium px-3 py-1 rounded ${
                state.season.seasonMultiplier > 1 
                  ? 'bg-emerald-100 text-emerald-700' 
                  : 'bg-amber-100 text-amber-700'
              }`}>
                {state.season.seasonMultiplier > 1 ? '+' : ''}{Math.round((state.season.seasonMultiplier - 1) * 100)}%
              </span>
            </div>
          </div>
        </div>
      </main>

      {/* Bottom Navigation */}
      <nav className="glass fixed bottom-0 left-0 right-0 z-50 px-4 py-2">
        <div className="flex justify-around max-w-lg mx-auto">
          <NavButton icon="🏢" label="Офис" active />
          <NavButton icon="👥" label="Клиенты" />
          <NavButton icon="🗺️" label="Карта" />
          <NavButton icon="💰" label="Финансы" />
          <NavButton icon="⚙️" label="Компания" />
        </div>
      </nav>
    </div>
  )
}

interface NavButtonProps {
  icon: string
  label: string
  active?: boolean
}

function NavButton({ icon, label, active }: NavButtonProps) {
  return (
    <button
      className={`flex flex-col items-center p-2 rounded-lg transition-colors ${
        active ? 'text-emerald-600' : 'text-slate-500 hover:text-slate-700'
      }`}
    >
      <span className="text-xl mb-1">{icon}</span>
      <span className="text-xs font-medium">{label}</span>
    </button>
  )
}

export default App
