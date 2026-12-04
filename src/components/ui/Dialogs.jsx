import { useEffect, useState } from 'react'
import Icon from './Icon'
import { currency, dateTime } from '../../lib/formatters'

function ProductDialog({ mode, product, products, saving, onClose, onSave }) {
  const [id, setId] = useState(
    product?.id ||
      `P${String(
        Math.max(0, ...products.map((item) => Number(item.id.replace(/\D/g, '')) || 0)) + 1,
      ).padStart(3, '0')}`,
  )
  const [name, setName] = useState(product?.name || '')
  const [price, setPrice] = useState(product?.price ?? '')
  const [stock, setStock] = useState(product?.stock ?? '')
  const [error, setError] = useState('')

  function handleSubmit(event) {
    event.preventDefault()
    const numericPrice = Number(price)
    const numericStock = Number(stock)
    if (!id.trim() || !name.trim()) {
      setError('กรุณากรอกรหัสสินค้าและชื่อสินค้า')
      return
    }
    if (price === '' || !Number.isFinite(numericPrice) || numericPrice < 0) {
      setError('กรุณากรอกราคาขายเป็นตัวเลขตั้งแต่ 0 ขึ้นไป')
      return
    }
    if (stock === '' || !Number.isInteger(numericStock) || numericStock < 0) {
      setError('กรุณากรอกจำนวนคงเหลือเป็นจำนวนเต็มตั้งแต่ 0 ขึ้นไป')
      return
    }
    onSave({
      id: id.trim(),
      originalId: product?.id,
      originalDbId: product?.dbId,
      name: name.trim(),
      price: numericPrice,
      stock: numericStock,
    })
  }

  return (
    <Modal onClose={onClose} labelledBy="product-dialog-title">
      <div className="modal-heading">
        <span className="modal-icon"><Icon name={mode === 'edit' ? 'edit' : 'plus'} /></span>
        <div>
          <h2 id="product-dialog-title">{mode === 'edit' ? 'แก้ไขสินค้า' : 'เพิ่มสินค้าใหม่'}</h2>
          <p>กรอกรายละเอียดสินค้าให้ครบถ้วน</p>
        </div>
        <button className="icon-button modal-close" aria-label="ปิดหน้าต่าง" onClick={onClose}>
          <Icon name="close" />
        </button>
      </div>
      <form className="product-form" onSubmit={handleSubmit}>
        <label>
          <span>รหัสสินค้า</span>
          <input value={id} onChange={(event) => setId(event.target.value)} />
        </label>
        <label>
          <span>ชื่อสินค้า</span>
          <input
            autoFocus
            value={name}
            onChange={(event) => setName(event.target.value)}
            placeholder="เช่น กาแฟคั่วบด"
          />
        </label>
        <div className="form-grid">
          <label>
            <span>ราคาขาย (บาท)</span>
            <input
              type="number"
              min="0"
              step="0.01"
              value={price}
              onChange={(event) => setPrice(event.target.value)}
              placeholder="0.00"
            />
          </label>
          <label>
            <span>จำนวนคงเหลือ (ชิ้น)</span>
            <input
              type="number"
              min="0"
              step="1"
              value={stock}
              onChange={(event) => setStock(event.target.value)}
              placeholder="0"
            />
          </label>
        </div>
        {error && <div className="form-error" role="alert">{error}</div>}
        <div className="modal-actions">
          <button type="button" className="button button-quiet" onClick={onClose}>ยกเลิก</button>
          <button type="submit" className="button button-primary" disabled={saving}>
            {saving ? 'กำลังบันทึก...' : 'บันทึกสินค้า'}
          </button>
        </div>
      </form>
    </Modal>
  )
}

function SaleDialog({ sale, onClose }) {
  return (
    <Modal onClose={onClose} labelledBy="sale-dialog-title">
      <div className="modal-heading">
        <span className="modal-icon success-icon"><Icon name="receipt" /></span>
        <div>
          <h2 id="sale-dialog-title">รายละเอียดบิล</h2>
          <p>{sale.id}</p>
        </div>
        <button className="icon-button modal-close" aria-label="ปิดหน้าต่าง" onClick={onClose}>
          <Icon name="close" />
        </button>
      </div>
      <div className="sale-detail-meta">
        <span>วันที่ขาย</span>
        <strong>{dateTime.format(new Date(sale.createdAt))}</strong>
      </div>
      <div className="detail-items">
        {sale.items.map((item) => (
          <div className="detail-item" key={item.productId}>
            <div>
              <strong>{item.name}</strong>
              <span>{currency.format(item.price)} × {item.quantity}</span>
            </div>
            <strong>{currency.format(item.price * item.quantity)}</strong>
          </div>
        ))}
      </div>
      <div className="detail-total">
        <span>ยอดรวมสุทธิ</span>
        <strong>{currency.format(sale.total)}</strong>
      </div>
      <div className="modal-actions">
        <button className="button button-primary full-button" onClick={onClose}>เรียบร้อย</button>
      </div>
    </Modal>
  )
}

function Modal({ children, onClose, labelledBy }) {
  useEffect(() => {
    function handleKeyDown(event) {
      if (event.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [onClose])

  return (
    <div
      className="modal-backdrop"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose()
      }}
    >
      <section className="modal-card" role="dialog" aria-modal="true" aria-labelledby={labelledBy}>
        {children}
      </section>
    </div>
  )
}

export { ProductDialog, SaleDialog }
