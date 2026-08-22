"use client"

import { useState, useMemo, useCallback } from "react"

type SortDirection = "asc" | "desc"

interface SortConfig {
  key: string
  direction: SortDirection
}

export function useSortable<T>(data: T[], defaultKey?: string) {
  const [sort, setSort] = useState<SortConfig | null>(
    defaultKey ? { key: defaultKey, direction: "asc" } : null,
  )

  const toggleSort = useCallback((key: string) => {
    setSort((prev) => {
      if (prev?.key === key) {
        return { key, direction: prev.direction === "asc" ? "desc" : "asc" }
      }
      return { key, direction: "asc" }
    })
  }, [])

  const sortedData = useMemo(() => {
    if (!sort) return data
    return [...data].sort((a, b) => {
      const aVal = (a as Record<string, unknown>)[sort.key]
      const bVal = (b as Record<string, unknown>)[sort.key]

      if (aVal == null) return 1
      if (bVal == null) return -1

      let cmp = 0
      if (typeof aVal === "string" && typeof bVal === "string") {
        cmp = aVal.localeCompare(bVal, "es")
      } else if (typeof aVal === "number" && typeof bVal === "number") {
        cmp = aVal - bVal
      } else if (aVal instanceof Date && bVal instanceof Date) {
        cmp = aVal.getTime() - bVal.getTime()
      } else {
        cmp = String(aVal).localeCompare(String(bVal), "es")
      }

      return sort.direction === "asc" ? cmp : -cmp
    })
  }, [data, sort])

  return {
    sortedData,
    sort,
    toggleSort,
  }
}
