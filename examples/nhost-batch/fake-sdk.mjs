import assert from 'node:assert/strict'

export const clients = new Map()

export class Jobs {
  constructor({ baseUrl, retries, apiKey }) {
    assert.equal(baseUrl, 'https://primitivesystems.dev')
    assert.equal(retries, 0)
    return clients.get(apiKey)()
  }
}
