import { useCallback, useEffect, useMemo, useState } from 'react'
import { Outlet, useLocation, useNavigate } from 'react-router-dom'
import '../../App.css'
import Icon from '../ui/Icon'
import { ProductDialog, SaleDialog } from '../ui/Dialogs'
import Sidebar from './Sidebar'
import { useAuth } from '../../context/useAuth'
import { createSale, deleteProduct, insertProduct, loadStore, updateProduct } from '../../lib/store'

export default function StoreLayout() {
  const { user, logout } = useAuth()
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
  const page = location.pathname.slice(1)

  function setPage(nextPage) {
    navigate(`/${nextPage}`)
  }

  const refreshStore = useCallback(async () => {
    setDataLoading(true)
    setDataError('')
    try {
      const store = await loadStore()
      setProducts(store.products)
      setSales(store.sales)
    } catch (error) {
      setDataError(`โหลดข้อมูลจาก Supabase ไม่สำเร็จ: ${error.message}`)
    } finally {
      setDataLoading(false)
    }
  }, [])

  useEffect(() => {
    refreshStore()
  }, [refreshStore])

  useEffect(() => {
    if (!notice) return undefined
    const timeout = window.setTimeout(() => setNotice(''), 3500)
    return () => window.clearTimeout(timeout)
  }, [notice])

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
    inventory: 'สินค้าและสต็อก',
    sales: 'บันทึกการขาย',
    history: 'ประวัติการขาย',
  }[page]

  async function saveProduct(product) {
    const duplicate = products.some(
      (item) => item.id.toLowerCase() === product.id.toLowerCase() && item.id !== product.originalId,
    )
    if (duplicate) {
      showNotice('รหัสสินค้านี้มีอยู่แล้ว กรุณาใช้รหัสอื่น', 'error')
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
      showNotice(product.originalId ? 'บันทึกการแก้ไขสินค้าแล้ว' : 'เพิ่มสินค้าเรียบร้อยแล้ว')
      return true
    } catch (error) {
      showNotice(`บันทึกสินค้าไม่สำเร็จ: ${error.message}`, 'error')
      return false
    } finally {
      setIsSaving(false)
    }
  }

  async function removeProduct(product) {
    if (!window.confirm(`ต้องการลบสินค้า "${product.name}" หรือไม่?`)) return

    setIsSaving(true)
    try {
      await deleteProduct(product)
      setProducts((current) => current.filter((item) => item.dbId !== product.dbId))
      setCart((current) => current.filter((item) => item.dbId !== product.dbId))
      showNotice('ลบสินค้าเรียบร้อยแล้ว')
    } catch (error) {
      showNotice(`ลบสินค้าไม่สำเร็จ: ${error.message}`, 'error')
    } finally {
      setIsSaving(false)
    }
  }

  function addToCart() {
    const product = products.find((item) => item.id === saleProductId)
    const quantity = Number(saleQuantity)
    if (!product || !Number.isInteger(quantity) || quantity < 1) {
      showNotice('กรุณาเลือกสินค้าและระบุจำนวนให้ถูกต้อง', 'error')
      return
    }
    const existing = cart.find((item) => item.productId === product.id)
    const nextQuantity = (existing?.quantity || 0) + quantity
    if (nextQuantity > product.stock) {
      showNotice(`สินค้า "${product.name}" มีในสต็อกเพียง ${product.stock} ชิ้น`, 'error')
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
    showNotice(`เพิ่ม ${product.name} ลงในบิลแล้ว`)
  }

  async function confirmSale() {
    if (!cart.length) {
      showNotice('กรุณาเพิ่มสินค้าในบิลก่อนยืนยันการขาย', 'error')
      return
    }

    const outOfStock = cart.find((item) => {
      const product = products.find((entry) => entry.id === item.productId)
      return !product || product.stock < item.quantity
    })
    if (outOfStock) {
      showNotice(`สต็อกสินค้า "${outOfStock.name}" ไม่เพียงพอ กรุณาตรวจสอบอีกครั้ง`, 'error')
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
      showNotice(`บันทึกการขาย ${sale.id} เรียบร้อยแล้ว`)
      await refreshStore()
    } catch (error) {
      showNotice(`บันทึกการขายไม่สำเร็จ: ${error.message}`, 'error')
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
    <div className="app-shell">
      <Sidebar
        user={user}
        lowStockCount={lowStockProducts.length}
        onNavigate={() => setSearch('')}
        onLogout={async () => {
          const error = await logout()
          if (error) showNotice(`ออกจากระบบไม่สำเร็จ: ${error}`, 'error')
        }}
      />

      <main className="main-area">
        <header className="topbar">
          <div className="breadcrumb">
            <span>ร้านค้าของฉัน</span>
            <Icon name="chevron" size={15} />
            <strong>{currentPage}</strong>
          </div>
          <div className="topbar-right">
            <span className="today-date">
              {new Intl.DateTimeFormat('th-TH', {
                dateStyle: 'full',
              }).format(new Date())}
            </span>
            <div className="topbar-avatar">
              {user.email?.slice(0, 1).toUpperCase() || 'U'}
            </div>
          </div>
        </header>

        <div className="page-content">
          {dataLoading ? (
            <div className="load-status" role="status">
              <span className="loading-spinner" />
              กำลังโหลดข้อมูลร้านค้าจาก Supabase...
            </div>
          ) : dataError ? (
            <section className="database-error" role="alert">
              <span className="empty-icon"><Icon name="alert" /></span>
              <h1>เชื่อมต่อฐานข้อมูลไม่สำเร็จ</h1>
              <p>{dataError}</p>
              <button className="button button-primary" onClick={refreshStore}>
                ลองอีกครั้ง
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
          <button aria-label="ปิดข้อความ" onClick={() => setNotice('')}>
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
    </div>
  )
}
