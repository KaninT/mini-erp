import { useOutletContext } from 'react-router-dom'
import Icon from '../components/ui/Icon'
import { PageHeading } from '../components/ui/PageHeading'
import { currencyFormatter, numberFormatter } from '../lib/formatters'
import { useLanguage } from '../context/useLanguage'

function InventoryContent({ products, search, onSearch, onAdd, onEdit, onDelete, isSaving }) {
  const { language, t } = useLanguage()
  return (
    <>
      <PageHeading
        eyebrow={t('จัดการสินค้า')}
        title={t('สินค้าและสต็อก')}
        description={t('จัดการรายการสินค้า ราคา และจำนวนคงเหลือในร้าน')}
        action={
          <button className="button button-primary" disabled={isSaving} onClick={onAdd}>
            <Icon name="plus" size={18} />
            {t('เพิ่มสินค้าใหม่')}
          </button>
        }
      />
      <section className="panel table-panel">
        <div className="table-toolbar">
          <div className="table-heading">
            <h2>{t('รายการสินค้าทั้งหมด')}</h2>
            <span className="count-pill">{t('{count} รายการ', { count: numberFormatter(language).format(products.length) })}</span>
          </div>
          <label className="search-box">
            <Icon name="search" size={18} />
            <input
              type="search"
              placeholder={t('ค้นหาชื่อหรือรหัสสินค้า')}
              value={search}
              onChange={(event) => onSearch(event.target.value)}
            />
          </label>
        </div>
        {products.length ? (
          <ProductTable
            products={products}
            onEdit={onEdit}
            onDelete={onDelete}
            isSaving={isSaving}
          />
        ) : (
          <div className="empty-state">
            <span className="empty-icon"><Icon name="search" /></span>
            <strong>{t('ไม่พบสินค้า')}</strong>
            <span>{t('ลองค้นหาด้วยชื่อหรือรหัสสินค้าอื่น')}</span>
          </div>
        )}
      </section>
    </>
  )
}

export function ProductTable({ products, compact = false, showPrice = true, onEdit, onDelete, isSaving }) {
  const { language, t } = useLanguage()
  const currency = currencyFormatter(language)
  const number = numberFormatter(language)
  return (
    <div className="table-scroll">
      <table>
        <thead>
          <tr>
            <th>{t('รหัสสินค้า')}</th>
            <th>{t('ชื่อสินค้า')}</th>
            {showPrice && <th className="align-right">{t('ราคาขาย')}</th>}
            <th className="align-right">{t('จำนวนคงเหลือ')}</th>
            {(onEdit || onDelete) && <th className="align-right">{t('จัดการ')}</th>}
          </tr>
        </thead>
        <tbody>
          {products.map((product) => (
            <tr key={product.id}>
              <td><span className="product-code">{product.id}</span></td>
              <td>
                <div className="product-name-cell">
                  <span className="product-thumb"><Icon name="box" size={17} /></span>
                  <strong>{product.name}</strong>
                </div>
              </td>
              {showPrice && <td className="align-right price-cell">{currency.format(product.price)}</td>}
              <td className="align-right">
                <span className={`stock-badge ${product.stock < 5 ? 'low' : 'in-stock'}`}>
                  <span />{number.format(product.stock)} {t('ชิ้น')}
                </span>
              </td>
              {(onEdit || onDelete) && (
                <td className="align-right">
                  <div className="row-actions">
                    {onEdit && (
                      <button
                        className="icon-button"
                        aria-label={`${t('แก้ไข')} ${product.name}`}
                        title={t('แก้ไขสินค้า')}
                        disabled={isSaving}
                        onClick={() => onEdit(product)}
                      >
                        <Icon name="edit" size={17} />
                      </button>
                    )}
                    {onDelete && (
                      <button
                        className="icon-button delete-icon-button"
                        aria-label={`${t('ลบ')} ${product.name}`}
                        title={t('ลบสินค้า')}
                        disabled={isSaving}
                        onClick={() => onDelete(product)}
                      >
                        <Icon name="trash" size={17} />
                      </button>
                    )}
                  </div>
                </td>
              )}
            </tr>
          ))}
        </tbody>
      </table>
      {!compact && (
        <div className="table-footer">
          {t('แสดง {count} รายการ', { count: number.format(products.length) })}
        </div>
      )}
    </div>
  )
}

export default function InventoryPage() {
  const { filteredProducts, search, setSearch, setProductDialog, removeProduct, isSaving } = useOutletContext()
  return (
    <InventoryContent
      products={filteredProducts}
      search={search}
      onSearch={setSearch}
      onAdd={() => setProductDialog({ mode: 'add' })}
      onEdit={(product) => setProductDialog({ mode: 'edit', product })}
      onDelete={removeProduct}
      isSaving={isSaving}
    />
  )
}
