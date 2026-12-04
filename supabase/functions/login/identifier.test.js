import { describe, expect, it } from 'vitest'
import { getUsernameFromIdentifier } from './identifier'

describe('login identifier normalization', () => {
  it('resolves an email-less account synthetic email to its username', () => {
    expect(getUsernameFromIdentifier('testkanin@auth.mini-erp.invalid')).toBe('testkanin')
  })

  it('continues to resolve plain usernames', () => {
    expect(getUsernameFromIdentifier('TestKanin')).toBe('testkanin')
  })

  it('leaves real email addresses to email authentication', () => {
    expect(getUsernameFromIdentifier('kanin@example.com')).toBeNull()
  })
})
