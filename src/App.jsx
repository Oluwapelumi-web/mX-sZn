import { lazy, Suspense, useEffect, useState } from 'react'
import {
  BrowserRouter, Routes, Route, Link, useParams,
  useNavigate, useLocation
} from 'react-router-dom'
import {
  ShoppingBag, Menu, X, ArrowUpRight, Plus, Minus,
  ArrowRight, Instagram, ChevronRight
} from 'lucide-react'
import { products as demoProducts } from './data/products'
import { useCatalog } from './lib/useCatalog'
import { buildWhatsAppUrl, calculateSubtotal, createOrderReference, money, validateCartItem } from './lib/commerce'
import { isSupabaseConfigured } from './lib/supabaseConfig'
const AdminPage = lazy(() => import('./admin/AdminPage'))

const imageFallback = 'data:image/svg+xml,' + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 1000"><rect width="800" height="1000" fill="#ecece8"/><text x="50%" y="48%" text-anchor="middle" font-family="Arial,sans-serif" font-size="58" font-weight="700" fill="#171717">mX sZn</text><text x="50%" y="56%" text-anchor="middle" font-family="Arial,sans-serif" font-size="24" letter-spacing="4" fill="#d72c32">IMAGE UNAVAILABLE</text></svg>')
function showImageFallback(event) { event.currentTarget.onerror = null; event.currentTarget.src = imageFallback }
const WHATSAPP = '2349162381834'

function Header({ count, onBag }) {
  const [menuOpen, setMenuOpen] = useState(false)
  const location = useLocation()

  return (
    <header className="header">
      <div className="announcement">
        YOUR IDENTITY. YOUR STYLE. YOUR SEASON.
      </div>
      <div className="nav-wrap">
        <button className="icon-button mobile-menu" onClick={() => setMenuOpen(!menuOpen)} aria-label="Toggle menu">
          {menuOpen ? <X /> : <Menu />}
        </button>

        <nav className={`nav-links ${menuOpen ? 'nav-open' : ''}`}>
          <Link to="/collections/men" onClick={() => setMenuOpen(false)}>MEN</Link>
          <Link to="/collections/women" onClick={() => setMenuOpen(false)}>WOMEN</Link>
          <Link to="/collections/all" onClick={() => setMenuOpen(false)}>COLLECTIONS</Link>
        </nav>

        <Link to="/" className="logo" onClick={() => setMenuOpen(false)}>
          m<span>X</span> sZn<span className="logo-dot">.</span>
        </Link>

        <div className="nav-right">
          <Link to="/story" className="story-link">OUR STORY</Link>
          <button className="bag-button" onClick={onBag}>
            <ShoppingBag size={19} />
            <span>BAG ({count})</span>
          </button>
        </div>
      </div>
      {location.pathname === '/' && <div className="nav-line" />}
    </header>
  )
}

function Footer() {
  return (
    <footer className="footer">
      <div className="footer-top">
        <div>
          <Link to="/" className="footer-logo">m<span>X</span> sZn.</Link>
          <p className="footer-statement">YOUR IDENTITY.<br />YOUR STYLE.<br />YOUR SEASON.</p>
        </div>
        <div className="footer-column">
          <h4>EXPLORE</h4>
          <Link to="/collections/men">Men</Link>
          <Link to="/collections/women">Women</Link>
          <Link to="/collections/all">All collections</Link>
          <Link to="/story">Our story</Link>
        </div>
        <div className="footer-column">
          <h4>CONNECT</h4>
          <a href={`https://wa.me/${WHATSAPP}`} target="_blank" rel="noreferrer">WhatsApp</a>
          
          <a href={`https://wa.me/${WHATSAPP}?text=${encodeURIComponent('Hello mX sZn, I would like to make an enquiry.')}`} target="_blank" rel="noreferrer">Contact us</a>
        </div>
      </div>
      <div className="footer-bottom">
        <span>© {new Date().getFullYear()} mX sZn. ALL RIGHTS RESERVED.</span>
        <span>MADE FOR YOUR SEASON. <b>X</b></span>
      </div>
    </footer>
  )
}

function ProductCard({ product }) {
  return (
    <Link to={`/product/${product.id}`} className="product-card">
      <div className="product-image-wrap">
        <img src={product.image || imageFallback} alt={product.name} loading="lazy" onError={showImageFallback} />
        <span className={'product-tag ' + (product.isDemo ? 'sample-tag' : product.isAvailable ? '' : 'sold-out-tag')}>{product.isDemo ? 'DEMO' : product.isAvailable ? (product.gender === 'men' ? 'MEN' : 'WOMEN') : 'UNAVAILABLE'}</span>
        <span className="product-arrow"><ArrowUpRight size={20} /></span>
      </div>
      <div className="product-meta">
        <div>
          <h3>{product.name}</h3>
          <p>{product.category} · {product.color}</p>
        </div>
        <strong>{money(product.price)}</strong>
      </div>
    </Link>
  )
}

function Home({ products }) { const featured = products.filter(product => product.isFeatured).slice(0, 4).length ? products.filter(product => product.isFeatured).slice(0, 4) : products.slice(0, 4)
  return (
    <>
      <main>
        <section className="hero">
          <img
            className="hero-image"
            src="https://images.unsplash.com/photo-1529139574466-a303027c1d8b?w=2000"
            alt="Placeholder fashion editorial image" onError={showImageFallback}
          />
          <div className="hero-shade" />
          <div className="hero-content">
            <p className="eyebrow light">A DIFFERENT KIND OF EXPRESSION</p>
            <h1>YOUR IDENTITY.<br />YOUR STYLE.<br /><span>YOUR SEASON.</span></h1>
            <p className="hero-description">Style is personal. Make every season yours.</p>
            <div className="hero-actions">
              <Link className="button button-light" to="/collections/all">EXPLORE THE COLLECTION <ArrowUpRight size={17}/></Link>
              <Link className="hero-secondary" to="/story">DISCOVER mX sZn</Link>
            </div>
          </div>
          <span className="hero-index">01 — mX sZn / COLLECTION</span>
          <span className="hero-side-label">IDENTITY IN EVERY DETAIL</span>
        </section>

        <section className="intro section-pad">
          <div className="intro-label"><span className="red-x">X</span> THE mX sZn PHILOSOPHY</div>
          <h2>Fashion is what you wear.<br /><em>Identity is how you own it.</em></h2>
          <p>We believe style should say something without having to shout. Pieces made for expression, individuality and the season you're in.</p>
        </section>

        <section className="category-section section-pad">
          <div className="section-heading">
            <div><p className="eyebrow">FIND YOUR EXPRESSION</p><h2>THE COLLECTIONS</h2></div>
            <Link to="/collections/all" className="text-link">VIEW EVERYTHING <ArrowUpRight size={16}/></Link>
          </div>
          <div className="category-grid">
            <Link to="/collections/men" className="category-tile">
              <img src="https://images.unsplash.com/photo-1515886657613-9f3515b0c78f?w=1200" alt="Placeholder men's fashion image" loading="lazy" onError={showImageFallback}/>
              <div className="category-overlay"><p>01 / COLLECTION</p><h3>FOR HIM<span>X</span></h3><span className="category-cta">EXPLORE MEN <ArrowUpRight size={18}/></span></div>
            </Link>
            <Link to="/collections/women" className="category-tile">
              <img src="https://images.unsplash.com/photo-1483985988355-763728e1935b?w=1200" alt="Placeholder women's fashion image" loading="lazy" onError={showImageFallback}/>
              <div className="category-overlay"><p>02 / COLLECTION</p><h3>FOR HER<span>X</span></h3><span className="category-cta">EXPLORE WOMEN <ArrowUpRight size={18}/></span></div>
            </Link>
          </div>
        </section>

        <section className="featured-section section-pad">
          <div className="section-heading">
            <div><p className="eyebrow">SELECTED PIECES</p><h2>THE EDIT</h2></div>
            <Link to="/collections/all" className="text-link">SHOP ALL <ArrowUpRight size={16}/></Link>
          </div>
          {featured.length ? <div className="product-grid"> {featured.map(product => <ProductCard key={product.id} product={product}/>)} </div> : <p className="empty-state">No published pieces are available yet. Please check back soon.</p>}
        </section>

        <section className="statement">
          <div className="statement-inner">
            <p className="eyebrow light">MORE THAN WHAT YOU WEAR</p>
            <h2>DON'T FOLLOW<br/>THE SEASON.<br/><span>MAKE IT YOURS<span className="red-x">X</span></span></h2>
            <Link to="/story" className="button button-outline">THE mX sZn STORY <ArrowUpRight size={17}/></Link>
          </div>
        </section>

        <section className="closing-note section-pad">
          <span className="red-x">X</span>
          <h2>YOUR IDENTITY.<br/>YOUR STYLE.</h2>
          <p>mX sZn — created for the ones who make their own statement.</p>
        </section>
      </main>
    </>
  )
}

function Collection({ products }) {
  const { gender } = useParams()
  const [filter, setFilter] = useState('ALL')
  const filtered = products.filter(p => {
    const genderMatch = gender === 'all' || p.gender === gender
    const categoryMatch = filter === 'ALL' || p.category.toUpperCase() === filter
    return genderMatch && categoryMatch
  })
  const title = gender === 'men' ? 'THE MEN’S COLLECTION' : gender === 'women' ? 'THE WOMEN’S COLLECTION' : 'ALL COLLECTIONS'
  const categories = ['ALL', ...new Set(products.filter(p => gender === 'all' || p.gender === gender).map(p => p.category.toUpperCase()))]

  return (
    <main className="collection-page">
      <div className="collection-heading">
        <p className="eyebrow"><Link to="/">HOME</Link> / COLLECTIONS</p>
        <h1>{title}</h1>
        <p>Pieces that speak for themselves. Find what feels like you.</p>
      </div>
      <div className="filter-bar">
        <div className="filters">
          {categories.map(c => <button key={c} className={filter === c ? 'filter active' : 'filter'} onClick={() => setFilter(c)}>{c}</button>)}
        </div>
        <span>{filtered.length} PIECES</span>
      </div>
      {filtered.length ? (
        <div className="product-grid collection-grid">
          {filtered.map(p => <ProductCard key={p.id} product={p}/>)}
        </div>
      ) : <p className="empty-state">No pieces in this category yet.</p>}
    </main>
  )
}

function ProductDetail({ addToCart, products }) {
  const { id } = useParams()
  const product = products.find(p => p.id === id)
  const [size, setSize] = useState('')
  const [quantity, setQuantity] = useState(1)
  const [activeImage, setActiveImage] = useState(0)
  const [added, setAdded] = useState(false)
  const [validationError, setValidationError] = useState('')

  if (!product) return <div className="empty-state">Product not found. <Link to="/collections/all">Explore collections</Link></div>

  const add = () => { const error = addToCart(product, size, quantity); setValidationError(error || ''); if (!error) { setAdded(true); setTimeout(() => setAdded(false), 1800) } }

  return (
    <main className="detail-page">
      <p className="breadcrumbs"><Link to="/">HOME</Link> / <Link to={`/collections/${product.gender}`}>{product.gender.toUpperCase()}</Link> / {product.name.toUpperCase()}</p>
      <div className="detail-layout">
        <div className="detail-gallery">
          <div className="detail-main-image"><img src={product.images[activeImage] || imageFallback} alt={product.name} onError={showImageFallback}/></div>
          <div className="detail-thumbnails">
            {product.images.map((img, i) => <button key={img} className={activeImage === i ? 'thumb selected' : 'thumb'} onClick={() => setActiveImage(i)}><img src={img || imageFallback} onError={showImageFallback} alt={`${product.name} view ${i + 1}`}/></button>)}
          </div>
        </div>
        <div className="detail-info">
          <p className="eyebrow">{product.gender.toUpperCase()} / {product.category.toUpperCase()}</p>
          <h1>{product.name}</h1>
          <p className="detail-price">{money(product.price)}</p>
          <div className="detail-rule"/>
          <p className="detail-description">{product.description}</p>
          <p className="detail-colour">COLOUR <strong>{product.color}</strong></p>
          <div className="selection-label"><span>SELECT SIZE</span><span className="size-guide">SIZE GUIDE: CONTACT US</span></div>
          <div className="size-options">
            {product.sizes.map(s => <button key={s} onClick={() => setSize(s)} className={size === s ? 'size-option selected' : 'size-option'}>{s}</button>)}
          </div>
          {!size && <p className="size-hint" role="status">Please select a size before adding this piece to your bag.</p>} {product.isDemo && <p className="size-hint" role="status">Demonstration listing: price, stock and images are placeholders. Confirm real inventory before ordering.</p>} {!product.isDemo && product.isAvailable === false && <p className="size-hint" role="status">This piece is currently unavailable to order.</p>} {validationError && <p className="size-hint" role="alert">{validationError}</p>}
          <div className="selection-label quantity-label">QUANTITY</div>
          <div className="quantity-control">
            <button onClick={() => setQuantity(Math.max(1, quantity - 1))} aria-label="Decrease quantity"><Minus size={15}/></button>
            <span>{quantity}</span>
            <button onClick={() => setQuantity(Math.min(99, quantity + 1))} aria-label="Increase quantity"><Plus size={15}/></button>
          </div>
          <button className="button button-dark add-button" onClick={add} disabled={!size || product.isAvailable === false}>{added ? 'ADDED TO BAG ✓' : 'ADD TO BAG'} <ShoppingBag size={17}/></button>
          <p className="order-note">No online payment. Confirm your order with us directly on WhatsApp.</p>
          <div className="detail-rule"/>
          <div className="detail-extra"><span>01</span><p>MADE FOR EXPRESSION</p></div>
          <div className="detail-extra"><span>02</span><p>ORDER DIRECTLY THROUGH WHATSAPP</p></div>
        </div>
      </div>
      <section className="related-section section-pad">
        <div className="section-heading"><div><p className="eyebrow">KEEP EXPLORING</p><h2>YOU MAY ALSO LIKE</h2></div></div>
        <div className="product-grid">
          {products.filter(p => p.gender === product.gender && p.id !== product.id).slice(0, 3).map(p => <ProductCard key={p.id} product={p}/>)}
        </div>
      </section>
    </main>
  )
}

function Story() {
  return (
    <main className="story-page">
      <section className="story-hero">
        <img src="https://images.unsplash.com/photo-1525507119028-ed4c629a60a3?w=1800" alt="Placeholder fashion editorial image" onError={showImageFallback}/>
        <div className="story-hero-copy"><p className="eyebrow light">THE THINKING BEHIND THE LABEL</p><h1>NOT JUST A<br/>SEASON. <span>A STATE<br/>OF MIND.</span></h1></div>
      </section>
      <section className="story-copy section-pad">
        <p className="eyebrow"><span className="red-x">X</span> OUR PHILOSOPHY</p>
        <h2>YOUR IDENTITY.<br/>YOUR STYLE.<br/><em>YOUR SEASON.</em></h2>
        <div className="story-body">
          <p>mX sZn is built around a simple idea: your style should reflect who you are, not who you're expected to be.</p>
          <p>We see clothing as a language. Every piece is an opportunity to express individuality, confidence and personal identity.</p>
          <p>We believe in intentional style. In making your own choices. In owning every season of who you are becoming.</p>
          <p className="story-signature">THIS IS mX sZn. <span>X</span></p>
        </div>
      </section>
    </main>
  )
}

function CartDrawer({ cart, onClose, onUpdate, onRemove }) {
  const [orderReference] = useState(() => createOrderReference())
  const total = calculateSubtotal(cart)
  const orderUrl = buildWhatsAppUrl(cart, { reference: orderReference, demo: cart.some(item => item.isDemo) })
  return <div className="drawer-backdrop" onClick={onClose}>
    <aside className="cart-drawer" onClick={event => event.stopPropagation()} aria-label="Shopping bag">
      <div className="drawer-header"><div><p className="eyebrow">YOUR SELECTION</p><h2>YOUR BAG ({cart.length})</h2></div><button className="icon-button" onClick={onClose} aria-label="Close shopping bag"><X/></button></div>
      {cart.length === 0 ? <div className="cart-empty"><ShoppingBag size={36}/><h3>Your bag is waiting.</h3><p>Find something that feels like you.</p><Link to="/collections/all" className="button button-dark" onClick={onClose}>EXPLORE COLLECTIONS</Link></div> : <>
        <div className="cart-items">{cart.map(item => <div className="cart-item" key={item.id + '-' + item.size}><img src={item.image || imageFallback} alt={item.name} onError={showImageFallback}/><div className="cart-item-info"><h3>{item.name}</h3><p>SIZE: {item.size}</p><strong>{money(item.price * item.quantity)}</strong><div className="cart-quantity"><button aria-label={'Decrease ' + item.name} onClick={() => onUpdate(item.id, item.size, Math.max(1, item.quantity - 1))}>−</button><span>{item.quantity}</span><button aria-label={'Increase ' + item.name} onClick={() => onUpdate(item.id, item.size, Math.min(99, item.quantity + 1))}>+</button><button className="remove-item" aria-label={'Remove ' + item.name} onClick={() => onRemove(item.id, item.size)}>REMOVE</button></div></div></div>)}</div>
        <div className="cart-summary"><div className="cart-total"><span>SUBTOTAL</span><strong>{money(total)}</strong></div><p>This opens WhatsApp with an order request. The mX sZn team must confirm availability and delivery. No payment is processed here.</p><a className="button button-dark whatsapp-button" key={orderUrl} href={orderUrl} target="_blank" rel="noreferrer">CONTINUE ON WHATSAPP <ArrowUpRight size={18}/></a><button className="continue-shopping" onClick={onClose}>CONTINUE SHOPPING</button></div>
      </>}
    </aside>
  </div>
}

function Storefront() {
  const catalog = useCatalog()
  const products = catalog.products
  const [cart, setCart] = useState([])
  const [cartOpen, setCartOpen] = useState(false)
  const [campaign, setCampaign] = useState(null)
  useEffect(() => {
    if (!isSupabaseConfigured) return undefined
    let cancelled = false
    const loadCampaign = async () => {
      const { supabase } = await import('./lib/supabase')
      const { data, error } = await supabase.from('campaigns').select('id, title, body, href, image_path, starts_at, ends_at').eq('is_active', true).order('created_at', { ascending: false }).limit(10)
      if (error) throw error
      const now = Date.now()
      const current = (data || []).find(item => (!item.starts_at || new Date(item.starts_at).getTime() <= now) && (!item.ends_at || new Date(item.ends_at).getTime() > now))
      if (!current) { if (!cancelled) setCampaign(null); return }
      let imageUrl = ''
      if (current.image_path) {
        const { data: imageData } = await supabase.storage.from('product-images').createSignedUrl(current.image_path, 3600)
        imageUrl = imageData?.signedUrl || ''
      }
      if (!cancelled) setCampaign({ ...current, imageUrl })
    }
    loadCampaign().catch(error => console.error('Campaign request failed:', error))
    return () => { cancelled = true }
  }, [])
  const addToCart = (product, size, quantity) => {
    const validation = validateCartItem(product, size, quantity)
    if (validation) return validation
    setCart(old => {
      const found = old.find(item => item.id === product.id && item.size === size)
      if (found) return old.map(item => item.id === product.id && item.size === size ? { ...item, quantity: Math.min(99, item.quantity + quantity) } : item)
      return [...old, { ...product, size, quantity }]
    })
    setCartOpen(true)
    return null
  }
  const updateCart = (id, size, quantity) => setCart(old => old.map(item => item.id === id && item.size === size ? { ...item, quantity: Math.min(99, Math.max(1, quantity)) } : item))
  const removeCart = (id, size) => setCart(old => old.filter(item => !(item.id === id && item.size === size)))
  const count = cart.reduce((sum, item) => sum + item.quantity, 0)
  const safeCampaignHref = campaign?.href && (campaign.href.startsWith('/') || campaign.href.startsWith('https://')) ? campaign.href : ''
  return <>
    <Header count={count} onBag={() => setCartOpen(true)}/>
    {catalog.mode === 'demo' && <div className="catalog-notice" role="status">DEMONSTRATION CONTENT — sample products, imagery, prices and availability are not confirmed inventory. Demo items cannot be ordered.</div>}
    {catalog.mode === 'loading' && <div className="catalog-notice" role="status">Loading the published mX sZn catalogue…</div>}
    {catalog.mode === 'error' && <div className="catalog-notice" role="alert">{catalog.error}</div>}
    {campaign && <aside className="campaign-strip">{campaign.imageUrl && <img src={campaign.imageUrl} alt="" onError={showImageFallback}/>}<div><strong>{campaign.title}</strong>{campaign.body && <span>{campaign.body}</span>}</div>{safeCampaignHref && (safeCampaignHref.startsWith('/') ? <Link to={safeCampaignHref}>DISCOVER <ArrowUpRight size={15}/></Link> : <a href={safeCampaignHref} target="_blank" rel="noreferrer">DISCOVER <ArrowUpRight size={15}/></a>)}</aside>}
    <Routes>
      <Route path="/" element={<Home products={products}/>}/>
      <Route path="/collections/:gender" element={<Collection products={products}/>}/>
      <Route path="/product/:id" element={<ProductDetail addToCart={addToCart} products={products}/>}/>
      <Route path="/story" element={<Story/>}/>
      <Route path="*" element={<main className="empty-state"><h1>That page could not be found.</h1><Link to="/collections/all">Explore collections</Link></main>}/>
    </Routes>
    <Footer/>
    {cartOpen && <CartDrawer cart={cart} onClose={() => setCartOpen(false)} onUpdate={updateCart} onRemove={removeCart}/>}
    <a className="floating-whatsapp" href={'https://wa.me/' + WHATSAPP + '?text=' + encodeURIComponent('Hello mX sZn, I would like to make an enquiry.')} target="_blank" rel="noreferrer" aria-label="Chat with mX sZn on WhatsApp"><span>CHAT WITH US</span><ArrowUpRight size={17}/></a>
  </>
}

function AppContent() {
  const location = useLocation()
  return location.pathname.startsWith('/owner') ? <Suspense fallback={<main className="owner-shell"><p className="owner-loading">Loading owner area…</p></main>}><AdminPage/></Suspense> : <Storefront/>
}

export default function App() { return <BrowserRouter><AppContent/></BrowserRouter> }
