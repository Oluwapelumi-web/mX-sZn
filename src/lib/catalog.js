import { isSupabaseConfigured } from './supabaseConfig'
import { createSignedImageUrl } from './imageUrls'

export async function loadPublishedProducts(demoProducts) {
  if (!isSupabaseConfigured) {
    return {
      mode: 'demo',
      products: demoProducts.map(product => ({ ...product, isDemo: true, isAvailable: false })),
    }
  }

  const { supabase } = await import('./supabase')
  const { data, error } = await supabase
    .from('products')
    .select('id, slug, name, category, gender, collection_id, price, description, color, sizes, is_available, is_featured, cover_image_path, product_images(storage_path, alt_text, position)')
    .eq('is_published', true)
    .order('created_at', { ascending: false })
  if (error) throw error

  const products = await Promise.all((data || []).map(async row => {
    const gallery = (row.product_images || []).slice().sort((a, b) => a.position - b.position)
    const paths = [...new Set([row.cover_image_path, ...gallery.map(image => image.storage_path)].filter(Boolean))]
    const resolved = await Promise.all(paths.map(path => createSignedImageUrl(supabase.storage, path)))
    const images = resolved.length ? resolved : ['']
    return {
      id: row.slug,
      databaseId: row.id,
      name: row.name,
      category: row.category,
      gender: row.gender,
      collectionId: row.collection_id,
      price: Number(row.price),
      description: row.description || '',
      color: row.color || 'Not specified',
      sizes: Array.isArray(row.sizes) ? row.sizes : [],
      image: images[0] || '',
      imagePath: paths[0] || '',
      images,
      imagePaths: paths.length ? paths : [''],
      isAvailable: row.is_available === true,
      isFeatured: row.is_featured === true,
      isDemo: false,
    }
  }))
  return { mode: 'live', products }
}
