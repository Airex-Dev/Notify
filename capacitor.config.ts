import type { CapacitorConfig } from '@capacitor/cli'

const config: CapacitorConfig = {
  appId: 'dev.airex.notify',
  appName: 'Notify',
  webDir: 'dist',
  android: {
    allowMixedContent: false,
  },
}

export default config
