export async function createSignedImageUrl(storage, path, expiresIn = 3600) {
  if (!storage || !path) return ''

  try {
    const { data, error } = await storage
      .from('product-images')
      .createSignedUrl(path, expiresIn)

    return error ? '' : data?.signedUrl || ''
  } catch {
    return ''
  }
}

export async function refreshSignedImageUrl(storage, path, failedUrl = '') {
  const freshUrl = await createSignedImageUrl(storage, path)
  return freshUrl && freshUrl !== failedUrl ? freshUrl : ''
}
