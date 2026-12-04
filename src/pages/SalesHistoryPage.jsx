import { useOutletContext } from 'react-router-dom'
import Icon from '../components/ui/Icon'
import { PageHeading } from '../components/ui/PageHeading'
import { currency, dateTime } from '../lib/formatters'

function HistoryContent({ sales, onView }) {
  return (
    <>
      <PageHeading
        eyebrow="รายการย้อนหลัง"
        title="ประวัติการขาย"
        description="ตรวจสอบบิลและรายละเอียดการขายที่บันทึกไว้"
      />
      <section className="panel table-panel">
        <div className="table-toolbar">
          <div className="table-heading">
            <h2>บิลขายทั้งหมด</h2>
            <span className="count-pill">{sales.length} รายการ</span>
          </div>
          <span className="history-caption"><Icon name="receipt" size={17} /> เรียงจากรายการล่าสุด</span>
        </div>
        {sales.length ? (
          <SalesTable sales={sales} onView={onView} />
        ) : (
          <div className="empty-state">
            <span className="empty-icon"><Icon name="receipt" /></span>
            <strong>ยังไม่มีประวัติการขาย</strong>
            <span>บิลที่ยืนยันแล้วจะแสดงอยู่ที่หน้านี้</span>
          </div>
        )}
      </section>
    </>
  )
}

export function SalesTable({ sales, onView }) {
  return (
    <div className="table-scroll">
      <table>
        <thead>
          <tr>
            <th>เลขที่บิล</th>
            <th>วันที่และเวลา</th>
            <th className="align-right">จำนวนสินค้า</th>
            <th className="align-right">ยอดรวม</th>
            <th className="align-right">รายละเอียด</th>
          </tr>
        </thead>
        <tbody>
          {sales.map((sale) => (
            <tr key={sale.id}>
              <td><span className="bill-id">{sale.id}</span></td>
              <td className="muted-cell">{dateTime.format(new Date(sale.createdAt))}</td>
              <td className="align-right">{sale.items.reduce((sum, item) => sum + item.quantity, 0)} ชิ้น</td>
              <td className="align-right price-cell">{currency.format(sale.total)}</td>
              <td className="align-right">
                <button className="detail-button" onClick={() => onView(sale)}>
                  ดูบิล <Icon name="chevron" size={15} />
                </button>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}

export default function SalesHistoryPage() {
  const { sales, setSelectedSale } = useOutletContext()
  return <HistoryContent sales={sales} onView={setSelectedSale} />
}
