"use client"

import { ErrorBoundaryFallback } from "@/components/ui/error-boundary-fallback"

export default function MedicamentosError(props: { error: Error & { digest?: string }; reset: () => void }) {
  return <ErrorBoundaryFallback {...props} />
}
