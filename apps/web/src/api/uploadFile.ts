import customFetch from '@/api/baseClient'

import { MediaUploadResponse } from '../types'

export const uploadImage = async (
  file: File,
  onUploadProgress?: (progressEvent: ProgressEvent<EventTarget>) => void
): Promise<MediaUploadResponse> => {
  const formData = new FormData()
  formData.append('file', file)

  const { data: result } = await customFetch<MediaUploadResponse>('/student/media/upload', {
    method: 'POST',
    body: formData,
    onUploadProgress,
  })
  return result
}

const privateUrlCache = new Map<string, { url: string; expiresAt: number }>()
const inFlightRequests = new Map<string, Promise<string>>()

export const getS3PrivateFileUrl = async (key: string): Promise<string> => {
  if (!key) return ''
  if (
    key.startsWith('http://') ||
    key.startsWith('https://') ||
    key.startsWith('data:') ||
    key.startsWith('blob:')
  ) {
    return key
  }

  const now = Date.now()
  const cached = privateUrlCache.get(key)
  if (cached && cached.expiresAt > now) {
    return cached.url
  }

  const existingRequest = inFlightRequests.get(key)
  if (existingRequest) {
    return existingRequest
  }

  const fetchPromise = (async () => {
    try {
      const { data: result } = await customFetch<string>('/admin/media/s3-presigned-url', {
        method: 'GET',
        query: { key },
      })
      privateUrlCache.set(key, {
        url: result,
        expiresAt: Date.now() + 10 * 60 * 1000,
      })
      return result
    } finally {
      inFlightRequests.delete(key)
    }
  })()

  inFlightRequests.set(key, fetchPromise)
  return fetchPromise
}
