import { ManagerRole, CabinetId } from '../../game/types'

interface HirePanelProps {
  gameState: any
  onHire: (role: ManagerRole, cabinetId: CabinetId) => void
}

export default function HirePanel({ gameState, onHire }: HirePanelProps) {
  const roles: Array<{ role: ManagerRole; name: string; cost: number; cabinet: CabinetId }> = [
    { role: 'ecom', name: 'Менеджер интернет-магазина', cost: 10000, cabinet: 'internet' },
    { role: 'opt', name: 'Оптовый менеджер', cost: 40000, cabinet: 'wholesale' },
    { role: 'dev', name: 'Менеджер по развитию', cost: 30000, cabinet: 'development' },
    { role: 'brand', name: 'Бренд-менеджер', cost: 80000, cabinet: 'wholesale' }
  ]

  return (
    <div className="space-y-3">
      <h3 className="text-lg font-semibold text-slate-800">Найм сотрудников</h3>
      <div className="grid gap-3">
        {roles.map(({ role, name, cost, cabinet }) => (
          <button
            key={role}
            onClick={() => onHire(role, cabinet)}
            disabled={gameState.money < cost}
            className="glass rounded-xl p-4 text-left transition-all active:scale-95 disabled:opacity-50 disabled:active:scale-100"
          >
            <div className="flex justify-between items-center">
              <div>
                <div className="font-medium text-slate-800">{name}</div>
                <div className="text-sm text-slate-600">
                  Кабинет: {cabinet === 'internet' ? 'Интернет-магазин' : cabinet === 'wholesale' ? 'Оптовые продажи' : 'Отдел развития'}
                </div>
              </div>
              <div className={`text-lg font-bold ${gameState.money >= cost ? 'text-emerald-600' : 'text-red-500'}`}>
                {cost.toLocaleString('ru-RU')} ₽
              </div>
            </div>
          </button>
        ))}
      </div>
    </div>
  )
}
