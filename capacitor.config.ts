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
    // mesma cor das aberturas (nativa e do site, creme do tema claro): nada de piscar entre uma e outra
    backgroundColor: "#fbf9f4",
  },
  plugins: {
    SplashScreen: {
      launchShowDuration: 3000, // teto; o site esconde antes, assim que a abertura dele aparece
      launchAutoHide: true,
      backgroundColor: "#fbf9f4",
      showSpinner: false,
      fadeOutDuration: 200,
      androidScaleType: "CENTER_CROP",
    },
    StatusBar: {
      overlaysWebView: false,
      // barra de cima no creme do tema claro, com ícones escuros (o app troca se a pessoa escolher o tema escuro)
      style: "LIGHT",
      backgroundColor: "#fbf9f4",
    },
  },
}

export default config
