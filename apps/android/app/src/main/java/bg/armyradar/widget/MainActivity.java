package bg.armyradar.widget;
import android.app.Activity;
import android.os.Bundle;
import android.content.Intent;
import android.net.Uri;
import android.widget.Button;
import android.widget.LinearLayout;
public class MainActivity extends Activity {
 public void onCreate(Bundle b) {super.onCreate(b);
  LinearLayout box=new LinearLayout(this); box.setOrientation(1); box.setPadding(32,64,32,32); setContentView(box);
  android.widget.TextView info=new android.widget.TextView(this); info.setText("Добави „Армейски радар“ от менюто с джаджи на началния екран."); info.setTextSize(20); box.addView(info);
  Button open=new Button(this); open.setText("Отвори сайта"); box.addView(open);
  open.setOnClickListener(v->startActivity(new Intent(Intent.ACTION_VIEW,Uri.parse("https://todo7ov.github.io/armeyski-radar/"))));
 }
}
