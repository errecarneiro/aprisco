package app.aprisco.igreja;

import android.os.Bundle;

import com.getcapacitor.BridgeActivity;

public class MainActivity extends BridgeActivity {
    @Override
    public void onCreate(Bundle savedInstanceState) {
        // atualização do app por dentro dele (InstaladorPlugin)
        registerPlugin(InstaladorPlugin.class);
        super.onCreate(savedInstanceState);
    }
}
