import { useOutletContext } from 'react-router-dom'
import Icon from '../components/ui/Icon'
import { PageHeading } from '../components/ui/PageHeading'
import { currencyFormatter, numberFormatter } from '../lib/formatters'
import { ProductTable } from './InventoryPage'
import { SalesTable } from './SalesHistoryPage'
import { useLanguage } from '../context/useLanguage'

function DashboardContent({ products, sales, lowStockProducts, totalRevenue, onNavigate }) {
  const { language, t } = useLanguage()
  const currency = currencyFormatter(language)
  const number = numberFormatter(language)
  const latestSales = sales.slice(0, 5)

  return (
    <>
      <PageHeading
        eyebrow={t('ภาพรวมร้านค้า')}
        title={t('สวัสดี, เจ้าของร้าน 👋')}
        description={t('นี่คือสรุปภาพรวมร้านค้าของคุณในวันนี้')}
        action={
          <button className="button button-primary" onClick={() => onNavigate('sales')}>
            <Icon name="plus" size={18} />
            {t('บันทึกการขาย')}
          </button>
        }
      />

      <section className="stats-grid" aria-label={t('สรุปข้อมูลร้านค้า')}>
        <StatCard
          icon="sales"
          tone="mint"
          label={t('ยอดขายรวม')}
          value={currency.format(totalRevenue)}
          note={t('จากบิลขายทั้งหมด {count} รายการ', { count: number.format(sales.length) })}
        />
        <StatCard
          icon="receipt"
          tone="lavender"
          label={t('จำนวนรายการขาย')}
          value={number.format(sales.length)}
          note={t('บิลขายที่บันทึกไว้ทั้งหมด')}
        />
        <StatCard
          icon="box"
          tone="peach"
          label={t('สินค้าทั้งหมด')}
          value={number.format(products.length)}
          note={t('ต้องเติมสต็อก {count} รายการ', { count: number.format(lowStockProducts.length) })}
        />
      </section>

      <section className="panel low-stock-panel">
        <div className="panel-heading">
          <div>
            <div className="panel-title-row">
              <h2>{t('สินค้าใกล้หมด')}</h2>
              <span className={`count-pill ${lowStockProducts.length ? 'warning' : 'success'}`}>
                {t('{count} รายการ', { count: number.format(lowStockProducts.length) })}
              </span>
            </div>
            <p>{t('รายการสินค้าที่มีจำนวนคงเหลือน้อยกว่า 5 ชิ้น')}</p>
          </div>
          <button className="text-button" onClick={() => onNavigate('inventory')}>
            {t('ดูสินค้าทั้งหมด')} <Icon name="arrow" size={16} />
          </button>
        </div>
        {lowStockProducts.length ? (
          <ProductTable
            products={lowStockProducts}
            compact
            showPrice={false}
          />
        ) : (
          <div className="empty-state compact-empty">
            <span className="empty-icon">✓</span>
            <strong>{t('สต็อกสินค้าพร้อมขาย')}</strong>
            <span>{t('ไม่มีสินค้าที่ต่ำกว่า 5 ชิ้นในขณะนี้')}</span>
          </div>
        )}
      </section>

      <section className="panel recent-panel">
        <div className="panel-heading">
          <div>
            <h2>{t('รายการขายล่าสุด')}</h2>
            <p>{t('บิลขายที่บันทึกเข้าระบบล่าสุด')}</p>
          </div>
          <button className="text-button" onClick={() => onNavigate('history')}>
            {t('ดูประวัติทั้งหมด')} <Icon name="arrow" size={16} />
          </button>
        </div>
        {latestSales.length ? (
          <SalesTable sales={latestSales} onView={() => onNavigate('history')} />
        ) : (
          <div className="empty-state compact-empty">
            <span className="empty-icon"><Icon name="receipt" /></span>
            <strong>{t('ยังไม่มีรายการขาย')}</strong>
            <span>{t('เริ่มบันทึกการขายเพื่อดูสรุปของร้านที่นี่')}</span>
          </div>
        )}
      </section>
    </>
  )
}

function StatCard({ icon, tone, label, value, note }) {
  return (
    <article className="stat-card">
      <div className={`stat-icon ${tone}`}><Icon name={icon} /></div>
      <div className="stat-label">{label}</div>
      <div className="stat-value">{value}</div>
      <div className="stat-note">{note}</div>
      <span className="stat-decoration" />
    </article>
  )
}

export default function DashboardPage() {
  return <DashboardContent {...useOutletContext()} />
}
