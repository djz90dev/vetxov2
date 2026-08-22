import { useQuery } from "@tanstack/react-query"
import { searchService } from "@/services/search.service"

const QUERY_KEY = "search"

export function useSearch(q: string) {
  return useQuery({
    queryKey: [QUERY_KEY, q],
    queryFn: () => searchService.search(q),
    enabled: q.length >= 2,
    staleTime: 30_000,
  })
}
