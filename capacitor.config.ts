import type { CapacitorConfig } from "@capacitor/cli"

/**
 * App Android do Aprisco.
 * As telas vão dentro do APK (pasta dist): o app abre na hora e funciona sem internet.
 * Quando sai uma versão nova no site, o app baixa sozinho em segundo plano (src/lib/atualizacao.ts)
 * e usa na próxima vez que abrir. Um APK novo só é necessário quando mudar algo nativo (ícone, permissões, plugins).
 */
const config: CapacitorConfig = {
  appId: "app.aprisco.igreja",
  appName: "Aprisco",
  webDir: "dist",
  server: {
    androidScheme: "https",
    cleartext: false,
  },
  android: {
    // mesma cor das aberturas (nativa e do site, creme do tema claro): nada de piscar entre uma e outra
    backgroundColor: "#fbf9f4",
  },
  plugins: {
    // atualização das telas feita pelo próprio app (sem serviço de terceiros e sem enviar estatísticas)
    CapacitorUpdater: {
      autoUpdate: false,
      statsUrl: "",
      appReadyTimeout: 10000,
      autoDeleteFailed: true,
      autoDeletePrevious: true,
      resetWhenUpdate: true,
    },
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
