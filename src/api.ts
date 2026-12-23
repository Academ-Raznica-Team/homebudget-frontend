export class ApiError extends Error {
  readonly status: number
  readonly code: string
  constructor(status: number, message: string, code = '') {
    super(message)
    this.status = status
    this.code = code
  }
}

function csrfCookie(): string {
  const part = document.cookie.split('; ').find(item => item.startsWith('homebudget_csrf='))
  return part ? decodeURIComponent(part.slice('homebudget_csrf='.length)) : ''
}

export async function api<T>(path: string, init: RequestInit = {}): Promise<T> {
  const headers = new Headers(init.headers)
  if (init.body) headers.set('Content-Type', 'application/json')
  const method = (init.method || 'GET').toUpperCase()
  if (!['GET', 'HEAD', 'OPTIONS'].includes(method)) {
    const csrf = csrfCookie()
    if (csrf) headers.set('X-CSRF-Token', csrf)
  }
  let response: Response
  try {
    response = await fetch('/api/v1' + path, { ...init, headers, credentials: 'same-origin' })
  } catch (error) {
    if (error instanceof DOMException && error.name === 'AbortError') throw error
    throw new ApiError(0, 'Не удалось подключиться к серверу. Проверьте запуск backend.')
  }
  if (!response.ok) {
    const body = await response.json().catch(() => null)
    if (response.status === 401 && !path.startsWith('/auth/')) {
      window.dispatchEvent(new Event('homebudget:session-expired'))
    }
    const message = body?.error?.message || (response.status >= 500 ? 'Сервер временно недоступен.' : 'Запрос не выполнен.')
    throw new ApiError(response.status, message, body?.error?.code)
  }
  if (response.status === 204) return undefined as T
  return response.json() as Promise<T>
}

export function send<T>(path: string, method: 'POST' | 'PUT' | 'PATCH' | 'DELETE', body?: unknown) {
  return api<T>(path, { method, ...(body !== undefined ? { body: JSON.stringify(body) } : {}) })
}

export function errorMessage(error: unknown): string {
  return error instanceof Error ? error.message : 'Произошла неизвестная ошибка'
}

export function householdPath(id: number, route = '') { return '/households/' + id + route }
