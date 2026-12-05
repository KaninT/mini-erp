import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { Outlet, useLocation, useNavigate } from 'react-router-dom'
import '../../App.css'
import Icon from '../ui/Icon'
import { ProductDialog, ProfileDialog, SaleDialog } from '../ui/Dialogs'
import LanguageSwitch from '../ui/LanguageSwitch'
import Sidebar from './Sidebar'
import { useAuth } from '../../context/useAuth'
import { useLanguage } from '../../context/useLanguage'
import { createSale, deleteProduct, insertProduct, loadStore, updateProduct } from '../../lib/store'

export default function StoreLayout({ preview = false }) {
  const { user, logout, updateProfile } = useAuth()
  const { language, t } = useLanguage()
  const location = useLocation()
  const navigate = useNavigate()
  const [products, setProducts] = useState([])
  const [sales, setSales] = useState([])
  const [dataLoading, setDataLoading] = useState(true)
  const [dataError, setDataError] = useState('')
  const [isSaving, setIsSaving] = useState(false)
  const [search, setSearch] = useState('')
  const [productDialog, setProductDialog] = useState(null)
  const [selectedSale, setSelectedSale] = useState(null)
  const [saleProductId, setSaleProductId] = useState('')
  const [saleQuantity, setSaleQuantity] = useState(1)
  const [cart, setCart] = useState([])
  const [notice, setNotice] = useState('')
  const [noticeTone, setNoticeTone] = useState('success')
  const [sidebarHidden, setSidebarHidden] = useState(false)
  const [userMenuOpen, setUserMenuOpen] = useState(false)
  const [profileDialogOpen, setProfileDialogOpen] = useState(false)
  const [profileSaving, setProfileSaving] = useState(false)
  const userMenuRef = useRef(null)
  const page = location.pathname.slice(1)
  const previewMode = preview && !user
  const activeUser = user || (previewMode
    ? { display_name: 'Dashboard preview', username: 'preview', email: '' }
    : null)

  function setPage(nextPage) {
    navigate(`/${nextPage}`)
  }

  async function saveProfile(displayName) {
    setProfileSaving(true)
    const error = await updateProfile(displayName)
    setProfileSaving(false)
    if (!error) {
      setProfileDialogOpen(false)
      showNotice(t('ข้อมูลผู้ใช้ได้รับการบันทึกแล้ว'))
    }
    return error
  }

  const refreshStore = useCallback(async () => {
    setDataLoading(true)
    setDataError('')
    if (previewMode) {
      setProducts([])
      setSales([])
      setDataLoading(false)
      return
    }

    try {
      const store = await loadStore()
      setProducts(store.products)
      setSales(store.sales)
    } catch (error) {
      setDataError(error.message)
    } finally {
      setDataLoading(false)
    }
  }, [previewMode])

  useEffect(() => {
    refreshStore()
  }, [refreshStore])

  useEffect(() => {
    if (!notice) return undefined
    const timeout = window.setTimeout(() => setNotice(''), 3500)
    return () => window.clearTimeout(timeout)
  }, [notice])

  useEffect(() => {
    if (!userMenuOpen) return undefined
    function handlePointerDown(event) {
      if (!userMenuRef.current?.contains(event.target)) setUserMenuOpen(false)
    }
    function handleKeyDown(event) {
      if (event.key === 'Escape') setUserMenuOpen(false)
    }
    document.addEventListener('pointerdown', handlePointerDown)
    document.addEventListener('keydown', handleKeyDown)
    return () => {
      document.removeEventListener('pointerdown', handlePointerDown)
      document.removeEventListener('keydown', handleKeyDown)
    }
  }, [userMenuOpen])

  function showNotice(message, tone = 'success') {
    setNoticeTone(tone)
    setNotice(message)
  }

  const lowStockProducts = useMemo(
    () => products.filter((product) => product.stock < 5),
    [products],
  )
  const totalRevenue = useMemo(
    () => sales.reduce((sum, sale) => sum + sale.total, 0),
    [sales],
  )
  const filteredProducts = useMemo(() => {
    const term = search.trim().toLocaleLowerCase('th-TH')
    if (!term) return products
    return products.filter(
      (product) =>
        product.id.toLocaleLowerCase('th-TH').includes(term) ||
        product.name.toLocaleLowerCase('th-TH').includes(term),
    )
  }, [products, search])

  const currentPage = {
    dashboard: 'Dashboard',
    inventory: t('สินค้าและสต็อก'),
    sales: t('บันทึกการขาย'),
    history: t('ประวัติการขาย'),
  }[page]

  async function saveProduct(product) {
    const duplicate = products.some(
      (item) => item.id.toLowerCase() === product.id.toLowerCase() && item.id !== product.originalId,
    )
    if (duplicate) {
      showNotice(t('รหัสสินค้านี้มีอยู่แล้ว กรุณาใช้รหัสอื่น'), 'error')
      return false
    }

    setIsSaving(true)
    try {
      const savedProduct = product.originalDbId
        ? await updateProduct({ ...product, dbId: product.originalDbId })
        : await insertProduct(product)
      setProducts((current) =>
        product.originalDbId
          ? current.map((item) =>
              item.dbId === product.originalDbId ? savedProduct : item,
            )
          : [...current, savedProduct],
      )
      setProductDialog(null)
      showNotice(product.originalId ? t('บันทึกการแก้ไขสินค้าแล้ว') : t('เพิ่มสินค้าเรียบร้อยแล้ว'))
      return true
    } catch (error) {
      showNotice(`${t('บันทึกสินค้าไม่สำเร็จ')}: ${error.message}`, 'error')
      return false
    } finally {
      setIsSaving(false)
    }
  }

  async function removeProduct(product) {
    if (!window.confirm(t('ต้องการลบสินค้า "{name}" หรือไม่?', { name: product.name }))) return

    setIsSaving(true)
    try {
      await deleteProduct(product)
      setProducts((current) => current.filter((item) => item.dbId !== product.dbId))
      setCart((current) => current.filter((item) => item.dbId !== product.dbId))
      showNotice(t('ลบสินค้าเรียบร้อยแล้ว'))
    } catch (error) {
      showNotice(`${t('ลบสินค้าไม่สำเร็จ')}: ${error.message}`, 'error')
    } finally {
      setIsSaving(false)
    }
  }

  function addToCart() {
    const product = products.find((item) => item.id === saleProductId)
    const quantity = Number(saleQuantity)
    if (!product || !Number.isInteger(quantity) || quantity < 1) {
      showNotice(t('กรุณาเลือกสินค้าและระบุจำนวนให้ถูกต้อง'), 'error')
      return
    }
    const existing = cart.find((item) => item.productId === product.id)
    const nextQuantity = (existing?.quantity || 0) + quantity
    if (nextQuantity > product.stock) {
      showNotice(t('สินค้า "{name}" มีในสต็อกเพียง {count} ชิ้น', { name: product.name, count: product.stock }), 'error')
      return
    }

    setCart((current) =>
      existing
        ? current.map((item) =>
            item.productId === product.id
              ? { ...item, quantity: item.quantity + quantity }
              : item,
          )
        : [
            ...current,
            {
              productId: product.id,
              dbId: product.dbId,
              name: product.name,
              price: product.price,
              quantity,
            },
          ],
    )
    setSaleQuantity(1)
    showNotice(t('เพิ่ม {name} ลงในบิลแล้ว', { name: product.name }))
  }

  async function confirmSale() {
    if (!cart.length) {
      showNotice(t('กรุณาเพิ่มสินค้าในบิลก่อนยืนยันการขาย'), 'error')
      return
    }

    const outOfStock = cart.find((item) => {
      const product = products.find((entry) => entry.id === item.productId)
      return !product || product.stock < item.quantity
    })
    if (outOfStock) {
      showNotice(t('สต็อกสินค้า "{name}" ไม่เพียงพอ กรุณาตรวจสอบอีกครั้ง', { name: outOfStock.name }), 'error')
      return
    }

    const receiptNumber = `BILL-${Date.now()}-${Math.random().toString(36).slice(2, 7).toUpperCase()}`
    setIsSaving(true)
    try {
      const sale = await createSale(cart, receiptNumber)
      setProducts((current) =>
        current.map((product) => {
          const soldItem = cart.find((item) => item.dbId === product.dbId)
          return soldItem
            ? { ...product, stock: product.stock - soldItem.quantity }
            : product
        }),
      )
      setSales((current) => [sale, ...current])
      setCart([])
      navigate('/history')
      showNotice(t('บันทึกการขาย {id} เรียบร้อยแล้ว', { id: sale.id }))
      await refreshStore()
    } catch (error) {
      showNotice(`${t('บันทึกการขายไม่สำเร็จ')}: ${error.message}`, 'error')
      await refreshStore()
    } finally {
      setIsSaving(false)
    }
  }

  const cartTotal = cart.reduce(
    (sum, item) => sum + item.price * item.quantity,
    0,
  )
  const outletContext = {
    products,
    language,
    t,
    filteredProducts,
    sales,
    lowStockProducts,
    totalRevenue,
    onNavigate: setPage,
    search,
    setSearch,
    setProductDialog,
    removeProduct,
    isSaving,
    cart,
    cartTotal,
    saleProductId,
    saleQuantity,
    setSaleProductId,
    setSaleQuantity,
    addToCart,
    setCart,
    confirmSale,
    setSelectedSale,
  }

  return (
    <div className={`app-shell ${sidebarHidden ? 'sidebar-hidden' : ''}`}>
      <Sidebar
        user={activeUser}
        lowStockCount={lowStockProducts.length}
        onNavigate={() => setSearch('')}
        onToggleSidebar={() => setSidebarHidden(true)}
        onLogout={async () => {
          if (previewMode) {
            navigate('/login')
            return
          }
          const error = await logout()
          if (error) showNotice(`${t('ออกจากระบบไม่สำเร็จ')}: ${error}`, 'error')
        }}
      />

      <main className="main-area">
        <header className="topbar">
          <div className="topbar-left">
            {sidebarHidden && (
              <button
                className="brand-mark brand-toggle"
                type="button"
                aria-label={t('แสดงแถบเมนู')}
                aria-expanded="false"
                onClick={() => setSidebarHidden(false)}
              >
                <Icon name="store" />
              </button>
            )}
            <div className="breadcrumb">
              <span>{t('ร้านค้าของฉัน')}</span>
              <Icon name="chevron" size={15} />
              <strong>{currentPage}</strong>
            </div>
          </div>
          <div className="topbar-right">
            <span className="today-date">
              {new Intl.DateTimeFormat(language === 'en' ? 'en-US' : 'th-TH', {
                dateStyle: 'full',
              }).format(new Date())}
            </span>
            <LanguageSwitch className="topbar-language-switch" />
            {!previewMode && <div className="user-menu-container" ref={userMenuRef}>
              <button
                className="topbar-avatar user-menu-trigger"
                type="button"
                aria-label={t('เมนูผู้ใช้')}
                aria-haspopup="menu"
                aria-expanded={userMenuOpen}
                onClick={() => setUserMenuOpen((open) => !open)}
              >
                <Icon name="user" size={18} />
              </button>
              {userMenuOpen && (
                <div className="user-menu" role="menu">
                  <div className="user-menu-heading">
                    <strong>{user.display_name || user.username}</strong>
                    <span>{user.email || user.username}</span>
                  </div>
                  <button
                    type="button"
                    role="menuitem"
                    onClick={() => {
                      setUserMenuOpen(false)
                      setProfileDialogOpen(true)
                    }}
                  >
                    <Icon name="user" size={16} />
                    {t('ข้อมูลผู้ใช้')}
                  </button>
                  <button
                    type="button"
                    role="menuitem"
                    onClick={async () => {
                      setUserMenuOpen(false)
                      const error = await logout()
                      if (error) showNotice(`${t('ออกจากระบบไม่สำเร็จ')}: ${error}`, 'error')
                    }}
                  >
                    <Icon name="logout" size={16} />
                    {t('ออกจากระบบ')}
                  </button>
                </div>
              )}
            </div>}
          </div>
        </header>

        <div className="page-content">
          {previewMode && (
            <div className="auth-security" role="status">
              {t('โหมดตัวอย่างสำหรับ development: แสดง Dashboard ว่างโดยไม่เข้าถึงข้อมูลร้านค้า')}
            </div>
          )}
          {dataLoading ? (
            <div className="load-status" role="status">
              <span className="loading-spinner" />
              {t('กำลังโหลดข้อมูลร้านค้าจาก Supabase...')}
            </div>
          ) : dataError ? (
            <section className="database-error" role="alert">
              <span className="empty-icon"><Icon name="alert" /></span>
              <h1>{t('เชื่อมต่อฐานข้อมูลไม่สำเร็จ')}</h1>
              <p>{t('โหลดข้อมูลจาก Supabase ไม่สำเร็จ')}: {dataError}</p>
              <button className="button button-primary" onClick={refreshStore}>
                {t('ลองอีกครั้ง')}
              </button>
            </section>
          ) : (
            <Outlet context={outletContext} />
          )}
        </div>
      </main>

      {notice && (
        <div className={`toast ${noticeTone}`} role={noticeTone === 'error' ? 'alert' : 'status'}>
          <span className="toast-check">{noticeTone === 'error' ? '!' : '✓'}</span>
          {notice}
          <button aria-label={t('ปิดข้อความ')} onClick={() => setNotice('')}>
            <Icon name="close" size={16} />
          </button>
        </div>
      )}
      {productDialog && (
        <ProductDialog
          mode={productDialog.mode}
          product={productDialog.product}
          products={products}
          saving={isSaving}
          onClose={() => setProductDialog(null)}
          onSave={saveProduct}
        />
      )}
      {selectedSale && (
        <SaleDialog sale={selectedSale} onClose={() => setSelectedSale(null)} />
      )}
      {profileDialogOpen && (
        <ProfileDialog
      user={activeUser}
          saving={profileSaving}
          onClose={() => setProfileDialogOpen(false)}
          onSave={saveProfile}
        />
      )}
    </div>
  )
}
