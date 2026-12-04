export function currencyFormatter(language) {
  return new Intl.NumberFormat(language === 'en' ? 'en-US' : 'th-TH', {
    style: 'currency',
    currency: 'THB',
    maximumFractionDigits: 2,
  })
}

export function dateTimeFormatter(language) {
  return new Intl.DateTimeFormat(language === 'en' ? 'en-US' : 'th-TH', {
    dateStyle: 'medium',
    timeStyle: 'short',
  })
}

export function numberFormatter(language) {
  return new Intl.NumberFormat(language === 'en' ? 'en-US' : 'th-TH')
}
