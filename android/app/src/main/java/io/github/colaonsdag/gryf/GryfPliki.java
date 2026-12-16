package io.github.colaonsdag.gryf;

import android.app.Activity;
import android.content.ContentResolver;
import android.content.ContentValues;
import android.content.Intent;
import android.net.Uri;
import android.os.Build;
import android.os.Environment;
import android.provider.MediaStore;
import androidx.activity.result.ActivityResult;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.ActivityCallback;
import com.getcapacitor.annotation.CapacitorPlugin;
import java.io.IOException;
import java.io.OutputStream;
import java.nio.charset.StandardCharsets;

// Zapis kopii postępów do pliku. WebView w aplikacji nie pobiera plików z linków (<a download>),
// więc strona prosi o zapis tę wtyczkę: Android 10+ zapisuje prosto do „Pobranych”,
// Android 8–9 otwiera systemowe okno „Zapisz” (bez dodatkowych uprawnień).
@CapacitorPlugin(name = "GryfPliki")
public class GryfPliki extends Plugin {

    private static final String TYP = "application/json";

    @PluginMethod
    public void zapisz(PluginCall call) {
        String nazwa = call.getString("nazwa", "gryf-kopia.json");
        String tekst = call.getString("tekst");
        if (tekst == null) {
            call.reject("Brak treści pliku");
            return;
        }
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q) {
            ContentResolver pliki = getContext().getContentResolver();
            Uri plik = null;
            try {
                ContentValues opis = new ContentValues();
                opis.put(MediaStore.MediaColumns.DISPLAY_NAME, nazwa);
                opis.put(MediaStore.MediaColumns.MIME_TYPE, TYP);
                opis.put(MediaStore.MediaColumns.RELATIVE_PATH, Environment.DIRECTORY_DOWNLOADS);
                plik = pliki.insert(MediaStore.Downloads.EXTERNAL_CONTENT_URI, opis);
                if (plik == null) throw new IOException("Nie można utworzyć pliku w Pobranych");
                zapiszDo(plik, tekst);
                call.resolve();
            } catch (Exception blad) {
                // Nie zostawiamy pustego pliku w Pobranych.
                if (plik != null) {
                    try {
                        pliki.delete(plik, null, null);
                    } catch (Exception ignorowany) {
                        // trudno: plik zostanie pusty
                    }
                }
                call.reject("Nie udało się zapisać pliku", blad);
            }
            return;
        }
        Intent wybor = new Intent(Intent.ACTION_CREATE_DOCUMENT);
        wybor.addCategory(Intent.CATEGORY_OPENABLE);
        wybor.setType(TYP);
        wybor.putExtra(Intent.EXTRA_TITLE, nazwa);
        startActivityForResult(call, wybor, "poWyborzeMiejsca");
    }

    @ActivityCallback
    private void poWyborzeMiejsca(PluginCall call, ActivityResult wynik) {
        if (call == null) return;
        try {
            Intent dane = wynik.getData();
            Uri plik = dane != null ? dane.getData() : null;
            if (wynik.getResultCode() != Activity.RESULT_OK || plik == null) {
                call.reject("Zapis anulowany");
                return;
            }
            try {
                zapiszDo(plik, call.getString("tekst"));
                call.resolve();
            } catch (Exception blad) {
                call.reject("Nie udało się zapisać pliku", blad);
            }
        } finally {
            // Zapisane wywołanie (z całą kopią) trafiałoby inaczej do stanu aplikacji przy każdym jej schowaniu.
            getBridge().releaseCall(call);
        }
    }

    private void zapiszDo(Uri plik, String tekst) throws IOException {
        ContentResolver pliki = getContext().getContentResolver();
        try (OutputStream wyjscie = pliki.openOutputStream(plik)) {
            if (wyjscie == null) throw new IOException("Brak dostępu do pliku");
            wyjscie.write(tekst.getBytes(StandardCharsets.UTF_8));
        }
    }
}
