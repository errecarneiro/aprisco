package app.aprisco.igreja;

import android.content.Intent;
import android.content.pm.PackageInfo;
import android.content.pm.PackageManager;
import android.content.pm.Signature;
import android.net.Uri;
import android.os.Build;
import android.provider.Settings;

import androidx.core.content.FileProvider;

import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;

import java.io.BufferedInputStream;
import java.io.File;
import java.io.FileOutputStream;
import java.io.IOException;
import java.io.InputStream;
import java.io.OutputStream;
import java.net.HttpURLConnection;
import java.net.URL;
import java.util.HashSet;
import java.util.Set;

/**
 * Atualiza o app sem sair dele: baixa o APK novo aqui dentro (com progresso),
 * confere que é o Aprisco, assinado com a mesma chave e de versão mais nova,
 * e abre a tela de instalação do próprio Android (que sempre pede um toque da pessoa).
 */
@CapacitorPlugin(name = "Instalador")
public class InstaladorPlugin extends Plugin {
    private volatile boolean baixando = false;

    private File arquivo() {
        File pasta = new File(getContext().getCacheDir(), "atualizacao");
        //noinspection ResultOfMethodCallIgnored
        pasta.mkdirs();
        return new File(pasta, "aprisco.apk");
    }

    /** Ao abrir: apaga um APK que já foi instalado (não ocupa espaço à toa) */
    @Override
    public void load() {
        try {
            File apk = arquivo();
            if (!apk.exists()) return;
            PackageManager pm = getContext().getPackageManager();
            PackageInfo novo = pm.getPackageArchiveInfo(apk.getPath(), 0);
            PackageInfo atual = pm.getPackageInfo(getContext().getPackageName(), 0);
            if (novo == null || versao(novo) <= versao(atual)) //noinspection ResultOfMethodCallIgnored
                apk.delete();
        } catch (Exception ignorado) {
            // nada a fazer
        }
    }

    @PluginMethod
    public void baixar(PluginCall call) {
        String endereco = call.getString("url");
        if (endereco == null || !endereco.startsWith("https://")) {
            call.reject("Endereço inválido.");
            return;
        }
        if (baixando) {
            call.reject("A atualização já está sendo baixada.");
            return;
        }
        baixando = true;
        new Thread(() -> {
            File destino = arquivo();
            File parcial = new File(destino.getPath() + ".parcial");
            HttpURLConnection con = null;
            try {
                URL url = new URL(endereco);
                // segue os redirecionamentos (Aprisco -> lançamento), sempre por https
                for (int i = 0; ; i++) {
                    if (i > 6) throw new IOException("Muitos redirecionamentos.");
                    con = (HttpURLConnection) url.openConnection();
                    con.setInstanceFollowRedirects(false);
                    con.setConnectTimeout(20000);
                    con.setReadTimeout(30000);
                    int status = con.getResponseCode();
                    if (status >= 300 && status < 400) {
                        String proximo = con.getHeaderField("Location");
                        con.disconnect();
                        url = new URL(url, proximo);
                        if (!"https".equals(url.getProtocol())) throw new IOException("Endereço inseguro.");
                        continue;
                    }
                    if (status != 200) throw new IOException("O servidor respondeu " + status + ".");
                    break;
                }
                long total = con.getContentLengthLong();
                try (InputStream in = new BufferedInputStream(con.getInputStream()); OutputStream out = new FileOutputStream(parcial)) {
                    byte[] buffer = new byte[64 * 1024];
                    long baixado = 0;
                    long ultimoAviso = 0;
                    int n;
                    while ((n = in.read(buffer)) != -1) {
                        out.write(buffer, 0, n);
                        baixado += n;
                        long agora = System.currentTimeMillis();
                        if (agora - ultimoAviso > 150) {
                            ultimoAviso = agora;
                            JSObject p = new JSObject();
                            p.put("baixado", baixado);
                            p.put("total", total);
                            notifyListeners("progresso", p);
                        }
                    }
                }
                conferir(parcial);
                if (destino.exists()) //noinspection ResultOfMethodCallIgnored
                    destino.delete();
                if (!parcial.renameTo(destino)) throw new IOException("Não foi possível guardar o arquivo.");
                JSObject r = new JSObject();
                r.put("ok", true);
                call.resolve(r);
            } catch (Exception e) {
                //noinspection ResultOfMethodCallIgnored
                parcial.delete();
                String msg = e.getMessage();
                call.reject(msg != null ? msg : "Não foi possível baixar.");
            } finally {
                if (con != null) con.disconnect();
                baixando = false;
            }
        }).start();
    }

    /** Segurança: só aceita o próprio Aprisco, mais novo, com a mesma assinatura do instalado */
    private void conferir(File apk) throws Exception {
        PackageManager pm = getContext().getPackageManager();
        int flags = Build.VERSION.SDK_INT >= 28 ? PackageManager.GET_SIGNING_CERTIFICATES : PackageManager.GET_SIGNATURES;
        PackageInfo novo = pm.getPackageArchiveInfo(apk.getPath(), flags);
        if (novo == null) throw new Exception("O arquivo veio incompleto. Tente de novo.");
        String pacote = getContext().getPackageName();
        if (!pacote.equals(novo.packageName)) throw new Exception("O arquivo baixado não é do Aprisco.");
        PackageInfo atual = pm.getPackageInfo(pacote, flags);
        if (versao(novo) <= versao(atual)) throw new Exception("Você já está com a versão mais nova.");
        Set<String> deNovo = assinaturas(novo);
        Set<String> deAtual = assinaturas(atual);
        // (se o Android não informar a assinatura do arquivo, a própria instalação recusa uma assinatura diferente)
        if (!deNovo.isEmpty() && !deAtual.isEmpty()) {
            deNovo.retainAll(deAtual);
            if (deNovo.isEmpty()) throw new Exception("A assinatura do arquivo não confere. Atualização recusada por segurança.");
        }
    }

    private static long versao(PackageInfo p) {
        return Build.VERSION.SDK_INT >= 28 ? p.getLongVersionCode() : p.versionCode;
    }

    @SuppressWarnings("deprecation")
    private static Set<String> assinaturas(PackageInfo p) {
        Signature[] lista;
        if (Build.VERSION.SDK_INT >= 28) {
            if (p.signingInfo == null) return new HashSet<>();
            lista = p.signingInfo.hasMultipleSigners() ? p.signingInfo.getApkContentsSigners() : p.signingInfo.getSigningCertificateHistory();
        } else {
            lista = p.signatures;
        }
        Set<String> r = new HashSet<>();
        if (lista != null) for (Signature s : lista) r.add(s.toCharsString());
        return r;
    }

    /** Abre a instalação do Android; se ainda não pode instalar, leva direto à chave "Permitir desta fonte" do Aprisco */
    @PluginMethod
    public void instalar(PluginCall call) {
        File apk = arquivo();
        if (!apk.exists()) {
            call.reject("Baixe a atualização primeiro.");
            return;
        }
        JSObject r = new JSObject();
        if (Build.VERSION.SDK_INT >= 26 && !getContext().getPackageManager().canRequestPackageInstalls()) {
            Intent permitir = new Intent(Settings.ACTION_MANAGE_UNKNOWN_APP_SOURCES, Uri.parse("package:" + getContext().getPackageName()));
            permitir.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
            getContext().startActivity(permitir);
            r.put("precisaPermissao", true);
            call.resolve(r);
            return;
        }
        Uri uri = FileProvider.getUriForFile(getContext(), getContext().getPackageName() + ".fileprovider", apk);
        Intent instalar = new Intent(Intent.ACTION_VIEW);
        instalar.setDataAndType(uri, "application/vnd.android.package-archive");
        instalar.addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION | Intent.FLAG_ACTIVITY_NEW_TASK);
        getContext().startActivity(instalar);
        r.put("precisaPermissao", false);
        call.resolve(r);
    }
}
