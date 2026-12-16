import { ThemeToggle } from '@/components/layout/ThemeToggle'

type TopBarProps = {
  title: string
}

export function TopBar({ title }: TopBarProps) {
  return (
    <header className="h-[65px] bg-card border-b border-border flex items-center px-6 gap-4 font-sans shrink-0">
      <h1 className="m-0 font-serif text-[22px] font-semibold tracking-[-0.02em] text-fg shrink-0">
        {title}
      </h1>

      <div className="flex-1" />

      <ThemeToggle />
    </header>
  )
}
