import axios from 'axios'

const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || 'http://localhost:4000/api',
  headers: { 'Content-Type': 'application/json' },
})

api.interceptors.response.use(
  (response) => response,
  (error) => {
    const hadSessionToken = Boolean(error.config?.headers?.Authorization)
    if (error.response?.status === 401 && hadSessionToken) {
      localStorage.removeItem('support-ticket-token')
      localStorage.removeItem('support-ticket-user')
      window.dispatchEvent(new Event('support-ticket-session-expired'))
    }
    return Promise.reject(error)
  },
)

api.interceptors.request.use((config) => {
  const token = localStorage.getItem('support-ticket-token')
  if (token) config.headers.Authorization = `Bearer ${token}`
  return config
})

export function getErrorMessage(error, fallback = 'Something went wrong. Please try again.') {
  const responseErrors = error.response?.data?.errors
  const firstValidationError = Array.isArray(responseErrors) ? responseErrors[0]?.message : null
  const responseError = error.response?.data?.error
  return error.response?.data?.message || firstValidationError || responseError?.message || (typeof responseError === 'string' ? responseError : null) || error.message || fallback
}

export function unwrapList(data, key) {
  if (Array.isArray(data)) return data
  const result = key ? data?.[key] : data
  if (Array.isArray(result)) return result
  if (Array.isArray(result?.items)) return result.items
  return []
}

export default api
