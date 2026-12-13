import test from 'node:test'
import assert from 'node:assert/strict'
import { createSignedImageUrl, refreshSignedImageUrl } from '../src/lib/imageUrls.js'

function storageWith(response) {
  const calls = []
  return {
    calls,
    storage: {
      from(bucket) {
        return {
          async createSignedUrl(path, expiresIn) {
            calls.push({ bucket, path, expiresIn })
            if (response instanceof Error) throw response
            return response
          },
        }
      },
    },
  }
}

test('creates a fresh URL from the private product image bucket', async () => {
  const { storage, calls } = storageWith({ data: { signedUrl: 'https://example.test/fresh-image' }, error: null })

  assert.equal(await createSignedImageUrl(storage, 'products/item/image.jpg'), 'https://example.test/fresh-image')
  assert.deepEqual(calls, [{ bucket: 'product-images', path: 'products/item/image.jpg', expiresIn: 3600 }])
})

test('uses the requested expiry and returns empty when signing reports an error', async () => {
  const { storage, calls } = storageWith({ data: null, error: new Error('denied') })

  assert.equal(await createSignedImageUrl(storage, 'products/item/image.jpg', 120), '')
  assert.equal(calls[0].expiresIn, 120)
})

test('handles missing paths, missing storage and thrown signing failures', async () => {
  const { storage, calls } = storageWith(new Error('network unavailable'))

  assert.equal(await createSignedImageUrl(storage, ''), '')
  assert.equal(await createSignedImageUrl(null, 'products/item/image.jpg'), '')
  assert.equal(await createSignedImageUrl(storage, 'products/item/image.jpg'), '')
  assert.equal(calls.length, 1)
})

test('replaces a failed URL once and avoids retrying the same signed URL', async () => {
  const fresh = storageWith({ data: { signedUrl: 'https://example.test/refreshed' }, error: null })
  const same = storageWith({ data: { signedUrl: 'https://example.test/expired' }, error: null })

  assert.equal(await refreshSignedImageUrl(fresh.storage, 'products/item/image.jpg', 'https://example.test/expired'), 'https://example.test/refreshed')
  assert.equal(await refreshSignedImageUrl(same.storage, 'products/item/image.jpg', 'https://example.test/expired'), '')
})
