import { useEffect, useState } from 'react'
import Icon from './Icon'
import { currencyFormatter, dateTimeFormatter } from '../../lib/formatters'
import { useLanguage } from '../../context/useLanguage'

function ProductDialog({ mode, product, products, saving, onClose, onSave }) {
  const { t } = useLanguage()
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
      setError(t('กรุณากรอกรหัสสินค้าและชื่อสินค้า'))
      return
    }
    if (price === '' || !Number.isFinite(numericPrice) || numericPrice < 0) {
      setError(t('กรุณากรอกราคาขายเป็นตัวเลขตั้งแต่ 0 ขึ้นไป'))
      return
    }
    if (stock === '' || !Number.isInteger(numericStock) || numericStock < 0) {
      setError(t('กรุณากรอกจำนวนคงเหลือเป็นจำนวนเต็มตั้งแต่ 0 ขึ้นไป'))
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
          <h2 id="product-dialog-title">{t(mode === 'edit' ? 'แก้ไขสินค้า' : 'เพิ่มสินค้าใหม่')}</h2>
          <p>{t('กรอกรายละเอียดสินค้าให้ครบถ้วน')}</p>
        </div>
        <button className="icon-button modal-close" aria-label={t('ปิดหน้าต่าง')} onClick={onClose}>
          <Icon name="close" />
        </button>
      </div>
      <form className="product-form" onSubmit={handleSubmit}>
        <label>
          <span>{t('รหัสสินค้า')}</span>
          <input value={id} onChange={(event) => setId(event.target.value)} />
        </label>
        <label>
          <span>{t('ชื่อสินค้า')}</span>
          <input
            autoFocus
            value={name}
            onChange={(event) => setName(event.target.value)}
            placeholder={t('เช่น กาแฟคั่วบด')}
          />
        </label>
        <div className="form-grid">
          <label>
            <span>{t('ราคาขาย (บาท)')}</span>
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
            <span>{t('จำนวนคงเหลือ (ชิ้น)')}</span>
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
          <button type="button" className="button button-quiet" onClick={onClose}>{t('ยกเลิก')}</button>
          <button type="submit" className="button button-primary" disabled={saving}>
            {saving ? t('กำลังบันทึก...') : t('บันทึกสินค้า')}
          </button>
        </div>
      </form>
    </Modal>
  )
}

function SaleDialog({ sale, onClose }) {
  const { language, t } = useLanguage()
  const currency = currencyFormatter(language)
  const dateTime = dateTimeFormatter(language)
  return (
    <Modal onClose={onClose} labelledBy="sale-dialog-title">
      <div className="modal-heading">
        <span className="modal-icon success-icon"><Icon name="receipt" /></span>
        <div>
          <h2 id="sale-dialog-title">{t('รายละเอียดบิล')}</h2>
          <p>{sale.id}</p>
        </div>
        <button className="icon-button modal-close" aria-label="ปิดหน้าต่าง" onClick={onClose}>
          <Icon name="close" />
        </button>
      </div>
      <div className="sale-detail-meta">
        <span>{t('วันที่ขาย')}</span>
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
        <span>{t('ยอดรวมสุทธิ')}</span>
        <strong>{currency.format(sale.total)}</strong>
      </div>
      <div className="modal-actions">
        <button className="button button-primary full-button" onClick={onClose}>{t('เรียบร้อย')}</button>
      </div>
    </Modal>
  )
}

function ProfileDialog({ user, saving, onClose, onSave }) {
  const { t } = useLanguage()
  const [name, setName] = useState(user.display_name || '')
  const [error, setError] = useState('')

  async function handleSubmit(event) {
    event.preventDefault()
    const displayName = name.trim()
    if (!displayName) {
      setError(t('กรุณากรอกชื่อที่แสดง'))
      return
    }
    const saveError = await onSave(displayName)
    if (saveError) setError(`${t('บันทึกข้อมูลไม่สำเร็จ')}: ${saveError}`)
  }

  return (
    <Modal onClose={onClose} labelledBy="profile-dialog-title">
      <div className="modal-heading">
        <span className="modal-icon"><Icon name="user" /></span>
        <div>
          <h2 id="profile-dialog-title">{t('ข้อมูลผู้ใช้')}</h2>
          <p>{t('จัดการข้อมูลบัญชีของคุณ')}</p>
        </div>
        <button className="icon-button modal-close" aria-label={t('ปิดหน้าต่าง')} onClick={onClose}>
          <Icon name="close" />
        </button>
      </div>
      <form className="product-form" onSubmit={handleSubmit}>
        <label>
          <span>{t(user.email ? 'อีเมล' : 'ชื่อผู้ใช้')}</span>
          <input type={user.email ? 'email' : 'text'} value={user.email || user.username} readOnly />
        </label>
        <label>
          <span>{t('ชื่อที่แสดง')}</span>
          <input
            autoFocus
            autoComplete="name"
            maxLength="80"
            required
            value={name}
            onChange={(event) => setName(event.target.value)}
            placeholder={t('ระบุชื่อที่ต้องการแสดง')}
          />
        </label>
        {error && <div className="form-error" role="alert">{error}</div>}
        <div className="modal-actions">
          <button type="button" className="button button-quiet" onClick={onClose}>{t('ยกเลิก')}</button>
          <button type="submit" className="button button-primary" disabled={saving}>
            {saving ? t('กำลังบันทึก...') : t('บันทึกข้อมูล')}
          </button>
        </div>
      </form>
    </Modal>
  )
}

function SignupSuccessDialog({ user, onClose }) {
  const { t } = useLanguage()

  return (
    <Modal onClose={onClose} labelledBy="signup-success-title">
      <div className="modal-heading">
        <span className="modal-icon success-icon"><Icon name="user" /></span>
        <div>
          <h2 id="signup-success-title">{t('สมัครสมาชิกสำเร็จ')}</h2>
          <p>{t('สร้างบัญชีเรียบร้อยแล้ว')}</p>
        </div>
        <button className="icon-button modal-close" aria-label={t('ปิดหน้าต่าง')} onClick={onClose}>
          <Icon name="close" />
        </button>
      </div>
      <div className="signup-success-details">
        <div>
          <span>{t('ชื่อผู้ใช้')}</span>
          <strong>{user.username}</strong>
        </div>
        <div>
          <span>{t('อีเมล')}</span>
          <strong>{user.email || t('ไม่ได้ระบุ')}</strong>
        </div>
      </div>
      <p className="signup-success-message">
        {t('เข้าสู่ระบบด้วยชื่อผู้ใช้หรืออีเมลและรหัสผ่านที่สมัครไว้')}
      </p>
      <div className="modal-actions">
        <button className="button button-primary full-button" onClick={onClose}>
          {t('ไปหน้าเข้าสู่ระบบ')}
        </button>
      </div>
    </Modal>
  )
}

function SignupErrorDialog({ message, onClose }) {
  const { t } = useLanguage()

  return (
    <Modal
      onClose={onClose}
      labelledBy="signup-error-title"
      describedBy="signup-error-message"
      role="alertdialog"
    >
      <div className="modal-heading">
        <span className="modal-icon signup-error-icon"><Icon name="alert" /></span>
        <div>
          <h2 id="signup-error-title">{t('สมัครสมาชิกไม่สำเร็จ')}</h2>
          <p>{t('กรุณาตรวจสอบข้อมูลที่กรอก')}</p>
        </div>
        <button className="icon-button modal-close" aria-label={t('ปิดหน้าต่าง')} onClick={onClose}>
          <Icon name="close" />
        </button>
      </div>
      <p className="signup-error-message" id="signup-error-message" role="alert">
        {t(message)}
      </p>
      <div className="modal-actions">
        <button className="button button-primary full-button" onClick={onClose}>
          {t('รับทราบ')}
        </button>
      </div>
    </Modal>
  )
}

function Modal({ children, onClose, labelledBy, describedBy, role = 'dialog' }) {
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
      <section
        className="modal-card"
        role={role}
        aria-modal="true"
        aria-labelledby={labelledBy}
        aria-describedby={describedBy}
      >
        {children}
      </section>
    </div>
  )
}

export { ProductDialog, ProfileDialog, SaleDialog, SignupErrorDialog, SignupSuccessDialog }
