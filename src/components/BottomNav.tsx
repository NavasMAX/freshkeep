import {
  AlertCircle,
  Clock,
  PlusCircle,
  ShoppingBag,
  UtensilsCrossed,
} from 'lucide-react'
import type { TabId } from '../types'

interface BottomNavProps {
  activeTab: TabId
  onSelectTab: (tab: TabId) => void
  useSoonBadgeCount: number
  shortageCount: number
  shoppingCount: number
}

export function BottomNav({
  activeTab,
  onSelectTab,
  useSoonBadgeCount,
  shortageCount,
  shoppingCount,
}: BottomNavProps) {
  const navItems: Array<{
    id: TabId
    label: string
    icon: typeof Clock
    badge?: number
  }> = [
    {
      id: 'use-soon',
      label: 'Use Soon',
      icon: Clock,
      badge: useSoonBadgeCount > 0 ? useSoonBadgeCount : undefined,
    },
    {
      id: 'quick-add',
      label: 'Add',
      icon: PlusCircle,
    },
    {
      id: 'shortage',
      label: 'Shortage',
      icon: AlertCircle,
      badge: shortageCount > 0 ? shortageCount : undefined,
    },
    {
      id: 'shop-search',
      label: 'Grocery',
      icon: ShoppingBag,
      badge: shoppingCount > 0 ? shoppingCount : undefined,
    },
    {
      id: 'daily-food',
      label: 'Daily Food',
      icon: UtensilsCrossed,
    },
  ]

  return (
    <nav
      aria-label="Primary navigation"
      className="fixed bottom-0 left-0 right-0 z-30 border-t border-[#A9D5B5] bg-[#E3F4E7]/95 backdrop-blur-md pb-safe dark:border-[#27312D] dark:bg-[#171E1B]/95"
    >
      <div className="mx-auto grid max-w-md grid-cols-5 gap-0.5 px-1.5 pt-2">
        {navItems.map((item) => {
          const Icon = item.icon
          const isActive = activeTab === item.id
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => onSelectTab(item.id)}
              aria-current={isActive ? 'page' : undefined}
              className={`relative flex flex-col items-center gap-1 rounded-2xl px-1 py-1.5 transition-all ${
                isActive
                  ? 'bg-[#E5E7EB] text-[#4A7C59] shadow-[inset_0_1px_0_rgba(255,255,255,0.6)] dark:bg-[#24302A] dark:text-[#8EC89F] dark:shadow-none'
                  : 'text-[#6B7280] hover:bg-[#E8EAED]/60 hover:text-[#1F2933] dark:text-[#8F9C96] dark:hover:bg-[#1E2723] dark:hover:text-[#F1F5F3]'
              }`}
            >
              <div className="relative">
                <Icon
                  className={`h-5 w-5 transition-transform ${
                    isActive ? 'scale-105 stroke-[2.25]' : 'stroke-[1.8]'
                  }`}
                />
                {item.badge !== undefined && (
                  <span
                    className={`absolute -right-2.5 -top-2 flex h-4 min-w-[16px] items-center justify-center rounded-full px-1 text-[10px] font-bold shadow-sm ring-2 ring-[#F2F3F5] dark:ring-[#171E1B] ${
                      isActive
                        ? 'bg-[#4A7C59] text-white'
                        : 'bg-[#6B7280] text-white dark:bg-[#3A4741]'
                    }`}
                  >
                    {item.badge}
                  </span>
                )}
              </div>
              <span
                className={`max-w-full truncate text-[11px] leading-none ${
                  isActive ? 'font-semibold' : 'font-medium'
                }`}
              >
                {item.label}
              </span>
            </button>
          )
        })}
      </div>
    </nav>
  )
}
