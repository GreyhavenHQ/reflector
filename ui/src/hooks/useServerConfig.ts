import { useQuery } from '@tanstack/react-query'
import { apiClient } from '@/api/client'

/** Server-side settings the UI adapts to (`GET /v1/config`). */
export function useServerConfig() {
  return useQuery({
    queryKey: ['config'],
    queryFn: async () => {
      const { data, response } = await apiClient.GET('/v1/config')
      if (!response.ok || !data) throw new Error('Config unavailable')
      return data
    },
    staleTime: 5 * 60_000,
  })
}
