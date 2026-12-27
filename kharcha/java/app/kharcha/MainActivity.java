package app.kharcha;

import android.app.Activity;
import android.content.ContentResolver;
import android.content.ContentValues;
import android.content.Intent;
import android.content.SharedPreferences;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.provider.MediaStore;
import android.util.AtomicFile;
import android.webkit.JavascriptInterface;
import android.webkit.WebView;

import org.json.JSONObject;

import java.io.ByteArrayOutputStream;
import java.io.File;
import java.io.FileNotFoundException;
import java.io.FileOutputStream;
import java.io.IOException;
import java.io.InputStream;
import java.io.OutputStream;
import java.nio.charset.StandardCharsets;

/** Shows assets/index.html and keeps its data in one private file. */
public class MainActivity extends Activity {
    private static final int EXPORT = 1, IMPORT = 2;
    private static final String BACKUP_NAME = "kharcha-backup.json";

    private WebView web;
    private File file;

    @Override
    protected void onCreate(Bundle saved) {
        super.onCreate(saved);
        file = new File(getFilesDir(), "kharcha.json");
        web = new WebView(this);
        web.getSettings().setJavaScriptEnabled(true);
        web.addJavascriptInterface(new Store(), "Store");
        setContentView(web);
        web.loadUrl("file:///android_asset/index.html");
    }

    private synchronized byte[] read() throws IOException {
        return new AtomicFile(file).readFully();
    }

    private synchronized void write(byte[] data) throws IOException {
        AtomicFile f = new AtomicFile(file);
        FileOutputStream out = f.startWrite();
        try {
            out.write(data);
            f.finishWrite(out);
        } catch (IOException e) {
            f.failWrite(out);
            throw e;
        }
    }

    /** Called from the page's JavaScript. */
    private class Store {
        @JavascriptInterface
        public String load() throws IOException {
            try {
                return new String(read(), StandardCharsets.UTF_8);
            } catch (FileNotFoundException firstRun) {
                return null;
            }
        }

        // shortcut: rewrites the whole file per entry, move to SQLite if it passes ~50,000 entries
        @JavascriptInterface
        public boolean save(String json) {
            try {
                write(json.getBytes(StandardCharsets.UTF_8));
                return true;
            } catch (IOException e) {
                return false;
            }
        }

        @JavascriptInterface
        public void exportFile() {
            pick(new Intent(Intent.ACTION_CREATE_DOCUMENT).setType("application/json")
                    .putExtra(Intent.EXTRA_TITLE, BACKUP_NAME), EXPORT);
        }

        @JavascriptInterface
        public void importFile() {
            pick(new Intent(Intent.ACTION_OPEN_DOCUMENT).setType("*/*"), IMPORT);
        }
    }

    private void pick(Intent intent, int request) {
        runOnUiThread(() -> {
            try {
                startActivityForResult(intent.addCategory(Intent.CATEGORY_OPENABLE), request);
            } catch (android.content.ActivityNotFoundException e) {
                js("toast('इस फ़ोन में फ़ाइल चुनने वाली ऐप नहीं मिली')");
            }
        });
    }

    @Override
    protected void onActivityResult(int request, int result, Intent data) {
        if (result != RESULT_OK || data == null || data.getData() == null) return;
        try {
            if (request == EXPORT) {
                copyTo(data.getData());
                js("toast('बैकअप सेव हो गया')");
            } else {
                try (InputStream in = getContentResolver().openInputStream(data.getData())) {
                    ByteArrayOutputStream buf = new ByteArrayOutputStream();
                    byte[] b = new byte[8192];
                    for (int n; (n = in.read(b)) > 0; ) buf.write(b, 0, n);
                    js("restore(" + JSONObject.quote(buf.toString("UTF-8")) + ")");
                }
            }
        } catch (IOException | RuntimeException e) {
            js("toast('फ़ाइल नहीं खुल पाई, दोबारा कोशिश करो')");
        }
    }

    private void copyTo(Uri uri) throws IOException {
        byte[] data = read();
        try (OutputStream out = getContentResolver().openOutputStream(uri, "wt")) {
            out.write(data);
        }
    }

    /** Leaving the app refreshes a copy in Downloads, which outlives an uninstall. */
    @Override
    protected void onStop() {
        super.onStop();
        SharedPreferences prefs = getPreferences(MODE_PRIVATE);
        long changed = file.lastModified();
        // Downloads needs a storage permission before Android 10; those phones have the manual backup button
        if (Build.VERSION.SDK_INT < 29 || changed == prefs.getLong("backedUp", 0)) return;
        String old = prefs.getString("backupUri", null);
        try {
            if (old != null) {
                copyTo(Uri.parse(old));
                prefs.edit().putLong("backedUp", changed).apply();
                return;
            }
        } catch (IOException | RuntimeException deletedByUser) {
            // fall through and make a new copy
        }
        try {
            ContentResolver cr = getContentResolver();
            ContentValues v = new ContentValues();
            v.put(MediaStore.MediaColumns.DISPLAY_NAME, BACKUP_NAME);
            v.put(MediaStore.MediaColumns.MIME_TYPE, "application/json");
            Uri uri = cr.insert(MediaStore.Downloads.EXTERNAL_CONTENT_URI, v);
            if (uri == null) return;
            copyTo(uri);
            prefs.edit().putString("backupUri", uri.toString()).putLong("backedUp", changed).apply();
        } catch (IOException | RuntimeException e) {
            // "backedUp" is unchanged, so the next onStop tries again
        }
    }

    @Override
    public void onBackPressed() {
        web.evaluateJavascript("goBack()", handled -> {
            if (!"true".equals(handled)) finish();
        });
    }

    private void js(String code) {
        web.evaluateJavascript(code, null);
    }
}
