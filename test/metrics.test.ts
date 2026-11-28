import { describe, it, expect } from 'vitest'
import { registry, bindRabbitMQConnectedSource } from '../src/runtime/metrics.js'

async function connectedValue(): Promise<number | undefined> {
  const metric = await registry.getSingleMetric('nextcloud_migration_rabbitmq_connected')?.get()
  return metric?.values[0]?.value
}

describe('rabbitmq connected gauge', () => {
  it('follows the client on each scrape', async () => {
    let connected = true
    bindRabbitMQConnectedSource(() => connected)
    expect(await connectedValue()).toBe(1)

    connected = false
    expect(await connectedValue()).toBe(0)
  })
})
