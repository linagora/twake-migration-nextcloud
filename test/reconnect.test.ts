import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

const { channel, connection } = vi.hoisted(() => {
  const channel = {
    on: vi.fn().mockReturnThis(),
    prefetch: vi.fn().mockResolvedValue(undefined),
    close: vi.fn().mockResolvedValue(undefined),
    assertExchange: vi.fn().mockResolvedValue({}),
    assertQueue: vi.fn().mockResolvedValue({ queue: '' }),
    bindQueue: vi.fn().mockResolvedValue({}),
    consume: vi.fn().mockResolvedValue({ consumerTag: 'consumer' }),
    cancel: vi.fn().mockResolvedValue(undefined),
  }
  const connection = {
    on: vi.fn().mockReturnThis(),
    createConfirmChannel: vi.fn().mockResolvedValue(channel),
    close: vi.fn().mockResolvedValue(undefined),
  }
  return { channel, connection }
})

vi.mock('amqplib', () => ({ default: { connect: vi.fn().mockResolvedValue(connection) } }))

import { RabbitMQClient, silentLogger } from '@linagora/rabbitmq-client'
import { createLiveness } from '../src/runtime/liveness.js'

function closeChannel() {
  const [, onClose] = channel.on.mock.calls.find(([event]) => event === 'close')!
  onClose()
}

describe('RabbitMQ reconnection', () => {
  beforeEach(() => {
    vi.useFakeTimers()
  })

  afterEach(() => {
    vi.useRealTimers()
    vi.clearAllMocks()
  })

  it('consumes again when a queue is missing while subscriptions are restored', async () => {
    const client = new RabbitMQClient({ url: 'amqp://broker', connectionRetryDelay: 10, logger: silentLogger })
    const isAlive = createLiveness(() => client.isConnected(), 60_000)
    await client.init()
    await client.subscribe('migration', 'nextcloud.migration.requested', 'migration.nextcloud.commands', vi.fn())
    channel.consume.mockClear()
    // During a leader change the broker answers NOT_FOUND and closes the channel.
    channel.assertQueue.mockImplementationOnce(() => {
      closeChannel()
      return Promise.reject(new Error("NOT_FOUND - queue 'migration.nextcloud.commands.dlq' not found"))
    })

    closeChannel()
    await vi.advanceTimersByTimeAsync(61_000)

    expect(client.isConnected()).toBe(true)
    expect(channel.consume).toHaveBeenCalledWith('migration.nextcloud.commands', expect.any(Function), {
      noAck: false,
    })
    expect(isAlive()).toBe(true)
    await client.close()
  })
})
