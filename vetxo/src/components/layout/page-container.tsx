import { cn } from "@/lib/utils"

interface PageContainerProps {
  children: React.ReactNode
  noPadding?: boolean
  className?: string
}

export function PageContainer({ children, noPadding = false, className }: PageContainerProps) {
  return (
    <div className={cn(!noPadding && "p-4 lg:p-6", className)}>
      {children}
    </div>
  )
}
