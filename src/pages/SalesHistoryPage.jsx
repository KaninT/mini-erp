import { useOutletContext } from 'react-router-dom'
import Icon from '../components/ui/Icon'
import { PageHeading } from '../components/ui/PageHeading'
import { currencyFormatter, dateTimeFormatter, numberFormatter } from '../lib/formatters'
import { useLanguage } from '../context/useLanguage'

function HistoryContent({ sales, onView }) {
  const { language, t } = useLanguage()
  return (
    <>
      <PageHeading
        eyebrow={t('รายการย้อนหลัง')}
        title={t('ประวัติการขาย')}
        description={t('ตรวจสอบบิลและรายละเอียดการขายที่บันทึกไว้')}
      />
      <section className="panel table-panel">
        <div className="table-toolbar">
          <div className="table-heading">
            <h2>{t('บิลขายทั้งหมด')}</h2>
            <span className="count-pill">{t('{count} รายการ', { count: numberFormatter(language).format(sales.length) })}</span>
          </div>
          <span className="history-caption"><Icon name="receipt" size={17} /> {t('เรียงจากรายการล่าสุด')}</span>
        </div>
        {sales.length ? (
          <SalesTable sales={sales} onView={onView} />
        ) : (
          <div className="empty-state">
            <span className="empty-icon"><Icon name="receipt" /></span>
            <strong>{t('ยังไม่มีประวัติการขาย')}</strong>
            <span>{t('บิลที่ยืนยันแล้วจะแสดงอยู่ที่หน้านี้')}</span>
          </div>
        )}
      </section>
    </>
  )
}

export function SalesTable({ sales, onView }) {
  const { language, t } = useLanguage()
  const currency = currencyFormatter(language)
  const dateTime = dateTimeFormatter(language)
  const number = numberFormatter(language)
  return (
    <div className="table-scroll">
      <table>
        <thead>
          <tr>
            <th>{t('เลขที่บิล')}</th>
            <th>{t('วันที่และเวลา')}</th>
            <th className="align-right">{t('จำนวนสินค้า')}</th>
            <th className="align-right">{t('ยอดรวม')}</th>
            <th className="align-right">{t('รายละเอียด')}</th>
          </tr>
        </thead>
        <tbody>
          {sales.map((sale) => (
            <tr key={sale.id}>
              <td><span className="bill-id">{sale.id}</span></td>
              <td className="muted-cell">{dateTime.format(new Date(sale.createdAt))}</td>
              <td className="align-right">{number.format(sale.items.reduce((sum, item) => sum + item.quantity, 0))} {t('ชิ้น')}</td>
              <td className="align-right price-cell">{currency.format(sale.total)}</td>
              <td className="align-right">
                <button className="detail-button" onClick={() => onView(sale)}>
                  {t('ดูบิล')} <Icon name="chevron" size={15} />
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
