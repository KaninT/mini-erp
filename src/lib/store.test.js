import { beforeEach, describe, expect, it, vi } from 'vitest'

const { getStoredSessionToken, invokeApi } = vi.hoisted(() => ({
  getStoredSessionToken: vi.fn(() => 'app-session-token'),
  invokeApi: vi.fn(),
}))

vi.mock('./auth-session', () => ({ getStoredSessionToken }))
vi.mock('./api', () => ({ invokeApi }))

import {
  createSale,
  deleteProduct,
  insertProduct,
  loadStore,
  updateProduct,
} from './store'

describe('store data access through the application API', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    getStoredSessionToken.mockReturnValue('app-session-token')
    vi.stubGlobal('window', {
      localStorage: {
        getItem: vi.fn(() => null),
        removeItem: vi.fn(),
      },
    })
  })

  it('loads and maps rows returned by the authenticated store API', async () => {
    invokeApi.mockResolvedValue({
      products: [{ id: 'p-1', code: 'P-1', name: 'Tea', price: '12.5', stock: 4 }],
      sales: [{
        id: 's-1',
        receipt_number: 'R-1',
        created_at: '2026-12-01T10:00:00.000Z',
        items: [{ productId: 'p-1', name: 'Tea', price: '12.5', quantity: 2 }],
        total: '25',
      }],
      legacy_imported: false,
    })

    await expect(loadStore()).resolves.toEqual({
      products: [{ dbId: 'p-1', id: 'P-1', name: 'Tea', price: 12.5, stock: 4 }],
      sales: [{
        dbId: 's-1',
        id: 'R-1',
        createdAt: '2026-12-01T10:00:00.000Z',
        items: [{ productId: 'p-1', name: 'Tea', price: 12.5, quantity: 2 }],
        total: 25,
      }],
    })
    expect(invokeApi).toHaveBeenCalledWith(
      '/store',
      { action: 'load', legacy_data: null },
      'app-session-token',
    )
  })

  it('removes legacy browser data only after the server confirms importing it', async () => {
    window.localStorage.getItem.mockReturnValue('{"products":[],"sales":[]}')
    invokeApi.mockResolvedValue({ products: [], sales: [], legacy_imported: true })

    await loadStore()

    expect(invokeApi).toHaveBeenCalledWith(
      '/store',
      { action: 'load', legacy_data: '{"products":[],"sales":[]}' },
      'app-session-token',
    )
    expect(window.localStorage.removeItem).toHaveBeenCalledWith('mini-erp-data-v1')
  })

  it('sends product changes through the store API and propagates errors', async () => {
    const product = { id: 'P-2', name: 'Coffee', price: 30, stock: 8 }
    invokeApi.mockResolvedValue({
      product: { id: 'p-2', code: 'P-2', name: 'Coffee', price: '30', stock: 8 },
    })

    await expect(insertProduct(product)).resolves.toEqual({
      dbId: 'p-2', id: 'P-2', name: 'Coffee', price: 30, stock: 8,
    })
    expect(invokeApi).toHaveBeenCalledWith('/store', {
      action: 'insert_product',
      product: { code: 'P-2', name: 'Coffee', price: 30, stock: 8 },
    }, 'app-session-token')

    const databaseError = new Error('update failed')
    invokeApi.mockRejectedValue(databaseError)
    await expect(updateProduct({ ...product, dbId: 'p-2' })).rejects.toBe(databaseError)
  })

  it('restricts deletion and sale payloads to their relevant identifiers and quantities', async () => {
    invokeApi.mockResolvedValue({ id: 'p-3' })
    await expect(deleteProduct({ dbId: 'p-3' })).resolves.toEqual({ id: 'p-3' })
    expect(invokeApi).toHaveBeenCalledWith(
      '/store',
      { action: 'delete_product', product_id: 'p-3' },
      'app-session-token',
    )

    invokeApi.mockResolvedValue({
      sale: {
        id: 's-3',
        receipt_number: 'R-3',
        created_at: '2026-12-02T10:00:00.000Z',
        items: [{ productId: 'p-2', name: 'Coffee', price: '30', quantity: 2 }],
        total: '60',
      },
    })
    await expect(createSale([{ dbId: 'p-2', quantity: 2 }], 'R-3'))
      .resolves.toMatchObject({ dbId: 's-3', id: 'R-3', total: 60 })
    expect(invokeApi).toHaveBeenLastCalledWith('/store', {
      action: 'create_sale',
      items: [{ product_id: 'p-2', quantity: 2 }],
      receipt_number: 'R-3',
    }, 'app-session-token')
  })
})
