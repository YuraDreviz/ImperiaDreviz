import { ReactNode } from 'react'

interface AppShellProps {
  children: ReactNode
  header?: ReactNode
  navigation?: ReactNode
}

export default function AppShell({ children, header, navigation }: AppShellProps) {
  return (
    <div className="h-screen w-full overflow-hidden bg-gradient-to-br from-slate-100 to-slate-200">
      {header && (
        <header className="fixed top-0 left-0 right-0 z-50">
          {header}
        </header>
      )}
      
      <main className={`h-full overflow-y-auto scrollbar-thin ${header ? 'pt-20' : ''} ${navigation ? 'pb-24' : ''} px-4`}>
        <div className="max-w-lg mx-auto">
          {children}
        </div>
      </main>
      
      {navigation && (
        <nav className="fixed bottom-0 left-0 right-0 z-50">
          {navigation}
        </nav>
      )}
    </div>
  )
}
