import { useEffect, useState } from 'react'
import { api, errorMessage } from './api'

type Result<T> = { key: string; path?: string; data?: T; error?: string }

export function useQuery<T>(path: string | null, revision = 0) {
  const key = path === null ? '' : path + '|' + revision
  const [result, setResult] = useState<Result<T>>({ key: '' })
  useEffect(() => {
    if (path === null) return
    const controller = new AbortController()
    api<T>(path, { signal: controller.signal }).then(data => {
      if (!controller.signal.aborted) setResult({ key, path, data })
    }).catch(error => {
      if (!controller.signal.aborted) setResult({ key, path, error: errorMessage(error) })
    })
    return () => controller.abort()
  }, [path, key])
  const current = result.key === key || (path !== null && result.path === path && result.data !== undefined) ? result : undefined
  return { data: current?.data, error: current?.error, loading: path !== null && !current }
}
