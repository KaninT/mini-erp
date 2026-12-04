import { useOutletContext } from 'react-router-dom'
import Icon from '../components/ui/Icon'
import { PageHeading } from '../components/ui/PageHeading'
import { currency } from '../lib/formatters'
import { ProductTable } from './InventoryPage'
import { SalesTable } from './SalesHistoryPage'

function DashboardContent({ products, sales, lowStockProducts, totalRevenue, onNavigate }) {
  const latestSales = sales.slice(0, 5)

  return (
    <>
      <PageHeading
        eyebrow="ภาพรวมร้านค้า"
        title="สวัสดี, เจ้าของร้าน 👋"
        description="นี่คือสรุปภาพรวมร้านค้าของคุณในวันนี้"
        action={
          <button className="button button-primary" onClick={() => onNavigate('sales')}>
            <Icon name="plus" size={18} />
            บันทึกการขาย
          </button>
        }
      />

      <section className="stats-grid" aria-label="สรุปข้อมูลร้านค้า">
        <StatCard
          icon="sales"
          tone="mint"
          label="ยอดขายรวม"
          value={currency.format(totalRevenue)}
          note={`จากบิลขายทั้งหมด ${sales.length} รายการ`}
        />
        <StatCard
          icon="receipt"
          tone="lavender"
          label="จำนวนรายการขาย"
          value={sales.length.toLocaleString('th-TH')}
          note="บิลขายที่บันทึกไว้ทั้งหมด"
        />
        <StatCard
          icon="box"
          tone="peach"
          label="สินค้าทั้งหมด"
          value={products.length.toLocaleString('th-TH')}
          note={`ต้องเติมสต็อก ${lowStockProducts.length} รายการ`}
        />
      </section>

      <section className="panel low-stock-panel">
        <div className="panel-heading">
          <div>
            <div className="panel-title-row">
              <h2>สินค้าใกล้หมด</h2>
              <span className={`count-pill ${lowStockProducts.length ? 'warning' : 'success'}`}>
                {lowStockProducts.length} รายการ
              </span>
            </div>
            <p>รายการสินค้าที่มีจำนวนคงเหลือน้อยกว่า 5 ชิ้น</p>
          </div>
          <button className="text-button" onClick={() => onNavigate('inventory')}>
            ดูสินค้าทั้งหมด <Icon name="arrow" size={16} />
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
            <strong>สต็อกสินค้าพร้อมขาย</strong>
            <span>ไม่มีสินค้าที่ต่ำกว่า 5 ชิ้นในขณะนี้</span>
          </div>
        )}
      </section>

      <section className="panel recent-panel">
        <div className="panel-heading">
          <div>
            <h2>รายการขายล่าสุด</h2>
            <p>บิลขายที่บันทึกเข้าระบบล่าสุด</p>
          </div>
          <button className="text-button" onClick={() => onNavigate('history')}>
            ดูประวัติทั้งหมด <Icon name="arrow" size={16} />
          </button>
        </div>
        {latestSales.length ? (
          <SalesTable sales={latestSales} onView={() => onNavigate('history')} />
        ) : (
          <div className="empty-state compact-empty">
            <span className="empty-icon"><Icon name="receipt" /></span>
            <strong>ยังไม่มีรายการขาย</strong>
            <span>เริ่มบันทึกการขายเพื่อดูสรุปของร้านที่นี่</span>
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
