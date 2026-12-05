import { registerSW } from 'virtual:pwa-register'

const updateSW = registerSW({
  immediate: true,
  onNeedRefresh() {
    // auto-update: new SW is already waiting (skipWaiting+clientsClaim); reload to pick up new assets
    updateSW(true)
  },
  onRegisteredSW(_swUrl, r) {
    // check for updates when app opens and every 60 min
    if (r) {
      r.update()
      setInterval(() => { r.update() }, 60 * 60 * 1000)
    }
  },
  onOfflineReady() {
    console.log('App ready for offline use')
  },
})
