// App startup coordinator: runs app.boot and opens requested particle or home.
export async function bootstrap(store, { initialParticleId = null } = {}) {
  const res = await store.send('app.boot')
  if (!res.ok) return res
  if (initialParticleId) {
    const opened = await store.send('particle.open', { id: initialParticleId })
    if (opened.ok) return opened
  }
  return store.send('nav.go', { screen: 'home' })
}
