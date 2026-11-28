import { defineConfig } from 'vitest/config'

export default defineConfig({
  // Inlined so vi.mock('amqplib') reaches the client's own import.
  test: { server: { deps: { inline: ['@linagora/rabbitmq-client'] } } },
})
