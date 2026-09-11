export default defineNuxtPlugin(() => {
  if (import.meta.dev && typeof navigator !== 'undefined' && 'serviceWorker' in navigator) {
    navigator.serviceWorker.getRegistrations().then((registrations) => {
      for (const registration of registrations) {
        registration.unregister()
      }
    })
  }
  useInstallApp().listen()
})
