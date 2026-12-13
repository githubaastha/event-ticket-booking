import { PASSWORD_RULES, isPasswordValid, unmetPasswordRules } from './passwordRules'

describe('unmetPasswordRules', () => {
  it('returns nothing for a valid password', () => {
    expect(unmetPasswordRules('StrongPass123!')).toEqual([])
    expect(isPasswordValid('StrongPass123!')).toBe(true)
  })

  it('flags a password shorter than 8 characters', () => {
    expect(unmetPasswordRules('Aa1!aaa')).toEqual(['length'])
  })

  it('accepts exactly 8 characters', () => {
    expect(unmetPasswordRules('Aa1!aaaa')).toEqual([])
  })

  it('flags a missing lowercase letter', () => {
    expect(unmetPasswordRules('STRONGPASS123!')).toEqual(['lowercase'])
  })

  it('flags a missing capital letter', () => {
    expect(unmetPasswordRules('strongpass123!')).toEqual(['uppercase'])
  })

  it('flags a missing number', () => {
    expect(unmetPasswordRules('StrongPass!!!!')).toEqual(['number'])
  })

  it('flags a missing symbol', () => {
    expect(unmetPasswordRules('StrongPass1234')).toEqual(['symbol'])
  })

  it('does not count a space as a symbol', () => {
    expect(unmetPasswordRules('Strong Pass 123')).toEqual(['symbol'])
  })

  it('flags a password over 72 bytes', () => {
    expect(unmetPasswordRules('Aa1!' + 'a'.repeat(69))).toEqual(['maxBytes']) // 73 bytes
  })

  it('accepts exactly 72 bytes', () => {
    expect(unmetPasswordRules('Aa1!' + 'a'.repeat(68))).toEqual([]) // 72 bytes
  })

  it('counts bytes, not characters', () => {
    // "é" is 2 bytes in UTF-8: 39 characters but 74 bytes.
    expect(unmetPasswordRules('Aa1!' + 'é'.repeat(35))).toEqual(['maxBytes'])
    // 38 characters, exactly 72 bytes.
    expect(unmetPasswordRules('Aa1!' + 'é'.repeat(34))).toEqual([])
  })

  it('reports every unmet rule, in checklist order', () => {
    expect(unmetPasswordRules('abc')).toEqual(['length', 'uppercase', 'number', 'symbol'])
  })

  it('treats an empty password as failing every rule except the byte limit', () => {
    expect(unmetPasswordRules('')).toEqual(['length', 'lowercase', 'uppercase', 'number', 'symbol'])
    expect(isPasswordValid('')).toBe(false)
  })
})

describe('PASSWORD_RULES', () => {
  it('lists the rules in a fixed order, each with a readable label', () => {
    expect(PASSWORD_RULES.map((rule) => rule.id)).toEqual([
      'length',
      'lowercase',
      'uppercase',
      'number',
      'symbol',
      'maxBytes',
    ])
    for (const rule of PASSWORD_RULES) expect(rule.label.length).toBeGreaterThan(0)
  })
})