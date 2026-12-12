import { useCallback, useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { supabase, isSupabaseConfigured, supabaseSetupMessage } from '../lib/supabase'
import { money } from '../lib/commerce'

const blankProduct = () => ({
  id: '', slug: '', name: '', category: '', gender: 'men', price: '', description: '', color: '',
  sizes_text: '', collection_id: '', is_available: false, is_featured: false, is_published: false,
  cover_image_path: '', gallery: [],
})
const blankCollection = () => ({ id: '', slug: '', title: '', gender: 'all', description: '', is_published: false })
const blankCampaign = () => ({ id: '', title: '', body: '', href: '', image_path: '', image_url: '', is_active: false, starts_at: '', ends_at: '' })
const safeFileName = name => String(name || 'image').replace(/[^a-zA-Z0-9._-]+/g, '-').slice(-120)

async function signedImage(path) {
  if (!path) return ''
  const { data, error } = await supabase.storage.from('product-images').createSignedUrl(path, 3600)
  return error ? '' : data?.signedUrl || ''
}

function dateFieldValue(value) {
  if (!value) return ''
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return ''
  return new Date(date.getTime() - date.getTimezoneOffset() * 60000).toISOString().slice(0, 16)
}

export default function AdminPage() {
  const [authStatus, setAuthStatus] = useState(isSupabaseConfigured ? 'checking' : 'unconfigured')
  const [session, setSession] = useState(null)
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [newPassword, setNewPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [recoveryMode, setRecoveryMode] = useState(false)
  const [forgotMode, setForgotMode] = useState(false)
  const [notice, setNotice] = useState('')
  const [busy, setBusy] = useState(false)
  const [section, setSection] = useState('overview')
  const [products, setProducts] = useState([])
  const [collections, setCollections] = useState([])
  const [campaigns, setCampaigns] = useState([])
  const [productForm, setProductForm] = useState(blankProduct)
  const [collectionForm, setCollectionForm] = useState(blankCollection)
  const [campaignForm, setCampaignForm] = useState(blankCampaign)

  const resolveOwner = useCallback(async nextSession => {
    if (!nextSession) {
      setSession(null)
      setAuthStatus('signedOut')
      return
    }
    setSession(nextSession)
    setAuthStatus('checking')
    const { data, error } = await supabase.from('user_roles')
      .select('role').eq('user_id', nextSession.user.id).maybeSingle()
    if (error) {
      setNotice('The owner role could not be checked. Confirm the migration is installed and that this account is assigned the owner role.')
      setAuthStatus('denied')
      return
    }
    if (data?.role !== 'owner') {
      await supabase.auth.signOut()
      setNotice('This account does not have the owner role. Ask the project owner to grant access through Supabase SQL.')
      setSession(null)
      setAuthStatus('signedOut')
      return
    }
    setNotice('')
    setAuthStatus('owner')
  }, [])

  useEffect(() => {
    if (!isSupabaseConfigured) return undefined
    let active = true
    const resolve = async nextSession => { if (active) await resolveOwner(nextSession) }
    const { data: listener } = supabase.auth.onAuthStateChange((event, nextSession) => {
      if (event === 'PASSWORD_RECOVERY') {
        setRecoveryMode(true)
        setSession(nextSession)
        setAuthStatus('signedOut')
        setNotice('')
        return
      }
      resolve(nextSession)
    })
    supabase.auth.getSession().then(({ data, error }) => {
      if (!active) return
      if (error) {
        setNotice('Unable to restore the owner session. Please sign in again.')
        setAuthStatus('signedOut')
      } else {
        resolve(data.session)
      }
    })
    return () => { active = false; listener.subscription.unsubscribe() }
  }, [resolveOwner])

  const refreshDashboard = useCallback(async () => {
    if (!supabase) return
    setBusy(true)
    try {
      const [productResult, collectionResult, campaignResult] = await Promise.all([
        supabase.from('products').select('*, product_images(id, storage_path, alt_text, position)').order('created_at', { ascending: false }),
        supabase.from('collections').select('*').order('title'),
        supabase.from('campaigns').select('*').order('created_at', { ascending: false }),
      ])
      const failure = productResult.error || collectionResult.error || campaignResult.error
      if (failure) throw failure
      const productRows = await Promise.all((productResult.data || []).map(async row => {
        const gallery = await Promise.all((row.product_images || []).slice().sort((a, b) => a.position - b.position).map(async image => ({
          ...image,
          url: await signedImage(image.storage_path),
        })))
        const coverUrl = await signedImage(row.cover_image_path)
        return { ...row, gallery, cover_url: coverUrl || gallery[0]?.url || '' }
      }))
      const campaignRows = await Promise.all((campaignResult.data || []).map(async row => ({ ...row, image_url: await signedImage(row.image_path) })))
      setProducts(productRows)
      setCollections(collectionResult.data || [])
      setCampaigns(campaignRows)
    } catch (error) {
      setNotice(error?.message || 'Could not load owner data. Check your Supabase migration and connection.')
    } finally {
      setBusy(false)
    }
  }, [])

  useEffect(() => { if (authStatus === 'owner') refreshDashboard() }, [authStatus, refreshDashboard])

  async function signIn(event) {
    event.preventDefault()
    setBusy(true)
    setNotice('')
    const { data, error } = await supabase.auth.signInWithPassword({ email: email.trim(), password })
    setBusy(false)
    setPassword('')
    if (error) {
      setNotice('Sign-in failed. Check the email and password for the owner account.')
      return
    }
    await resolveOwner(data.session)
  }

  async function requestPasswordReset(event) {
    event.preventDefault()
    if (!email.trim()) return setNotice('Enter your owner account email first.')
    setBusy(true)
    setNotice('')
    const { error } = await supabase.auth.resetPasswordForEmail(email.trim(), {
      redirectTo: window.location.origin + '/owner',
    })
    setBusy(false)
    if (error) return setNotice(error.message)
    setNotice('Password reset email sent. Open the newest email and follow its link.')
  }

  async function saveNewPassword(event) {
    event.preventDefault()
    if (newPassword.length < 8) return setNotice('Use a password with at least 8 characters.')
    if (newPassword !== confirmPassword) return setNotice('The passwords do not match.')
    setBusy(true)
    setNotice('')
    const { error } = await supabase.auth.updateUser({ password: newPassword })
    setBusy(false)
    if (error) return setNotice(error.message)
    setRecoveryMode(false)
    setNewPassword('')
    setConfirmPassword('')
    setPassword('')
    const { data } = await supabase.auth.getSession()
    await resolveOwner(data.session)
  }

  async function signOut() {
    setBusy(true)
    const { error } = await supabase.auth.signOut()
    setBusy(false)
    setSession(null)
    setAuthStatus('signedOut')
    setNotice(error ? 'Signed out locally; the server could not confirm session revocation.' : 'You are signed out.')
  }

  function editProduct(product) {
    setProductForm({ ...product, sizes_text: (product.sizes || []).join(', ') })
    setSection('products')
    setNotice('')
  }

  async function saveProduct(event) {
    event.preventDefault()
    const payload = {
      slug: productForm.slug.trim().toLowerCase(),
      name: productForm.name.trim(),
      category: productForm.category.trim(),
      gender: productForm.gender,
      price: Math.round(Number(productForm.price)),
      description: productForm.description.trim(),
      color: productForm.color.trim(),
      sizes: productForm.sizes_text.split(',').map(value => value.trim()).filter(Boolean),
      collection_id: productForm.collection_id || null,
      is_available: Boolean(productForm.is_available),
      is_featured: Boolean(productForm.is_featured),
      is_published: Boolean(productForm.is_published),
      cover_image_path: productForm.cover_image_path || null,
    }
    if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(payload.slug)) return setNotice('Use a lowercase product URL made of letters, numbers and hyphens.')
    if (!Number.isInteger(payload.price) || payload.price < 1) return setNotice('Enter a price greater than zero in naira.')
    if (!payload.sizes.length) return setNotice('Add at least one available size.')
    setBusy(true)
    setNotice('')
    const query = productForm.id
      ? supabase.from('products').update(payload).eq('id', productForm.id).select().single()
      : supabase.from('products').insert(payload).select().single()
    const { data, error } = await query
    setBusy(false)
    if (error) return setNotice(error.message)
    setProductForm(form => ({ ...form, id: data.id, cover_image_path: data.cover_image_path || '' }))
    setNotice('Product saved. It appears on the storefront only when published; availability is controlled separately.')
    await refreshDashboard()
  }

  async function deleteProduct(product) {
    if (!window.confirm('Permanently delete “' + product.name + '” and its uploaded images? This cannot be undone.')) return
    setBusy(true)
    setNotice('')
    const paths = (product.gallery || []).map(image => image.storage_path).filter(Boolean)
    if (product.cover_image_path && !paths.includes(product.cover_image_path)) paths.push(product.cover_image_path)
    if (paths.length) {
      const { error: storageError } = await supabase.storage.from('product-images').remove(paths)
      if (storageError) { setBusy(false); return setNotice(storageError.message) }
    }
    const { error } = await supabase.from('products').delete().eq('id', product.id)
    setBusy(false)
    if (error) return setNotice(error.message)
    setProductForm(blankProduct())
    setNotice('Product and its images were deleted.')
    await refreshDashboard()
  }

  async function uploadProductImages(event) {
    const files = Array.from(event.target.files || [])
    event.target.value = ''
    if (!productForm.id) return setNotice('Save this product first, then upload its gallery images.')
    if (!files.length) return
    setBusy(true)
    setNotice('')
    try {
      let nextPosition = (productForm.gallery || []).length
      for (const file of files) {
        if (!['image/jpeg', 'image/png', 'image/webp', 'image/avif'].includes(file.type) || file.size > 8 * 1024 * 1024) {
          throw new Error('Use JPG, PNG, WebP or AVIF images up to 8 MB each.')
        }
        const path = 'products/' + productForm.id + '/' + crypto.randomUUID() + '-' + safeFileName(file.name)
        const { error: uploadError } = await supabase.storage.from('product-images').upload(path, file, { contentType: file.type, upsert: false })
        if (uploadError) throw uploadError
        const { error: rowError } = await supabase.from('product_images').insert({ product_id: productForm.id, storage_path: path, alt_text: productForm.name, position: nextPosition })
        if (rowError) {
          await supabase.storage.from('product-images').remove([path])
          throw rowError
        }
        if (!productForm.cover_image_path) {
          const { error: coverError } = await supabase.from('products').update({ cover_image_path: path }).eq('id', productForm.id)
          if (coverError) throw coverError
          setProductForm(form => ({ ...form, cover_image_path: path }))
        }
        nextPosition += 1
      }
      setNotice('Product gallery updated.')
      await refreshDashboard()
    } catch (error) {
      setNotice(error?.message || 'Image upload failed.')
    } finally {
      setBusy(false)
    }
  }

  async function removeProductImage(image) {
    if (!window.confirm('Remove this image from the product gallery?')) return
    setBusy(true)
    const { error: storageError } = await supabase.storage.from('product-images').remove([image.storage_path])
    if (storageError) { setBusy(false); return setNotice(storageError.message) }
    const { error } = await supabase.from('product_images').delete().eq('id', image.id)
    if (error) { setBusy(false); return setNotice(error.message) }
    if (productForm.cover_image_path === image.storage_path) {
      const nextCover = (productForm.gallery || []).find(item => item.id !== image.id)?.storage_path || null
      const { error: coverError } = await supabase.from('products').update({ cover_image_path: nextCover }).eq('id', productForm.id)
      if (coverError) { setBusy(false); return setNotice(coverError.message) }
      setProductForm(form => ({ ...form, cover_image_path: nextCover || '' }))
    }
    setNotice('Gallery image removed.')
    setBusy(false)
    await refreshDashboard()
  }

  function editCollection(collection) { setCollectionForm(collection); setSection('collections') }
  async function saveCollection(event) {
    event.preventDefault()
    const payload = { slug: collectionForm.slug.trim().toLowerCase(), title: collectionForm.title.trim(), gender: collectionForm.gender, description: collectionForm.description.trim(), is_published: Boolean(collectionForm.is_published) }
    if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(payload.slug)) return setNotice('Use a lowercase collection URL made of letters, numbers and hyphens.')
    setBusy(true)
    const query = collectionForm.id
      ? supabase.from('collections').update(payload).eq('id', collectionForm.id)
      : supabase.from('collections').insert(payload)
    const { error } = await query
    setBusy(false)
    if (error) return setNotice(error.message)
    setCollectionForm(blankCollection())
    setNotice('Collection saved.')
    await refreshDashboard()
  }
  async function deleteCollection(collection) {
    if (!window.confirm('Delete the collection “' + collection.title + '”? Products linked to it will remain and become unassigned.')) return
    const { error } = await supabase.from('collections').delete().eq('id', collection.id)
    if (error) return setNotice(error.message)
    setCollectionForm(blankCollection())
    setNotice('Collection deleted.')
    await refreshDashboard()
  }

  function editCampaign(campaign) {
    setCampaignForm({ ...campaign, starts_at: dateFieldValue(campaign.starts_at), ends_at: dateFieldValue(campaign.ends_at) })
    setSection('campaigns')
  }
  async function saveCampaign(event) {
    event.preventDefault()
    const payload = {
      title: campaignForm.title.trim(), body: campaignForm.body.trim(), href: campaignForm.href.trim() || null,
      image_path: campaignForm.image_path || null, is_active: Boolean(campaignForm.is_active),
      starts_at: campaignForm.starts_at ? new Date(campaignForm.starts_at).toISOString() : null,
      ends_at: campaignForm.ends_at ? new Date(campaignForm.ends_at).toISOString() : null,
    }
    if (payload.href && !payload.href.startsWith('/') && !/^https:\/\//i.test(payload.href)) return setNotice('Campaign links must use https:// or start with /.')
    setBusy(true)
    const query = campaignForm.id
      ? supabase.from('campaigns').update(payload).eq('id', campaignForm.id).select().single()
      : supabase.from('campaigns').insert(payload).select().single()
    const { data, error } = await query
    setBusy(false)
    if (error) return setNotice(error.message)
    setCampaignForm(form => ({ ...form, id: data.id, image_path: data.image_path || '' }))
    setNotice('Campaign saved. It is shown only while active and within its optional schedule.')
    await refreshDashboard()
  }
  async function uploadCampaignImage(event) {
    const file = event.target.files?.[0]
    event.target.value = ''
    if (!file) return
    if (!campaignForm.id) return setNotice('Save the campaign first, then upload its image.')
    if (!['image/jpeg', 'image/png', 'image/webp', 'image/avif'].includes(file.type) || file.size > 8 * 1024 * 1024) return setNotice('Use a JPG, PNG, WebP or AVIF image up to 8 MB.')
    setBusy(true)
    const path = 'campaigns/' + campaignForm.id + '/' + crypto.randomUUID() + '-' + safeFileName(file.name)
    const { error: uploadError } = await supabase.storage.from('product-images').upload(path, file, { contentType: file.type, upsert: false })
    if (uploadError) { setBusy(false); return setNotice(uploadError.message) }
    const { error } = await supabase.from('campaigns').update({ image_path: path }).eq('id', campaignForm.id)
    if (error) {
      await supabase.storage.from('product-images').remove([path])
      setBusy(false)
      return setNotice(error.message)
    }
    setCampaignForm(form => ({ ...form, image_path: path }))
    setBusy(false)
    setNotice('Campaign image uploaded.')
    await refreshDashboard()
  }
  async function deleteCampaign(campaign) {
    if (!window.confirm('Delete the campaign “' + campaign.title + '”?')) return
    setBusy(true)
    if (campaign.image_path) {
      const { error: imageError } = await supabase.storage.from('product-images').remove([campaign.image_path])
      if (imageError) { setBusy(false); return setNotice(imageError.message) }
    }
    const { error } = await supabase.from('campaigns').delete().eq('id', campaign.id)
    setBusy(false)
    if (error) return setNotice(error.message)
    setCampaignForm(blankCampaign())
    setNotice('Campaign deleted.')
    await refreshDashboard()
  }

  if (!isSupabaseConfigured) return <main className="owner-shell"><div className="owner-top"><Link to="/" className="owner-brand">m<span>X</span> sZn <small>OWNER AREA</small></Link></div><section className="owner-setup"><p className="eyebrow">PRIVATE OWNER DASHBOARD</p><h1>Connect the store database</h1><p>{supabaseSetupMessage}</p><ol><li>Create a Supabase project.</li><li>Copy <code>.env.example</code> to <code>.env.local</code> and add the project URL and anon key.</li><li>Run the SQL migration in <code>supabase/migrations</code>.</li><li>Create the owner account in Supabase Auth and grant its owner role as documented in the README.</li></ol><Link to="/" className="button button-dark">RETURN TO STOREFRONT</Link></section></main>

  if (recoveryMode) return <main className="owner-shell"><div className="owner-top"><Link to="/" className="owner-brand">m<span>X</span> sZn <small>OWNER AREA</small></Link></div><form className="owner-login" onSubmit={saveNewPassword}><p className="eyebrow">PRIVATE OWNER DASHBOARD</p><h1>Choose a new password</h1><p>Enter and confirm your new owner account password.</p>{notice && <p className="owner-notice" role="status">{notice}</p>}<label>New password<input type="password" autoComplete="new-password" minLength={8} required value={newPassword} onChange={event => setNewPassword(event.target.value)} /></label><label>Confirm new password<input type="password" autoComplete="new-password" minLength={8} required value={confirmPassword} onChange={event => setConfirmPassword(event.target.value)} /></label><button className="button button-dark" disabled={busy}>{busy ? 'SAVING…' : 'SAVE NEW PASSWORD'}</button></form></main>

  if (authStatus === 'checking') return <main className="owner-shell"><p className="owner-loading">Checking owner access…</p></main>
  if (authStatus === 'denied') return <main className="owner-shell"><section className="owner-setup"><h1>Owner access could not be verified</h1><p role="alert">{notice}</p><button className="button button-dark" onClick={signOut}>Sign out</button></section></main>
  if (!session || authStatus !== 'owner') return forgotMode
    ? <main className="owner-shell"><div className="owner-top"><Link to="/" className="owner-brand">m<span>X</span> sZn <small>OWNER AREA</small></Link></div><form className="owner-login" onSubmit={requestPasswordReset}><p className="eyebrow">PRIVATE OWNER DASHBOARD</p><h1>Reset password</h1><p>Enter your owner account email. We'll send you a secure reset link.</p>{notice && <p className="owner-notice" role="status">{notice}</p>}<label>Email<input type="email" autoComplete="username" required value={email} onChange={event => setEmail(event.target.value)} /></label><button className="button button-dark" disabled={busy}>{busy ? 'SENDING…' : 'SEND RESET LINK'}</button><button type="button" className="owner-back" onClick={() => { setForgotMode(false); setNotice('') }}>Back to sign in</button></form></main>
    : <main className="owner-shell"><div className="owner-top"><Link to="/" className="owner-brand">m<span>X</span> sZn <small>OWNER AREA</small></Link></div><form className="owner-login" onSubmit={signIn}><p className="eyebrow">PRIVATE OWNER DASHBOARD</p><h1>Sign in</h1><p>Owner access is verified by Supabase and database Row Level Security.</p>{notice && <p className="owner-notice" role="status">{notice}</p>}<label>Email<input type="email" autoComplete="username" required value={email} onChange={event => setEmail(event.target.value)} /></label><label>Password<input type="password" autoComplete="current-password" required value={password} onChange={event => setPassword(event.target.value)} /></label><button className="button button-dark" disabled={busy}>{busy ? 'CHECKING…' : 'SIGN IN'}</button><button type="button" className="owner-back" onClick={() => { setForgotMode(true); setNotice('') }}>Forgot password?</button><Link to="/" className="owner-back">Return to storefront</Link></form></main>

  return <main className="owner-shell"><header className="owner-header"><Link to="/" className="owner-brand">m<span>X</span> sZn <small>OWNER AREA</small></Link><div><span>{session.user.email}</span><button className="owner-signout" disabled={busy} onClick={signOut}>Sign out</button></div></header><div className="owner-layout"><aside className="owner-nav" aria-label="Owner dashboard"><p className="eyebrow">STORE MANAGEMENT</p>{['overview', 'products', 'collections', 'campaigns'].map(item => <button key={item} className={section === item ? 'owner-nav-active' : ''} onClick={() => setSection(item)}>{item[0].toUpperCase() + item.slice(1)}</button>)}</aside><section className="owner-content"><div className="owner-title-row"><div><p className="eyebrow">mX sZn / OWNER</p><h1>{section === 'overview' ? 'Store overview' : section[0].toUpperCase() + section.slice(1)}</h1></div><button className="owner-refresh" disabled={busy} onClick={refreshDashboard}>{busy ? 'Working…' : 'Refresh data'}</button></div>{notice && <p className="owner-notice" role="status">{notice}</p>}
    {section === 'overview' && <><div className="owner-stats"><article><span>PRODUCTS</span><strong>{products.length}</strong></article><article><span>PUBLISHED</span><strong>{products.filter(item => item.is_published).length}</strong></article><article><span>AVAILABLE TO ORDER</span><strong>{products.filter(item => item.is_available).length}</strong></article><article><span>CAMPAIGNS</span><strong>{campaigns.length}</strong></article></div><div className="owner-panel"><h2>Store readiness</h2><p>Draft products stay private. Publishing controls catalogue visibility; availability controls whether a visitor can add a piece to their bag. WhatsApp sends an order request only and processes no payment.</p><p>For the first owner account, follow the one-time SQL step in the README. No public sign-up is enabled.</p><button className="button button-dark" onClick={() => setSection('products')}>MANAGE PRODUCTS</button></div></>}
    {section === 'products' && <div className="owner-columns"><div className="owner-list-panel"><div className="owner-subhead"><h2>Products</h2><button className="button button-dark" onClick={() => { setProductForm(blankProduct()); setNotice('') }}>NEW PRODUCT</button></div>{products.length === 0 && <p className="owner-muted">No products yet. Create the first product on the right.</p>}{products.map(product => <article className="owner-list-row" key={product.id}>{product.cover_url ? <img src={product.cover_url} alt="" /> : <div className="owner-image-fallback">m<span>X</span> sZn</div>}<div><strong>{product.name}</strong><p>{product.gender} · {product.category} · {money(product.price)}</p><small>{product.is_published ? 'Published' : 'Draft'} · {product.is_available ? 'Available' : 'Unavailable'}</small></div><button onClick={() => editProduct(product)}>Edit</button><button className="owner-danger" onClick={() => deleteProduct(product)}>Delete</button></article>)}</div><form className="owner-form" onSubmit={saveProduct}><h2>{productForm.id ? 'Edit product' : 'Create product'}</h2><p className="owner-muted">Prices are in Nigerian naira. Draft content is private until published.</p><label>Product name<input required maxLength="160" value={productForm.name} onChange={event => setProductForm({ ...productForm, name: event.target.value })} /></label><label>Product URL<input required pattern="[a-z0-9]+(-[a-z0-9]+)*" value={productForm.slug} onChange={event => setProductForm({ ...productForm, slug: event.target.value })} placeholder="essential-tee" /></label><div className="owner-fields"><label>Collection<select value={productForm.collection_id || ''} onChange={event => setProductForm({ ...productForm, collection_id: event.target.value })}><option value="">Unassigned</option>{collections.map(item => <option key={item.id} value={item.id}>{item.title}</option>)}</select></label><label>Category<input required value={productForm.category} onChange={event => setProductForm({ ...productForm, category: event.target.value })} placeholder="T-Shirts" /></label></div><div className="owner-fields"><label>Audience<select value={productForm.gender} onChange={event => setProductForm({ ...productForm, gender: event.target.value })}><option value="men">Men</option><option value="women">Women</option></select></label><label>Price (₦)<input type="number" min="1" step="1" required value={productForm.price} onChange={event => setProductForm({ ...productForm, price: event.target.value })} /></label></div><label>Description<textarea rows="4" maxLength="2000" value={productForm.description} onChange={event => setProductForm({ ...productForm, description: event.target.value })} /></label><div className="owner-fields"><label>Colour<input value={productForm.color} onChange={event => setProductForm({ ...productForm, color: event.target.value })} /></label><label>Sizes, separated by commas<input required value={productForm.sizes_text} onChange={event => setProductForm({ ...productForm, sizes_text: event.target.value })} placeholder="S, M, L, XL" /></label></div><div className="owner-checks"><label><input type="checkbox" checked={productForm.is_available} onChange={event => setProductForm({ ...productForm, is_available: event.target.checked })} /> Available to order</label><label><input type="checkbox" checked={productForm.is_featured} onChange={event => setProductForm({ ...productForm, is_featured: event.target.checked })} /> Featured</label><label><input type="checkbox" checked={productForm.is_published} onChange={event => setProductForm({ ...productForm, is_published: event.target.checked })} /> Published on storefront</label></div><button className="button button-dark" disabled={busy}>{busy ? 'SAVING…' : 'SAVE PRODUCT'}</button>{productForm.id && <><label className="owner-upload">Upload gallery images<input type="file" accept="image/jpeg,image/png,image/webp,image/avif" multiple onChange={uploadProductImages} /></label><div className="owner-gallery">{(productForm.gallery || []).map(image => <figure key={image.id}>{image.url ? <img src={image.url} alt={image.alt_text || productForm.name} /> : <div className="owner-image-fallback">Image unavailable</div>}<button type="button" className="owner-danger" onClick={() => removeProductImage(image)}>Remove</button></figure>)}</div></>}<div className="owner-preview"><p className="eyebrow">LIVE DRAFT PREVIEW</p>{productForm.cover_image_path && <p>Uploaded image: {productForm.cover_image_path.split('/').pop()}</p>}<h3>{productForm.name || 'Product name'}</h3><p>{productForm.gender} · {productForm.category || 'Category'} · {productForm.color || 'Colour'}</p><strong>{money(productForm.price)}</strong><p>{productForm.description || 'Product description preview.'}</p><small>Sizes: {productForm.sizes_text || 'Add sizes'}</small></div></form></div>}
    {section === 'collections' && <div className="owner-columns"><div className="owner-list-panel"><div className="owner-subhead"><h2>Collections</h2><button className="button button-dark" onClick={() => setCollectionForm(blankCollection())}>NEW COLLECTION</button></div>{collections.length === 0 && <p className="owner-muted">No collections yet.</p>}{collections.map(item => <article className="owner-list-row" key={item.id}><div className="owner-image-fallback">X</div><div><strong>{item.title}</strong><p>{item.gender || 'all'} · {item.slug}</p><small>{item.is_published ? 'Published' : 'Draft'}</small></div><button onClick={() => editCollection(item)}>Edit</button><button className="owner-danger" onClick={() => deleteCollection(item)}>Delete</button></article>)}</div><form className="owner-form" onSubmit={saveCollection}><h2>{collectionForm.id ? 'Edit collection' : 'Create collection'}</h2><label>Collection title<input required maxLength="120" value={collectionForm.title} onChange={event => setCollectionForm({ ...collectionForm, title: event.target.value })} /></label><label>URL<input required pattern="[a-z0-9]+(-[a-z0-9]+)*" value={collectionForm.slug} onChange={event => setCollectionForm({ ...collectionForm, slug: event.target.value })} placeholder="new-season" /></label><label>Audience<select value={collectionForm.gender || 'all'} onChange={event => setCollectionForm({ ...collectionForm, gender: event.target.value })}><option value="all">All</option><option value="men">Men</option><option value="women">Women</option></select></label><label>Description<textarea rows="4" value={collectionForm.description} onChange={event => setCollectionForm({ ...collectionForm, description: event.target.value })} /></label><label className="owner-check"><input type="checkbox" checked={collectionForm.is_published} onChange={event => setCollectionForm({ ...collectionForm, is_published: event.target.checked })} /> Published</label><button className="button button-dark" disabled={busy}>SAVE COLLECTION</button><p className="owner-muted">Products can be assigned to a collection from the product editor.</p></form></div>}
    {section === 'campaigns' && <div className="owner-columns"><div className="owner-list-panel"><div className="owner-subhead"><h2>Campaigns</h2><button className="button button-dark" onClick={() => setCampaignForm(blankCampaign())}>NEW CAMPAIGN</button></div>{campaigns.length === 0 && <p className="owner-muted">No campaigns yet.</p>}{campaigns.map(item => <article className="owner-list-row" key={item.id}>{item.image_url ? <img src={item.image_url} alt="" /> : <div className="owner-image-fallback">X</div>}<div><strong>{item.title}</strong><p>{item.is_active ? 'Active' : 'Inactive'}{item.href ? ' · ' + item.href : ''}</p></div><button onClick={() => editCampaign(item)}>Edit</button><button className="owner-danger" onClick={() => deleteCampaign(item)}>Delete</button></article>)}</div><form className="owner-form" onSubmit={saveCampaign}><h2>{campaignForm.id ? 'Edit campaign' : 'Create campaign'}</h2><label>Campaign title<input required maxLength="160" value={campaignForm.title} onChange={event => setCampaignForm({ ...campaignForm, title: event.target.value })} /></label><label>Message<textarea rows="4" value={campaignForm.body} onChange={event => setCampaignForm({ ...campaignForm, body: event.target.value })} /></label><label>Link (optional)<input value={campaignForm.href || ''} onChange={event => setCampaignForm({ ...campaignForm, href: event.target.value })} placeholder="/collections/all" /></label><label>Starts at (optional)<input type="datetime-local" value={campaignForm.starts_at || ''} onChange={event => setCampaignForm({ ...campaignForm, starts_at: event.target.value })} /></label><label>Ends at (optional)<input type="datetime-local" value={campaignForm.ends_at || ''} onChange={event => setCampaignForm({ ...campaignForm, ends_at: event.target.value })} /></label><label className="owner-check"><input type="checkbox" checked={campaignForm.is_active} onChange={event => setCampaignForm({ ...campaignForm, is_active: event.target.checked })} /> Active during schedule</label><button className="button button-dark" disabled={busy}>SAVE CAMPAIGN</button>{campaignForm.id && <label className="owner-upload">Upload campaign image<input type="file" accept="image/jpeg,image/png,image/webp,image/avif" onChange={uploadCampaignImage} /></label>}{campaignForm.image_url && <img className="owner-campaign-preview" src={campaignForm.image_url} alt="Campaign preview" />}</form></div>}
  </section></div></main>
}
