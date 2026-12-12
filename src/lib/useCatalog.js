import { useEffect, useState } from 'react'
import { loadPublishedProducts } from './catalog'
import { isSupabaseConfigured, supabaseSetupMessage } from './supabaseConfig'
import { products as demoProducts } from '../data/products'

export function useCatalog() {
  const [catalog, setCatalog] = useState(() => isSupabaseConfigured
    ? { mode: 'loading', products: [], error: '' }
    : { mode: 'demo', products: demoProducts.map(product => ({ ...product, isDemo: true, isAvailable: false })), error: supabaseSetupMessage })

  useEffect(() => {
    if (!isSupabaseConfigured) return undefined
    let cancelled = false
    loadPublishedProducts(demoProducts)
      .then(result => { if (!cancelled) setCatalog({ ...result, error: '' }) })
      .catch(error => {
        if (!cancelled) setCatalog({ mode: 'error', products: [], error: 'The product catalogue could not be loaded. Check Supabase setup and your Row Level Security policies, then try again.' })
        console.error('Store catalogue request failed:', error)
      })
    return () => { cancelled = true }
  }, [])

  return catalog
}
