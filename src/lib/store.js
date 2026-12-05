import { getStoredSessionToken } from './auth-session'
import { invokeApi } from './api'

const LEGACY_STORAGE_KEY = 'mini-erp-data-v1'

function mapProduct(row) {
  return {
    dbId: row.id,
    id: row.code,
    name: row.name,
    price: Number(row.price),
    stock: row.stock,
  }
}

function mapSale(row) {
  return {
    dbId: row.id,
    id: row.receipt_number,
    createdAt: row.created_at,
    items: row.items.map((item) => ({
      productId: item.productId,
      name: item.name,
      price: Number(item.price),
      quantity: item.quantity,
    })),
    total: Number(row.total),
  }
}

async function invokeStore(action, values = {}) {
  const token = getStoredSessionToken()
  if (!token) throw new Error('Please log in again to access your store')
  return invokeApi('/store', { action, ...values }, token)
}

export async function loadStore() {
  const legacyData = window.localStorage.getItem(LEGACY_STORAGE_KEY)
  const data = await invokeStore('load', { legacy_data: legacyData })
  if (data.legacy_imported) window.localStorage.removeItem(LEGACY_STORAGE_KEY)

  return {
    products: data.products.map(mapProduct),
    sales: data.sales.map(mapSale),
  }
}

export async function insertProduct(product) {
  const { product: savedProduct } = await invokeStore('insert_product', {
    product: {
      code: product.id,
      name: product.name,
      price: product.price,
      stock: product.stock,
    },
  })
  return mapProduct(savedProduct)
}

export async function updateProduct(product) {
  const { product: savedProduct } = await invokeStore('update_product', {
    product_id: product.dbId,
    product: {
      code: product.id,
      name: product.name,
      price: product.price,
      stock: product.stock,
    },
  })
  return mapProduct(savedProduct)
}

export async function deleteProduct(product) {
  return invokeStore('delete_product', { product_id: product.dbId })
}

export async function createSale(items, receiptNumber) {
  const { sale } = await invokeStore('create_sale', {
    items: items.map((item) => ({
      product_id: item.dbId,
      quantity: item.quantity,
    })),
    receipt_number: receiptNumber,
  })
  return mapSale(sale)
}
