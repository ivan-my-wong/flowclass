import {
  ComponentProps,
  forwardRef,
  HTMLAttributes,
  useEffect,
  useState,
} from 'react'

import { Root } from '@radix-ui/react-aspect-ratio'

import { getS3PrivateFileUrl } from '@/api/uploadFile'
import imageFailed from '@/assets/fallback/imageFailed.png'
import { styled } from '@/styles'
import { cn } from '@/utils/cn'
import { getS3FileUrl } from '@/utils/generate-link.utils'

import Box from '../ui/Box'

const Img = styled('img', {
  objectFit: 'cover',
  width: '100%',
  height: '100%',
})

type ImageAspectProps = {
  s3?: 'public' | 'private'
  ratio?: number
  width: string
  src: string
  alt: string
  height?: string
  borderRadius?: string
  objectFit?: 'cover' | 'fill' | 'contain'
  boxProps?: Omit<ComponentProps<typeof Box>, 'children'>
} & HTMLAttributes<HTMLImageElement>

const ImageAspect = forwardRef<HTMLImageElement, ImageAspectProps>(
  (
    {
      s3,
      ratio,
      width,
      src,
      alt,
      height,
      borderRadius,
      objectFit = 'cover',
      boxProps,
      ...props
    },
    ref
  ): React.ReactElement => {
    const [isLoading, setIsLoading] = useState(false)
    const [imageSrc, setImageSrc] = useState<string>('')

    const handleImageError = (
      event: React.SyntheticEvent<HTMLImageElement, Event>
    ) => {
      const img = event.currentTarget
      if (img.src !== imageFailed) {
        img.src = imageFailed
      }
      setIsLoading(false)
    }

    useEffect(() => {
      let isCancelled = false

      const fetchImageSrc = async () => {
        if (!src) {
          setImageSrc('')
          setIsLoading(false)
          return
        }

        setIsLoading(true)

        try {
          if (
            !s3 ||
            src.startsWith('http://') ||
            src.startsWith('https://') ||
            src.startsWith('data:') ||
            src.startsWith('blob:')
          ) {
            if (!isCancelled) {
              setImageSrc(src)
            }
          } else if (s3 === 'public') {
            if (!isCancelled) {
              setImageSrc(getS3FileUrl(src))
            }
          } else {
            const url = await getS3PrivateFileUrl(src)
            if (!isCancelled) {
              setImageSrc(url)
            }
          }
        } catch {
          if (!isCancelled) {
            setImageSrc(imageFailed)
            setIsLoading(false)
          }
        }
      }

      fetchImageSrc()

      return () => {
        isCancelled = true
      }
    }, [src, s3])

    return (
      <Box
        {...boxProps}
        className={cn('overflow-hidden', boxProps?.className)}
        style={{
          borderRadius,
          width,
          height,
        }}
      >
        <Root ratio={ratio ?? 16 / 9}>
          {isLoading && (
            <div className="absolute inset-0 flex items-center justify-center">
              <div className="w-6 h-6 border-4 border-gray-300 border-t-primary rounded-full animate-spin" />
            </div>
          )}
          <Img
            src={imageSrc}
            onError={handleImageError}
            onLoad={() => setIsLoading(false)}
            style={{ display: isLoading ? 'none' : 'block' }}
            alt={alt}
            {...ref}
            {...props}
            css={{ objectFit: `${objectFit}` }}
          />
        </Root>
      </Box>
    )
  }
)

export default ImageAspect
