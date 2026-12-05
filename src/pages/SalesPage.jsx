import { useOutletContext } from 'react-router-dom'
import Icon from '../components/ui/Icon'
import { PageHeading } from '../components/ui/PageHeading'
import { currencyFormatter, numberFormatter } from '../lib/formatters'
import { useLanguage } from '../context/useLanguage'

function getProductPreview(name) {
  const normalizedName = name.toLowerCase()

  if (normalizedName.includes('เมล็ดกาแฟ') || normalizedName.includes('coffee bean')) return '🫘'
  if (normalizedName.includes('กาแฟ') || normalizedName.includes('coffee')) return '☕'
  if (normalizedName.includes('แก้ว') || normalizedName.includes('tumbler') || normalizedName.includes('cup')) return '🥤'
  if (normalizedName.includes('ถุง') || normalizedName.includes('bag')) return '👜'
  if (normalizedName.includes('ดริปเปอร์') || normalizedName.includes('dripper')) return '🫗'
  return '📦'
}

function SalesContent({ products, cart, cartTotal, productId, quantity, isSaving, onProductChange, onQuantityChange, onAdd, onRemove, onConfirm }) {
  const { language, t } = useLanguage()
  const currency = currencyFormatter(language)
  const number = numberFormatter(language)
  const availableProducts = products.filter((product) => product.stock > 0)
  const selectedProduct = availableProducts.find((product) => product.id === productId)

  function adjustQuantity(amount) {
    const currentQuantity = Number.parseInt(quantity, 10)
    const nextQuantity = Math.max(1, (Number.isNaN(currentQuantity) ? 1 : currentQuantity) + amount)
    onQuantityChange(String(selectedProduct ? Math.min(nextQuantity, selectedProduct.stock) : nextQuantity))
  }

  return (
    <>
      <PageHeading
        eyebrow={t('ขายหน้าร้าน')}
        title={t('บันทึกการขาย')}
        description={t('เลือกสินค้าและจำนวนเพื่อสร้างบิลขายใหม่')}
      />
      <div className="sales-layout">
        <section className="panel sale-products-panel">
          <div className="panel-heading sale-panel-heading">
            <div>
              <h2>{t('เลือกสินค้า')}</h2>
              <p>{t('สินค้าที่มีสต็อกพร้อมขาย')}</p>
            </div>
            <span className="count-pill">{t('{count} รายการ', { count: number.format(availableProducts.length) })}</span>
          </div>
          {availableProducts.length ? (
            <>
              <div className="table-scroll">
                <table className="sale-products-table">
                  <thead>
                    <tr>
                      <th>{t('ชื่อสินค้า')}</th>
                      <th className="align-right">{t('จำนวนคงเหลือ')}</th>
                      <th className="align-right">{t('ราคาขาย')}</th>
                    </tr>
                  </thead>
                  <tbody>
                    {availableProducts.map((product) => (
                      <tr className={productId === product.id ? 'selected-sale-product' : ''} key={product.id}>
                        <td>
                          <button
                            aria-pressed={productId === product.id}
                            className="sale-product-select"
                            onClick={() => onProductChange(product.id)}
                          >
                            <span className="sale-product-preview" aria-hidden="true">{getProductPreview(product.name)}</span>
                            <span className="sale-product-info">
                              <strong>{product.name}</strong>
                              <small>{product.id}</small>
                            </span>
                          </button>
                        </td>
                        <td className="align-right">
                          <span className={`stock-badge ${product.stock < 5 ? 'low' : 'in-stock'}`}>
                            <span />{number.format(product.stock)} {t('ชิ้น')}
                          </span>
                        </td>
                        <td className="align-right price-cell">{currency.format(product.price)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <div className="sale-picker">
                <div className="quantity-control">
                  <label className="field-label" htmlFor="sale-quantity">{t('จำนวน')}</label>
                  <div className="quantity-stepper">
                    <button
                      aria-label={t('ลดจำนวน')}
                      className="quantity-stepper-button"
                      disabled={isSaving || Number(quantity) <= 1}
                      onClick={() => adjustQuantity(-1)}
                      type="button"
                    >
                      <Icon name="minus" size={16} />
                    </button>
                    <input
                      id="sale-quantity"
                      type="number"
                      min="1"
                      max={selectedProduct?.stock}
                      step="1"
                      value={quantity}
                      onChange={(event) => onQuantityChange(event.target.value)}
                    />
                    <button
                      aria-label={t('เพิ่มจำนวน')}
                      className="quantity-stepper-button"
                      disabled={isSaving || (selectedProduct && Number(quantity) >= selectedProduct.stock)}
                      onClick={() => adjustQuantity(1)}
                      type="button"
                    >
                      <Icon name="plus" size={16} />
                    </button>
                  </div>
                </div>
                <button className="button button-success add-to-cart" disabled={isSaving} onClick={onAdd} type="button">
                  <Icon name="plus" size={18} />
                  {t('เพิ่มลงในบิล')}
                </button>
              </div>
            </>
          ) : (
            <div className="empty-state">
              <span className="empty-icon"><Icon name="box" /></span>
              <strong>{t('ไม่มีสินค้าพร้อมขาย')}</strong>
              <span>{t('เพิ่มจำนวนสินค้าในหน้าสินค้าและสต็อก')}</span>
            </div>
          )}
        </section>

        <section className="panel cart-panel">
          <div className="panel-heading">
            <div>
              <h2>{t('รายการในบิล')}</h2>
              <p>{t('{count} รายการ', { count: number.format(cart.length) })}</p>
            </div>
            <span className="cart-icon"><Icon name="receipt" /></span>
          </div>
          {cart.length ? (
            <div className="cart-items">
              {cart.map((item) => (
                <div className="cart-item" key={item.productId}>
                  <span className="product-thumb"><Icon name="box" size={17} /></span>
                  <div className="cart-item-main">
                    <strong>{item.name}</strong>
                    <small>{currency.format(item.price)} × {number.format(item.quantity)}</small>
                  </div>
                  <strong className="cart-item-total">{currency.format(item.price * item.quantity)}</strong>
                  <button
                    className="remove-button"
                    aria-label={t('นำ {name} ออกจากบิล', { name: item.name })}
                    disabled={isSaving}
                    onClick={() => onRemove(item.productId)}
                  >
                    <Icon name="close" size={16} />
                  </button>
                </div>
              ))}
            </div>
          ) : (
            <div className="cart-empty">
              <span className="cart-empty-icon"><Icon name="receipt" size={23} /></span>
              <strong>{t('ยังไม่มีสินค้าในบิล')}</strong>
              <span>{t('เลือกสินค้าจากรายการเพื่อเริ่มขาย')}</span>
            </div>
          )}
          <div className="cart-summary">
            <div className="cart-total-row"><span>{t('ยอดรวมสุทธิ')}</span><strong>{currency.format(cartTotal)}</strong></div>
            <button
              className="button button-primary confirm-sale"
              disabled={!cart.length || isSaving}
              onClick={onConfirm}
            >
              {t('ยืนยันการขาย')} <Icon name="arrow" size={18} />
            </button>
            <small className="cart-hint">{t('เมื่อยืนยันแล้ว ระบบจะตัดสต็อกสินค้าอัตโนมัติ')}</small>
          </div>
        </section>
      </div>
    </>
  )
}

export default function SalesPage() {
  const { products, cart, cartTotal, saleProductId, saleQuantity, isSaving, setSaleProductId, setSaleQuantity, addToCart, setCart, confirmSale } = useOutletContext()
  return (
    <SalesContent
      products={products}
      cart={cart}
      cartTotal={cartTotal}
      productId={saleProductId}
      quantity={saleQuantity}
      isSaving={isSaving}
      onProductChange={setSaleProductId}
      onQuantityChange={setSaleQuantity}
      onAdd={addToCart}
      onRemove={(id) => setCart((current) => current.filter((item) => item.productId !== id))}
      onConfirm={confirmSale}
    />
  )
}
