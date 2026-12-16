package io.github.colaonsdag.gryf;

import android.os.Bundle;
import androidx.activity.EdgeToEdge;
import com.getcapacitor.BridgeActivity;

public class MainActivity extends BridgeActivity {

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        // Wtyczki aplikacji rejestrujemy przed super.onCreate, bo tam powstaje most do strony.
        registerPlugin(GryfPliki.class);
        super.onCreate(savedInstanceState);
        EdgeToEdge.enable(this);
    }
}
