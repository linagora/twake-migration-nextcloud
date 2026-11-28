/**
 * Alive while the client has been seen connected within the last `graceMs`.
 * The client keeps reconnecting on its own, so this only restarts a client
 * stuck disconnected; the grace has to outlast broker outages a restart would
 * not fix. Connection state is sampled on each call, so the probe period must
 * stay well under `graceMs`.
 */
export function createLiveness(
  isConnected: () => boolean,
  graceMs: number,
  now: () => number = Date.now,
): () => boolean {
  let lastConnected = now()
  return () => {
    if (isConnected()) {
      lastConnected = now()
    }
    return now() - lastConnected <= graceMs
  }
}

/**
 * Running migrations do not need RabbitMQ, so a restart would only kill them.
 * The connection is still sampled on every call, so the grace counts from the
 * last time it was seen up even while migrations run.
 */
export function aliveWhileBusy(isAlive: () => boolean, activeMigrations: () => number): () => boolean {
  return () => {
    const alive = isAlive()
    return activeMigrations() > 0 || alive
  }
}
