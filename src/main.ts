import '@fontsource/chakra-petch/latin-500.css'
import '@fontsource/chakra-petch/latin-600.css'
import '@fontsource/ibm-plex-mono/latin-500.css'
import './style.css'
import { registerSW } from 'virtual:pwa-register'
import { mount } from './ui/view.ts'

const root = document.querySelector<HTMLElement>('#app')
if (!root) throw new Error('Driftline could not find #app')

mount(root)

try {
  registerSW({ immediate: true })
} catch {
  // The claim still runs if the service worker cannot register.
}
