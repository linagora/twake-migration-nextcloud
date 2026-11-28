import { describe, it, expect } from 'vitest'
import { aliveWhileBusy, createLiveness } from '../src/runtime/liveness.js'

describe('createLiveness', () => {
  it('fails once the client has been disconnected for longer than the grace', () => {
    let connected = true
    let time = 0
    const isAlive = createLiveness(() => connected, 1000, () => time)

    connected = false
    time = 1000
    expect(isAlive()).toBe(true)
    time = 1001
    expect(isAlive()).toBe(false)

    connected = true
    expect(isAlive()).toBe(true)
  })
})

describe('aliveWhileBusy', () => {
  it('stays alive while migrations run, and fails once they finish if the client is still stuck', () => {
    let connected = true
    let time = 0
    let active = 1
    const isAlive = aliveWhileBusy(createLiveness(() => connected, 1000, () => time), () => active)

    connected = false
    time = 5000
    expect(isAlive()).toBe(true)

    active = 0
    expect(isAlive()).toBe(false)
  })

  it('does not count the busy time against a client that is connected again', () => {
    let connected = true
    let time = 0
    let active = 1
    const isAlive = aliveWhileBusy(createLiveness(() => connected, 1000, () => time), () => active)

    time = 5000
    expect(isAlive()).toBe(true)

    active = 0
    expect(isAlive()).toBe(true)
  })
})
