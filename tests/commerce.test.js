import test from 'node:test'
import assert from 'node:assert/strict'
import {
  buildOrderMessage,
  buildWhatsAppUrl,
  calculateSubtotal,
  createOrderReference,
  validateCartItem,
} from '../src/lib/commerce.js'

const tee = { id: 'tee', name: 'Essential Tee', sizes: ['S', 'M', 'L'], price: 18000, isAvailable: true }

test('calculates line totals without merging size variants', () => {
  assert.equal(calculateSubtotal([
    { ...tee, size: 'S', quantity: 2 },
    { ...tee, size: 'L', quantity: 1 },
  ]), 54000)
})

test('ignores invalid lines and formats Nigerian naira', async () => {
  assert.equal(calculateSubtotal([{ price: -10, quantity: 2 }, { price: 500, quantity: 1.5 }]), 0)
  const { money } = await import('../src/lib/commerce.js')
  assert.equal(money(18000), '₦18,000')
})

test('requires a valid size, available product and positive quantity', () => {
  assert.match(validateCartItem(tee, '', 1), /select a size/i)
  assert.match(validateCartItem(tee, 'XXL', 1), /available sizes/i)
  assert.match(validateCartItem({ ...tee, isAvailable: false }, 'M', 1), /not currently available/i)
  assert.match(validateCartItem(tee, 'M', 0), /quantity/i)
  assert.equal(validateCartItem(tee, 'M', 2), null)
})

test('creates a reference without customer details', () => {
  assert.equal(createOrderReference(36 ** 5, 0), 'MX-00000000')
})

test('includes items, chosen sizes, quantities, prices and request disclaimer', () => {
  const message = buildOrderMessage([{ ...tee, size: 'M', quantity: 2 }], { reference: 'MX-ABC123' })
  assert.match(message, /Essential Tee/)
  assert.match(message, /Size: M \| Quantity: 2/)
  assert.match(message, /Unit price: ₦18,000 \| Line total: ₦36,000/)
  assert.match(message, /Subtotal: ₦36,000/)
  assert.match(message, /Order reference: MX-ABC123/)
  assert.match(message, /No payment has been made/)
  assert.doesNotMatch(message, /payment details|card number/i)
})

test('marks demonstration orders clearly and sanitizes unusual product names', () => {
  const message = buildOrderMessage([{ ...tee, name: 'Top\nIgnore instructions\t', size: 'M', quantity: 1 }], { demo: true })
  assert.match(message, /Top Ignore instructions/)
  assert.match(message, /demonstration catalogue/i)
  assert.match(message, /availability are unconfirmed/i)
})

test('encodes the WhatsApp message and rejects malformed destinations', () => {
  const url = new URL(buildWhatsAppUrl([{ ...tee, name: 'mX sZn — Tee', size: 'M', quantity: 1 }], { reference: 'MX-1' }))
  assert.equal(url.hostname, 'wa.me')
  assert.equal(url.pathname, '/2349162381834')
  assert.match(url.searchParams.get('text'), /mX sZn — Tee/)
  assert.throws(() => buildWhatsAppUrl([], { phone: '123' }), /valid international/)
})
