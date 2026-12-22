package bg.armyradar.widget;
import android.app.Activity;
import android.os.Bundle;
import android.widget.TextView;
import android.widget.LinearLayout;
public class MainActivity extends Activity {
 public void onCreate(Bundle b){super.onCreate(b);
  LinearLayout box=new LinearLayout(this);box.setOrientation(1);box.setPadding(32,64,32,32);setContentView(box);
  TextView info=new TextView(this);info.setText("Армейски радар\n\nДобави джаджата от менюто на началния екран. Избери автоматичен режим, факт или снимка. Можеш да добавиш няколко джаджи.");info.setTextSize(20);box.addView(info);
 }
}
