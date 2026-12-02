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
    // mesma cor das aberturas (nativa e do site): nada de piscar entre uma e outra
    backgroundColor: "#3b3f9c",
  },
  plugins: {
    SplashScreen: {
      launchShowDuration: 3000, // teto; o site esconde antes, assim que a abertura dele aparece
      launchAutoHide: true,
      backgroundColor: "#3b3f9c",
      showSpinner: false,
      fadeOutDuration: 200,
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
