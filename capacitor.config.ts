import type { CapacitorConfig } from "@capacitor/cli"

/**
 * App Android do Aprisco.
 * O app abre o site publicado (server.url): toda atualização publicada no Vercel
 * chega na hora para quem tem o app, sem precisar baixar um APK novo.
 * Um APK novo só é necessário quando mudar algo nativo (ícone, permissões, plugins).
 */
const config: CapacitorConfig = {
  appId: "app.aprisco.igreja",
  appName: "Aprisco",
  webDir: "dist",
  server: {
    url: "https://aprisco-roan.vercel.app",
    androidScheme: "https",
    cleartext: false,
  },
  android: {
    backgroundColor: "#fbf9f4",
  },
  plugins: {
    SplashScreen: {
      launchShowDuration: 900,
      launchAutoHide: true,
      backgroundColor: "#3b3f9c",
      showSpinner: false,
      androidScaleType: "CENTER_CROP",
    },
    StatusBar: {
      overlaysWebView: false,
      style: "DARK",
      backgroundColor: "#3b3f9c",
    },
  },
}

export default config
