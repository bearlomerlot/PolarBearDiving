package com.polarbeardiving.app;

import android.content.Intent;
import android.net.Uri;
import android.os.Build;
import android.os.Environment;
import android.provider.Settings;
import androidx.core.content.FileProvider;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import java.io.File;
import java.io.FileOutputStream;
import java.io.InputStream;
import java.net.HttpURLConnection;
import java.net.URL;

@CapacitorPlugin(name = "AppUpdater")
public class AppUpdaterPlugin extends Plugin {

    private void deleteLeftoverUpdateApks() {
        try {
            File extDir = getContext().getExternalFilesDir(Environment.DIRECTORY_DOWNLOADS);
            if (extDir != null) {
                File f = new File(extDir, "PolarBearDiving_update.apk");
                if (f.exists()) f.delete();
            }
            File cacheDir = getContext().getCacheDir();
            if (cacheDir != null) {
                File f = new File(cacheDir, "PolarBearDiving_update.apk");
                if (f.exists()) f.delete();
            }
        } catch (Exception ignored) {
            // Best-effort cleanup after install
        }
    }

    @Override
    public void load() {
        super.load();
        deleteLeftoverUpdateApks();
    }

    @PluginMethod
    public void cleanupUpdateApk(PluginCall call) {
        deleteLeftoverUpdateApks();
        JSObject res = new JSObject();
        res.put("cleaned", true);
        call.resolve(res);
    }

    private HttpURLConnection openWithRedirects(String urlStr) throws Exception {
        String currentUrl = urlStr;
        for (int hop = 0; hop < 8; hop++) {
            URL url = new URL(currentUrl);
            HttpURLConnection conn = (HttpURLConnection) url.openConnection();
            conn.setInstanceFollowRedirects(false);
            conn.setRequestProperty("User-Agent", "PolarBearDiving-Android-Updater");
            conn.setConnectTimeout(15000);
            conn.setReadTimeout(30000);
            conn.connect();
            int code = conn.getResponseCode();
            if (code == HttpURLConnection.HTTP_MOVED_PERM ||
                code == HttpURLConnection.HTTP_MOVED_TEMP ||
                code == HttpURLConnection.HTTP_SEE_OTHER ||
                code == 307 || code == 308) {
                String location = conn.getHeaderField("Location");
                conn.disconnect();
                if (location == null || location.isEmpty()) {
                    throw new Exception("Redirect missing Location header");
                }
                currentUrl = new URL(url, location).toString();
                continue;
            }
            if (code < 200 || code >= 300) {
                conn.disconnect();
                throw new Exception("HTTP " + code);
            }
            return conn;
        }
        throw new Exception("Too many redirects");
    }

    @PluginMethod
    public void downloadAndInstall(PluginCall call) {
        String urlStr = call.getString("url");
        if (urlStr == null || urlStr.isEmpty()) {
            call.reject("Missing APK url");
            return;
        }

        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O &&
            !getContext().getPackageManager().canRequestPackageInstalls()) {
            Intent permIntent = new Intent(Settings.ACTION_MANAGE_UNKNOWN_APP_SOURCES);
            permIntent.setData(Uri.parse("package:" + getContext().getPackageName()));
            permIntent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
            getActivity().runOnUiThread(() -> getContext().startActivity(permIntent));
            JSObject res = new JSObject();
            res.put("needsPermission", true);
            call.resolve(res);
            return;
        }

        new Thread(() -> {
            HttpURLConnection conn = null;
            try {
                File dir = getContext().getExternalFilesDir(Environment.DIRECTORY_DOWNLOADS);
                if (dir == null) dir = getContext().getCacheDir();
                if (!dir.exists()) dir.mkdirs();
                File apkFile = new File(dir, "PolarBearDiving_update.apk");
                if (apkFile.exists()) apkFile.delete();

                conn = openWithRedirects(urlStr);
                long totalBytes = conn.getContentLengthLong();
                if (totalBytes <= 0) {
                    totalBytes = 49L * 1024L * 1024L; // fallback estimate (~49 MB) so progress bar stays smooth
                }

                InputStream in = conn.getInputStream();
                FileOutputStream out = new FileOutputStream(apkFile);

                byte[] buf = new byte[32768];
                long downloaded = 0;
                int lastPct = -1;
                long lastEmitBytes = 0;
                int len;
                while ((len = in.read(buf)) != -1) {
                    out.write(buf, 0, len);
                    downloaded += len;
                    int pct = (int) Math.min(99, (downloaded * 100L) / totalBytes);
                    if (pct != lastPct || downloaded - lastEmitBytes >= 524288) {
                        lastPct = pct;
                        lastEmitBytes = downloaded;
                        JSObject ev = new JSObject();
                        ev.put("percent", pct);
                        ev.put("downloadedMb", Math.round((downloaded / (1024.0 * 1024.0)) * 10.0) / 10.0);
                        ev.put("totalMb", Math.round((totalBytes / (1024.0 * 1024.0)) * 10.0) / 10.0);
                        notifyListeners("updateProgress", ev);
                    }
                }
                out.flush();
                out.close();
                in.close();
                conn.disconnect();
                conn = null;

                JSObject doneEv = new JSObject();
                doneEv.put("percent", 100);
                doneEv.put("downloadedMb", Math.round((downloaded / (1024.0 * 1024.0)) * 10.0) / 10.0);
                doneEv.put("totalMb", Math.round((downloaded / (1024.0 * 1024.0)) * 10.0) / 10.0);
                notifyListeners("updateProgress", doneEv);

                Uri apkUri = FileProvider.getUriForFile(
                    getContext(),
                    getContext().getPackageName() + ".fileprovider",
                    apkFile
                );
                Intent intent = new Intent(Intent.ACTION_VIEW);
                intent.setDataAndType(apkUri, "application/vnd.android.package-archive");
                intent.addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION | Intent.FLAG_ACTIVITY_NEW_TASK);
                getActivity().runOnUiThread(() -> getContext().startActivity(intent));

                JSObject res = new JSObject();
                res.put("started", true);
                call.resolve(res);
            } catch (Exception e) {
                if (conn != null) conn.disconnect();
                call.reject("In-app update failed: " + e.getMessage());
            }
        }).start();
    }
}
