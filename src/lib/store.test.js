import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

const { supabase } = vi.hoisted(() => ({
  supabase: {
    from: vi.fn(),
    rpc: vi.fn(),
  },
}))

vi.mock('./supabaseClient', () => ({ supabase }))

import {
  createSale,
  deleteProduct,
  insertProduct,
  loadStore,
  updateProduct,
} from './store'

function createQuery(result) {
  const query = {
    delete: vi.fn(() => query),
    eq: vi.fn(() => query),
    insert: vi.fn(() => query),
    order: vi.fn(() => Promise.resolve(result)),
    select: vi.fn(() => query),
    single: vi.fn(() => Promise.resolve(result)),
    update: vi.fn(() => query),
  }
  return query
}

function queueReadResults(productResults, saleResults) {
  const queryQueues = {
    products: productResults.map((result) => createQuery(result)),
    sales: saleResults.map((result) => createQuery(result)),
  }

  supabase.from.mockImplementation((table) => queryQueues[table].shift())
  return queryQueues
}

describe('store data access', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    vi.stubGlobal('window', {
      localStorage: {
        getItem: vi.fn(() => null),
        removeItem: vi.fn(),
      },
    })
  })

  afterEach(() => {
    vi.unstubAllGlobals()
  })

  it('maps Supabase product and sale rows when loading an existing store', async () => {
    queueReadResults(
      [{ data: [{ id: 7, code: 'P-1', name: 'Tea', price: '12.5', stock: 4 }], error: null }],
      [{
        data: [{
          id: 9,
          receipt_number: 'R-9',
          created_at: '2026-12-01T10:00:00.000Z',
          items: [{ productId: 'P-1', name: 'Tea', price: '12.5', quantity: 2 }],
          total: '25',
        }],
        error: null,
      }],
    )

    await expect(loadStore()).resolves.toEqual({
      products: [{ dbId: 7, id: 'P-1', name: 'Tea', price: 12.5, stock: 4 }],
      sales: [{
        dbId: 9,
        id: 'R-9',
        createdAt: '2026-12-01T10:00:00.000Z',
        items: [{ productId: 'P-1', name: 'Tea', price: 12.5, quantity: 2 }],
        total: 25,
      }],
    })
    expect(supabase.rpc).not.toHaveBeenCalled()
  })

  it('imports valid legacy data only when the Supabase store is empty', async () => {
    const legacyData = {
      products: [{ id: 'P-1', name: 'Tea', price: 12.5, stock: 4 }],
      sales: [{
        id: 'R-1',
        createdAt: '2026-12-01T10:00:00.000Z',
        total: 25,
        items: [{ productId: 'P-1', name: 'Tea', price: 12.5, quantity: 2 }],
      }],
    }
    window.localStorage.getItem.mockReturnValue(JSON.stringify(legacyData))
    queueReadResults(
      [
        { data: [], error: null },
        { data: [{ id: 7, code: 'P-1', name: 'Tea', price: 12.5, stock: 4 }], error: null },
      ],
      [
        { data: [], error: null },
        { data: [], error: null },
      ],
    )
    supabase.rpc.mockResolvedValue({ error: null })

    await loadStore()

    expect(supabase.rpc).toHaveBeenCalledWith('initialize_store', {
      p_products: legacyData.products,
      p_sales: legacyData.sales,
    })
    expect(window.localStorage.removeItem).toHaveBeenCalledWith('mini-erp-data-v1')
  })

  it('rejects malformed legacy data without initializing the store', async () => {
    window.localStorage.getItem.mockReturnValue(JSON.stringify({ products: 'invalid', sales: [] }))
    queueReadResults(
      [{ data: [], error: null }],
      [{ data: [], error: null }],
    )

    await expect(loadStore()).rejects.toThrow('อ่านข้อมูลเดิมไม่สำเร็จ: ข้อมูลเดิมในเบราว์เซอร์มีรูปแบบไม่ถูกต้อง')
    expect(supabase.rpc).not.toHaveBeenCalled()
  })

  it('maps product writes and propagates database errors', async () => {
    const product = { id: 'P-2', name: 'Coffee', price: 30, stock: 8 }
    const savedRow = { id: 2, code: 'P-2', name: 'Coffee', price: '30', stock: 8 }
    const query = createQuery({ data: savedRow, error: null })
    supabase.from.mockReturnValue(query)

    await expect(insertProduct(product)).resolves.toEqual({
      dbId: 2, id: 'P-2', name: 'Coffee', price: 30, stock: 8,
    })
    expect(query.insert).toHaveBeenCalledWith({
      code: 'P-2', name: 'Coffee', price: 30, stock: 8,
    })

    const databaseError = new Error('update failed')
    const failedQuery = createQuery({ data: null, error: databaseError })
    supabase.from.mockReturnValue(failedQuery)
    await expect(updateProduct({ ...product, dbId: 2 })).rejects.toBe(databaseError)
  })

  it('deletes products and sends only sale product ids and quantities to the RPC', async () => {
    const deleteQuery = createQuery({ data: { id: 2 }, error: null })
    supabase.from.mockReturnValue(deleteQuery)
    await expect(deleteProduct({ dbId: 2 })).resolves.toEqual({ id: 2 })
    expect(deleteQuery.eq).toHaveBeenCalledWith('id', 2)

    supabase.rpc.mockResolvedValue({
      data: {
        id: 3,
        receipt_number: 'R-3',
        created_at: '2026-12-02T10:00:00.000Z',
        items: [{ productId: 'P-2', name: 'Coffee', price: '30', quantity: 2 }],
        total: '60',
      },
      error: null,
    })
    await expect(createSale([{ dbId: 2, quantity: 2, name: 'Coffee', price: 30 }], 'R-3'))
      .resolves.toMatchObject({ dbId: 3, id: 'R-3', total: 60 })
    expect(supabase.rpc).toHaveBeenCalledWith('create_sale', {
      p_items: [{ product_id: 2, quantity: 2 }],
      p_receipt_number: 'R-3',
    })
  })
})
