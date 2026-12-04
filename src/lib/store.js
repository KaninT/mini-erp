import { supabase } from './supabaseClient'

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

function readLegacyData() {
  const saved = window.localStorage.getItem(LEGACY_STORAGE_KEY)
  if (!saved) return null

  const parsed = JSON.parse(saved)
  const validProducts =
    Array.isArray(parsed.products) &&
    parsed.products.every(
      (product) =>
        product &&
        typeof product.id === 'string' &&
        typeof product.name === 'string' &&
        Number.isFinite(product.price) &&
        product.price >= 0 &&
        Number.isInteger(product.stock) &&
        product.stock >= 0,
    )
  const validSales =
    Array.isArray(parsed.sales) &&
    parsed.sales.every(
      (sale) =>
        sale &&
        typeof sale.id === 'string' &&
        typeof sale.createdAt === 'string' &&
        Number.isFinite(Date.parse(sale.createdAt)) &&
        Number.isFinite(sale.total) &&
        sale.total >= 0 &&
        Array.isArray(sale.items) &&
        sale.items.length > 0 &&
        sale.items.every(
          (item) =>
            item &&
            typeof item.productId === 'string' &&
            typeof item.name === 'string' &&
            Number.isFinite(item.price) &&
            item.price >= 0 &&
            Number.isInteger(item.quantity) &&
            item.quantity > 0,
        ),
    )

  if (!validProducts || !validSales) {
    throw new Error('ข้อมูลเดิมในเบราว์เซอร์มีรูปแบบไม่ถูกต้อง')
  }

  return parsed
}

async function fetchRows() {
  const [productsResult, salesResult] = await Promise.all([
    supabase.from('products').select('*').order('created_at', { ascending: true }),
    supabase.from('sales').select('*').order('created_at', { ascending: false }),
  ])
  if (productsResult.error) throw productsResult.error
  if (salesResult.error) throw salesResult.error

  return {
    products: productsResult.data.map(mapProduct),
    sales: salesResult.data.map(mapSale),
  }
}

export async function loadStore() {
  let rows = await fetchRows()
  if (rows.products.length || rows.sales.length) return rows

  let legacyData
  try {
    legacyData = readLegacyData()
  } catch (error) {
    throw new Error(`อ่านข้อมูลเดิมไม่สำเร็จ: ${error.message}`)
  }

  const initialData = legacyData || { products: [], sales: [] }
  const { error } = await supabase.rpc('initialize_store', {
    p_products: initialData.products,
    p_sales: initialData.sales,
  })
  if (error) throw error

  if (legacyData) window.localStorage.removeItem(LEGACY_STORAGE_KEY)
  rows = await fetchRows()
  return rows
}

export async function insertProduct(product) {
  const { data, error } = await supabase
    .from('products')
    .insert({
      code: product.id,
      name: product.name,
      price: product.price,
      stock: product.stock,
    })
    .select('*')
    .single()
  if (error) throw error
  return mapProduct(data)
}

export async function updateProduct(product) {
  const { data, error } = await supabase
    .from('products')
    .update({
      code: product.id,
      name: product.name,
      price: product.price,
      stock: product.stock,
    })
    .eq('id', product.dbId)
    .select('*')
    .single()
  if (error) throw error
  return mapProduct(data)
}

export async function deleteProduct(product) {
  const { data, error } = await supabase
    .from('products')
    .delete()
    .eq('id', product.dbId)
    .select('id')
    .single()
  if (error) throw error
  return data
}

export async function createSale(items, receiptNumber) {
  const { data, error } = await supabase.rpc('create_sale', {
    p_items: items.map((item) => ({
      product_id: item.dbId,
      quantity: item.quantity,
    })),
    p_receipt_number: receiptNumber,
  })
  if (error) throw error
  return mapSale(data)
}
