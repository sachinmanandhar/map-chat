import axios, { type AxiosRequestConfig, type AxiosError } from 'axios'
import type { Router } from 'vue-router'
import { Action } from './actions'
import { useNotification } from '@/composables/useNotification'

// Create axios instance
const api = axios.create({
  // Prevent double slashes
  baseURL: import.meta.env.VITE_API === '/' ? '' : import.meta.env.VITE_API,
  // Send cookies with all requests for session-based auth
  withCredentials: true,
})

// ============================================================================
// Token Refresh Mutex & Queue System
// Prevents multiple concurrent refresh calls and handles queued requests
// ============================================================================

interface QueuedRequest {
  resolve: (token: string) => void
  reject: (error: Error) => void
}

let isRefreshing = false
let failedQueue: QueuedRequest[] = []

// Store interceptor IDs to allow ejection on re-setup (HMR support)
let requestInterceptorId: number | null = null
let responseInterceptorId: number | null = null

/**
 * Process all queued requests after token refresh completes
 * @param error - Error if refresh failed, null on success
 * @param token - New access token if refresh succeeded
 */
const processQueue = (error: Error | null, token: string | null = null): void => {
  failedQueue.forEach((prom) => {
    if (error) {
      prom.reject(error)
    } else if (token) {
      prom.resolve(token)
    }
  })
  failedQueue = []
}

/**
 * Setup Axios interceptors with Router instance for redirects
 * @param router - Vue Router instance
 * @param onTokenRefreshed - Callback to update store when token is silently refreshed
 * @param onLogout - Callback to clear store when session expires
 */
export const setupInterceptors = (
  router: Router,
  onTokenRefreshed?: (token: string) => void,
  onLogout?: () => void,
) => {
  // Eject existing interceptors if any (prevents duplication on HMR)
  if (requestInterceptorId !== null) api.interceptors.request.eject(requestInterceptorId)
  if (responseInterceptorId !== null) api.interceptors.response.eject(responseInterceptorId)

  // Request interceptor to add Authorization header
  requestInterceptorId = api.interceptors.request.use(
    (config) => {
      // Get token from localStorage
      const token = localStorage.getItem('accessToken')
      if (token) {
        config.headers.Authorization = `Bearer ${token}`
      }
      return config
    },
    (error) => {
      return Promise.reject(error)
    },
  )

  // Response interceptor for error handling and token refresh
  responseInterceptorId = api.interceptors.response.use(
    (response) => {
      return response
    },
    async (error: AxiosError) => {
      const originalRequest = error.config as AxiosRequestConfig & { _retry?: boolean }

      // Guard: Ensure config exists
      if (!originalRequest) {
        return Promise.reject(error)
      }

      // CRITICAL: Prevent infinite loop - If error is from RefreshToken endpoint, reject immediately
      // This stops the recursive refresh cycle when refresh token itself is expired
      if (originalRequest.url?.includes(Action.RefreshToken)) {
        // Refresh token request failed - clear auth and redirect
        localStorage.removeItem('accessToken')
        localStorage.removeItem('isLoggedIn')
        onLogout?.()
        return Promise.reject(error)
      }

      // IMPORTANT: Skip token refresh for login requests
      // A 401 on login means invalid credentials, not an expired token
      if (originalRequest.url?.includes(Action.Token)) {
        return Promise.reject(error)
      }

      // Handle 401 Unauthorized - token might be expired
      if (error.response?.status === 401 && !originalRequest._retry) {
        // If already refreshing, queue this request
        if (isRefreshing) {
          return new Promise<string>((resolve, reject) => {
            failedQueue.push({ resolve, reject })
          })
            .then((token) => {
              if (originalRequest.headers) {
                originalRequest.headers.Authorization = `Bearer ${token}`
              }
              return api(originalRequest)
            })
            .catch((err) => {
              return Promise.reject(err)
            })
        }

        // Mark as retrying and set refreshing flag
        originalRequest._retry = true
        isRefreshing = true

        return new Promise((resolve, reject) => {
          api
            .post(
              `/${Action.RefreshToken}/`,
              {},
              {
                withCredentials: true,
              },
            )
            .then((refreshResponse) => {
              if (refreshResponse.data?.access) {
                const newToken = refreshResponse.data.access
                localStorage.setItem('accessToken', newToken)
                api.defaults.headers.common['Authorization'] = `Bearer ${newToken}`

                // Notify store of refreshed token
                onTokenRefreshed?.(newToken)

                // Process all queued requests with new token
                processQueue(null, newToken)

                // Retry the original request
                if (originalRequest.headers) {
                  originalRequest.headers.Authorization = `Bearer ${newToken}`
                }
                resolve(api(originalRequest))
              } else {
                const noTokenError = new Error('No access token in refresh response')
                processQueue(noTokenError, null)
                reject(noTokenError)
              }
            })
            .catch((refreshError) => {
              // Refresh failed - clear auth and process queue with error
              processQueue(refreshError, null)
              localStorage.removeItem('accessToken')
              localStorage.removeItem('isLoggedIn')

              // Notify store of logout
              onLogout?.()

              // Redirect to login using Router
              router.push({ name: 'login' })

              reject(refreshError)
            })
            .finally(() => {
              isRefreshing = false
            })
        })
      }

      return Promise.reject(error)
    },
  )
}

// ============================================================================
// Error Message Extraction
// ============================================================================

/**
 * Recursively extract error messages from nested error structures
 * Handles formats like:
 * - { field: ["error1", "error2"] }
 * - { nested: { field: ["error"] } }
 * - { answers: { field_name: ["error"] } }
 * @param errors - Error object (can be nested)
 * @param prefix - Prefix for nested field paths (e.g., "answers" -> "answers__field")
 * @returns Array of formatted error messages
 */
function extractNestedErrors(errors: any, prefix = ''): string[] {
  const errorMessages: string[] = []

  if (!errors || typeof errors !== 'object') {
    return errorMessages
  }

  // If it's an array, treat as error messages
  if (Array.isArray(errors)) {
    const validMessages = errors
      .filter((msg: any) => msg && String(msg).trim())
      .map((msg: any) => String(msg).trim())
    return validMessages
  }

  // Iterate through object entries
  for (const [key, value] of Object.entries(errors)) {
    const fieldPath = prefix ? `${prefix}__${key}` : key

    if (Array.isArray(value)) {
      // Direct array of error messages
      const validMessages = value
        .filter((msg: any) => msg && String(msg).trim())
        .map((msg: any) => String(msg).trim())
      if (validMessages.length > 0) {
        const errorText = validMessages.join(', ')
        errorMessages.push(`${fieldPath}: ${errorText}`)
      }
    } else if (typeof value === 'string' && value.trim()) {
      // Direct string error message
      errorMessages.push(`${fieldPath}: ${value.trim()}`)
    } else if (value && typeof value === 'object') {
      // Nested error object - recurse
      const nestedErrors = extractNestedErrors(value, fieldPath)
      errorMessages.push(...nestedErrors)
    }
  }

  return errorMessages
}

/**
 * Extract error message from API error response
 * Handles formats like:
 * - { errors: { non_field_errors: ["message"] }, message: "..." }
 * - { errors: { field_name: ["error1", "error2"] } }
 * - { errors: { answers: { field_name: ["error"] } }, message: "..." }
 * - { detail: "..." }
 * - { message: "..." }
 */
function extractErrorMessage(error: AxiosError): string {
  // Handle 500 Internal Server Error - show as Network Error as requested
  if (error.response?.status === 500) {
    return 'Network Error'
  }

  // If response data exists, try to extract meaningful error message
  const responseData = error.response?.data as any

  // Debug: Log the error structure to help diagnose issues
  if (import.meta.env.DEV) {
    console.log('API Error:', {
      status: error.response?.status,
      statusText: error.response?.statusText,
      data: responseData,
      message: error.message,
    })
  }

  // Handle case where responseData is a string
  if (typeof responseData === 'string') {
    return responseData
  }

  // Handle case where responseData is an object
  if (responseData && typeof responseData === 'object' && !Array.isArray(responseData)) {
    // Check for message field first (most common and usually contains formatted message)
    // Examples: "answers__what_best_describes_your_background_ - This field may not be null."
    //           "non_field_errors - The fields name, version must make a unique set."
    if (
      responseData.message &&
      typeof responseData.message === 'string' &&
      responseData.message.trim()
    ) {
      return responseData.message
    }

    // Check for detail field
    if (
      responseData.detail &&
      typeof responseData.detail === 'string' &&
      responseData.detail.trim()
    ) {
      return responseData.detail
    }

    // Check for errors object
    if (
      responseData.errors &&
      typeof responseData.errors === 'object' &&
      !Array.isArray(responseData.errors)
    ) {
      const errors = responseData.errors as Record<string, any>

      // Handle non_field_errors (usually the most important)
      if (
        errors.non_field_errors &&
        Array.isArray(errors.non_field_errors) &&
        errors.non_field_errors.length > 0
      ) {
        const nonFieldMessages = errors.non_field_errors.filter(
          (msg: any) => msg && String(msg).trim(),
        )
        if (nonFieldMessages.length > 0) {
          return nonFieldMessages.join(', ')
        }
      }

      // Handle all other errors (including nested structures)
      const fieldErrors: string[] = []
      for (const [field, value] of Object.entries(errors)) {
        if (field === 'non_field_errors') continue // Already handled above

        // Use recursive extraction for nested structures
        const extracted = extractNestedErrors(value, field)
        fieldErrors.push(...extracted)
      }

      if (fieldErrors.length > 0) {
        return fieldErrors.join('; ')
      }
    }
  }

  // Fallback: Don't show axios's generic error message, show status text or generic message
  if (error.response?.statusText) {
    return error.response.statusText
  }

  // Last resort: return a generic message instead of axios's "Request failed with status code X"
  return 'An unexpected error occurred. Please try again.'
}

// ============================================================================
// API Request Functions
// ============================================================================

// GET Request function
export function getAPI<T = unknown>(url: string, query = ''): Promise<T> {
  return new Promise((resolve, reject) => {
    // Check if URL already contains query string
    let baseUrl = url
    let queryParams: Record<string, string> | undefined = undefined

    if (url.includes('?')) {
      const [urlPart, queryPart] = url.split('?')
      baseUrl = urlPart
      const params = new URLSearchParams(queryPart)
      queryParams = Object.fromEntries(params) as Record<string, string>
    }

    // Remove trailing slash from baseUrl if present
    const cleanUrl = baseUrl.endsWith('/') ? baseUrl.slice(0, -1) : baseUrl
    const finalUrl = `/${cleanUrl}/`

    // Handle query parameter if provided separately
    if (query) {
      // If query starts with ?, remove it
      const queryString = query.startsWith('?') ? query.slice(1) : query
      const params = new URLSearchParams(queryString)
      const additionalParams = Object.fromEntries(params) as Record<string, string>
      // Merge with existing params if any
      queryParams = { ...queryParams, ...additionalParams }
    }

    const apiResponse = queryParams ? api.get(finalUrl, { params: queryParams }) : api.get(finalUrl)

    apiResponse.then(
      (result) => {
        resolve(result.data)
      },
      (error: AxiosError) => {
        const errorMessage = extractErrorMessage(error)
        const { showNotification } = useNotification()
        showNotification(errorMessage, 'error')
        reject(error)
      },
    )
  })
}

// Extend AxiosRequestConfig to support custom options
interface CustomAxiosRequestConfig extends AxiosRequestConfig {
  skipErrorNotification?: boolean
}

// POST Request function
export async function postAPI<T = unknown>(
  url: string,
  data: unknown,
  config?: CustomAxiosRequestConfig,
): Promise<T> {
  return new Promise((resolve, reject) => {
    // Remove trailing slash from url if present, then add it back properly
    const cleanUrl = url.endsWith('/') ? url.slice(0, -1) : url
    const apiResponse = api.post(`/${cleanUrl}/`, data, config)
    apiResponse.then(
      (result) => {
        resolve(result.data)
      },
      (error: AxiosError) => {
        // Skip automatic error notification if requested
        if (!config?.skipErrorNotification) {
          const errorMessage = extractErrorMessage(error)
          const { showNotification } = useNotification()
          showNotification(errorMessage, 'error')
        }
        reject(error)
      },
    )
  })
}

// PATCH Request function
export async function patchAPI<T = unknown>(
  url: string,
  data: unknown,
  config?: AxiosRequestConfig,
): Promise<T> {
  return new Promise((resolve, reject) => {
    // Remove trailing slash from url if present, then add it back properly
    const cleanUrl = url.endsWith('/') ? url.slice(0, -1) : url
    const apiResponse = api.patch(`/${cleanUrl}/`, data, config)
    apiResponse.then(
      (result) => {
        resolve(result.data)
      },
      (error: AxiosError) => {
        const errorMessage = extractErrorMessage(error)
        const { showNotification } = useNotification()
        showNotification(errorMessage, 'error')
        reject(error)
      },
    )
  })
}

// DELETE Request function
export async function deleteAPI<T = unknown>(url: string, config?: AxiosRequestConfig): Promise<T> {
  return new Promise((resolve, reject) => {
    // Remove trailing slash from url if present, then add it back properly
    const cleanUrl = url.endsWith('/') ? url.slice(0, -1) : url
    const apiResponse = api.delete(`/${cleanUrl}/`, config)
    apiResponse.then(
      (result) => {
        resolve(result.data)
      },
      (error: AxiosError) => {
        const errorMessage = extractErrorMessage(error)
        const { showNotification } = useNotification()
        showNotification(errorMessage, 'error')
        reject(error)
      },
    )
  })
}

// GET Blob Request function (for file downloads)
export function getBlobAPI(url: string, query = ''): Promise<Blob> {
  return new Promise((resolve, reject) => {
    // Check if URL already contains query string
    let baseUrl = url
    let queryParams: Record<string, string> | undefined = undefined

    if (url.includes('?')) {
      const [urlPart, queryPart] = url.split('?')
      baseUrl = urlPart
      const params = new URLSearchParams(queryPart)
      queryParams = Object.fromEntries(params) as Record<string, string>
    }

    // Remove trailing slash from baseUrl if present
    const cleanUrl = baseUrl.endsWith('/') ? baseUrl.slice(0, -1) : baseUrl
    const finalUrl = `/${cleanUrl}/`

    // Handle query parameter if provided separately
    if (query) {
      // If query starts with ?, remove it
      const queryString = query.startsWith('?') ? query.slice(1) : query
      const params = new URLSearchParams(queryString)
      const additionalParams = Object.fromEntries(params) as Record<string, string>
      // Merge with existing params if any
      queryParams = { ...queryParams, ...additionalParams }
    }

    const apiResponse = queryParams
      ? api.get(finalUrl, { params: queryParams, responseType: 'blob' })
      : api.get(finalUrl, { responseType: 'blob' })

    apiResponse.then(
      (result) => {
        resolve(result.data as Blob)
      },
      (error: AxiosError) => {
        const errorMessage = extractErrorMessage(error)
        const { showNotification } = useNotification()
        showNotification(errorMessage, 'error')
        reject(error)
      },
    )
  })
}
