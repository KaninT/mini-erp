import { useOutletContext } from 'react-router-dom'
import Icon from '../components/ui/Icon'
import { PageHeading } from '../components/ui/PageHeading'
import { currency } from '../lib/formatters'

function SalesContent({ products, cart, cartTotal, productId, quantity, isSaving, onProductChange, onQuantityChange, onAdd, onRemove, onConfirm }) {
  const availableProducts = products.filter((product) => product.stock > 0)

  return (
    <>
      <PageHeading
        eyebrow="ขายหน้าร้าน"
        title="บันทึกการขาย"
        description="เลือกสินค้าและจำนวนเพื่อสร้างบิลขายใหม่"
      />
      <div className="sales-layout">
        <section className="panel sale-products-panel">
          <div className="panel-heading sale-panel-heading">
            <div>
              <h2>เลือกสินค้า</h2>
              <p>สินค้าที่มีสต็อกพร้อมขาย</p>
            </div>
            <span className="count-pill">{availableProducts.length} รายการ</span>
          </div>
          {availableProducts.length ? (
            <>
              <div className="sale-picker">
                <label className="field-label" htmlFor="sale-product">สินค้า</label>
                <select
                  id="sale-product"
                  value={productId}
                  onChange={(event) => onProductChange(event.target.value)}
                >
                  <option value="">เลือกสินค้าที่ต้องการ</option>
                  {availableProducts.map((product) => (
                    <option key={product.id} value={product.id}>
                      {product.name} — {currency.format(product.price)} (เหลือ {product.stock})
                    </option>
                  ))}
                </select>
                <div className="quantity-row">
                  <label className="field-label" htmlFor="sale-quantity">จำนวน</label>
                  <input
                    id="sale-quantity"
                    type="number"
                    min="1"
                    step="1"
                    value={quantity}
                    onChange={(event) => onQuantityChange(event.target.value)}
                  />
                </div>
                <button className="button button-outline add-to-cart" disabled={isSaving} onClick={onAdd}>
                  <Icon name="plus" size={18} />
                  เพิ่มลงในบิล
                </button>
              </div>
              <div className="available-list">
                {availableProducts.map((product) => (
                  <button
                    className={`available-product ${productId === product.id ? 'selected' : ''}`}
                    key={product.id}
                    onClick={() => onProductChange(product.id)}
                  >
                    <span className="product-thumb"><Icon name="box" size={18} /></span>
                    <span className="available-product-info">
                      <strong>{product.name}</strong>
                      <small>{product.id} · เหลือ {product.stock} ชิ้น</small>
                    </span>
                    <strong className="available-price">{currency.format(product.price)}</strong>
                  </button>
                ))}
              </div>
            </>
          ) : (
            <div className="empty-state">
              <span className="empty-icon"><Icon name="box" /></span>
              <strong>ไม่มีสินค้าพร้อมขาย</strong>
              <span>เพิ่มจำนวนสินค้าในหน้าสินค้าและสต็อก</span>
            </div>
          )}
        </section>

        <section className="panel cart-panel">
          <div className="panel-heading">
            <div>
              <h2>รายการในบิล</h2>
              <p>{cart.length} รายการ</p>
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
                    <small>{currency.format(item.price)} × {item.quantity}</small>
                  </div>
                  <strong className="cart-item-total">{currency.format(item.price * item.quantity)}</strong>
                  <button
                    className="remove-button"
                    aria-label={`นำ ${item.name} ออกจากบิล`}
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
              <strong>ยังไม่มีสินค้าในบิล</strong>
              <span>เลือกสินค้าจากรายการเพื่อเริ่มขาย</span>
            </div>
          )}
          <div className="cart-summary">
            <div className="cart-total-row"><span>ยอดรวมสุทธิ</span><strong>{currency.format(cartTotal)}</strong></div>
            <button
              className="button button-primary confirm-sale"
              disabled={!cart.length || isSaving}
              onClick={onConfirm}
            >
              ยืนยันการขาย <Icon name="arrow" size={18} />
            </button>
            <small className="cart-hint">เมื่อยืนยันแล้ว ระบบจะตัดสต็อกสินค้าอัตโนมัติ</small>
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
