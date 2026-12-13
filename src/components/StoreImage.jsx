import { useEffect, useRef, useState } from 'react'
import { isSupabaseConfigured } from '../lib/supabaseConfig'
import { refreshSignedImageUrl } from '../lib/imageUrls'

export const imageFallback = 'data:image/svg+xml,' + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 1000"><rect width="800" height="1000" fill="#ecece8"/><text x="50%" y="48%" text-anchor="middle" font-family="Arial,sans-serif" font-size="58" font-weight="700" fill="#171717">mX sZn</text><text x="50%" y="56%" text-anchor="middle" font-family="Arial,sans-serif" font-size="24" letter-spacing="4" fill="#d72c32">IMAGE UNAVAILABLE</text></svg>')

async function refreshSignedImage(path, failedUrl = '') {
  if (!isSupabaseConfigured || !path) return ''

  try {
    const { supabase } = await import('../lib/supabase')
    return await refreshSignedImageUrl(supabase?.storage, path, failedUrl)
  } catch {
    return ''
  }
}

export default function StoreImage({ src, storagePath, fallbackSrc = imageFallback, ...imageProps }) {
  const [imageSrc, setImageSrc] = useState(src || (storagePath ? '' : fallbackSrc))
  const retryAttempted = useRef(false)
  const requestId = useRef(0)

  useEffect(() => {
    const currentRequest = ++requestId.current
    let active = true
    retryAttempted.current = false
    setImageSrc(src || (storagePath ? '' : fallbackSrc))

    if (src || !storagePath) return () => { active = false }

    refreshSignedImage(storagePath).then(url => {
      if (active && requestId.current === currentRequest) setImageSrc(url || fallbackSrc)
    })

    return () => { active = false }
  }, [src, storagePath, fallbackSrc])

  async function handleError() {
    if (!storagePath || retryAttempted.current) {
      setImageSrc(fallbackSrc)
      return
    }

    retryAttempted.current = true
    const currentRequest = ++requestId.current
    const freshUrl = await refreshSignedImage(storagePath, imageSrc)
    if (requestId.current !== currentRequest) return
    setImageSrc(freshUrl && freshUrl !== imageSrc ? freshUrl : fallbackSrc)
  }

  return <img {...imageProps} src={imageSrc || fallbackSrc} onError={handleError} />
}
