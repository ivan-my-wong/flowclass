import { useEffect, useState } from 'react'

import { useTranslation } from 'react-i18next'
import { LuExternalLink } from 'react-icons/lu'

import { getS3PrivateFileUrl } from '@/api/uploadFile'
import { cn } from '@/utils/cn'
import { getS3FileUrl } from '@/utils/generate-link.utils'

export const isPdfFile = (urlOrKey?: string): boolean => {
  if (!urlOrKey) return false
  if (urlOrKey.startsWith('data:application/pdf')) return true
  const cleanPath = urlOrKey.split('?')[0].split('#')[0]
  return cleanPath.toLowerCase().endsWith('.pdf')
}

export type PdfViewerProps = {
  src: string
  s3?: 'public' | 'private'
  title?: string
  width?: string
  className?: string
}

export const PdfViewer = ({
  src,
  s3 = 'private',
  title = 'PDF Document',
  width = '100%',
  className,
}: PdfViewerProps): JSX.Element => {
  const { t } = useTranslation(['student', 'common'])
  const [pdfUrl, setPdfUrl] = useState<string>('')
  const [isLoading, setIsLoading] = useState<boolean>(true)
  const [hasError, setHasError] = useState<boolean>(false)

  useEffect(() => {
    let isCancelled = false

    const fetchUrl = async () => {
      if (!src) {
        setPdfUrl('')
        setIsLoading(false)
        return
      }

      setIsLoading(true)
      setHasError(false)

      try {
        if (
          !s3 ||
          src.startsWith('http://') ||
          src.startsWith('https://') ||
          src.startsWith('data:') ||
          src.startsWith('blob:')
        ) {
          if (!isCancelled) {
            setPdfUrl(src)
            setIsLoading(false)
          }
        } else if (s3 === 'public') {
          if (!isCancelled) {
            setPdfUrl(getS3FileUrl(src))
            setIsLoading(false)
          }
        } else {
          const url = await getS3PrivateFileUrl(src)
          if (!isCancelled) {
            setPdfUrl(url)
            setIsLoading(false)
          }
        }
      } catch {
        if (!isCancelled) {
          setHasError(true)
          setIsLoading(false)
        }
      }
    }

    fetchUrl()

    return () => {
      isCancelled = true
    }
  }, [src, s3])

  if (isLoading) {
    return (
      <div
        className="flex h-64 w-full items-center justify-center rounded-md border border-border bg-slate-50"
        style={{ width }}
      >
        <div className="h-8 w-8 animate-spin rounded-full border-4 border-gray-300 border-t-primary" />
      </div>
    )
  }

  if (hasError || !pdfUrl) {
    return (
      <div
        className="flex h-48 w-full flex-col items-center justify-center rounded-md border border-border bg-slate-50 p-4 text-center text-slate-500"
        style={{ width }}
      >
        <p className="text-sm">
          {t('student:paymentProof.pdfLoadFailed') || 'Unable to load PDF'}
        </p>
      </div>
    )
  }

  return (
    <div className={cn('flex flex-col w-full', className)} style={{ width }}>
      <div className="w-full overflow-hidden rounded-md border border-border bg-slate-100 shadow-inner">
        <iframe
          src={pdfUrl}
          className="w-full h-[55vh] min-h-[380px] max-h-[600px] border-0 bg-white"
          title={title}
        />
      </div>
      <div className="mt-2 flex justify-end">
        <a
          href={pdfUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-1.5 text-xs font-medium text-primary hover:underline"
        >
          <LuExternalLink className="h-3.5 w-3.5" />
          {t('student:paymentProof.openPdfInNewTab') || 'Open PDF in new tab'}
        </a>
      </div>
    </div>
  )
}

export default PdfViewer
