import test from 'node:test'
import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'

const migration = await readFile(
  new URL('../supabase/migrations/20261213000000_allow_published_product_cover_images.sql', import.meta.url),
  'utf8',
)

test('private image policy allows signed access to published cover images', () => {
  assert.match(migration, /for select to anon, authenticated using/i)
  assert.match(migration, /bucket_id\s*=\s*'product-images'/i)
  assert.match(migration, /product\.cover_image_path\s*=\s*storage\.objects\.name[\s\S]*?product\.is_published\s*=\s*true/i)
})

test('private image policy keeps gallery and scheduled campaign references', () => {
  assert.match(migration, /image\.storage_path\s*=\s*storage\.objects\.name[\s\S]*?product\.is_published\s*=\s*true/i)
  assert.match(migration, /campaign\.image_path\s*=\s*storage\.objects\.name[\s\S]*?campaign\.is_active\s*=\s*true[\s\S]*?starts_at[\s\S]*?ends_at/i)
})

test('migration does not change the bucket to public', () => {
  assert.doesNotMatch(migration, /public\s*=\s*true/i)
})
