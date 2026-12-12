export function money(value) {
  const amount = Number(value)
  return '₦' + (Number.isFinite(amount) ? Math.max(0, amount) : 0).toLocaleString('en-NG')
}

export function calculateSubtotal(items = []) {
  return items.reduce((total, item) => {
    const price = Number(item.price)
    const quantity = Number(item.quantity)
    if (!Number.isFinite(price) || price < 0 || !Number.isInteger(quantity) || quantity < 0) return total
    return total + price * quantity
  }, 0)
}

function safeField(value) {
  return String(value == null ? '' : value)
    .replace(/[\u0000-\u001f\u007f]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, 180)
}

export function validateCartItem(product, size, quantity) {
  if (!product) return 'This product could not be found.'
  if (product.isAvailable === false) return 'This piece is not currently available to order.'
  if (Array.isArray(product.sizes) && product.sizes.length > 0) {
    if (!size) return 'Please select a size before adding this piece to your bag.'
    if (!product.sizes.includes(size)) return 'Please select one of the available sizes.'
  }
  if (!Number.isInteger(Number(quantity)) || Number(quantity) < 1 || Number(quantity) > 99) {
    return 'Choose a quantity from 1 to 99.'
  }
  return null
}

export function createOrderReference(now = Date.now(), random = Math.random()) {
  const timePart = Math.max(0, Number(now) || 0).toString(36).slice(-5).toUpperCase()
  const randomPart = Math.floor(Math.min(0.999999, Math.max(0, Number(random) || 0)) * 46656)
    .toString(36).padStart(3, '0').toUpperCase()
  return 'MX-' + timePart + randomPart
}

export function buildOrderMessage(items = [], options = {}) {
  if (!items.length) return 'My mX sZn bag is empty.'
  const lines = [
    'Hello mX sZn, I would like to send an order request:',
    '',
    ...items.flatMap((item, index) => {
      const name = safeField(item.name) || 'Unnamed piece'
      const size = safeField(item.size) || 'Not selected'
      const quantity = Math.max(1, Math.floor(Number(item.quantity) || 1))
      const price = Math.max(0, Number(item.price) || 0)
      return [
        (index + 1) + '. ' + name,
        '   Size: ' + size + ' | Quantity: ' + quantity,
        '   Unit price: ' + money(price) + ' | Line total: ' + money(price * quantity),
      ]
    }),
    '',
    'Subtotal: ' + money(calculateSubtotal(items)),
  ]
  if (options.reference) lines.push('Order reference: ' + safeField(options.reference))
  lines.push('', options.demo
    ? 'This is a demonstration catalogue. Items, prices and availability are unconfirmed. Please verify everything with the mX sZn team. No payment has been made.'
    : 'Please confirm availability and delivery details with me. No payment has been made.')
  return lines.join('\n')
}

export function buildWhatsAppUrl(items, options = {}) {
  const phone = String(options.phone || '2349162381834').replace(/\D/g, '')
  if (phone.length < 10 || phone.length > 15) throw new Error('A valid international WhatsApp number is required.')
  const message = buildOrderMessage(items, options)
  return 'https://wa.me/' + phone + '?text=' + encodeURIComponent(message)
}
