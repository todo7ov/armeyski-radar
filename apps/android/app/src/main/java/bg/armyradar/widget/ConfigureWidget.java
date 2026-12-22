package bg.armyradar.widget;
import android.app.Activity;
import android.appwidget.AppWidgetManager;
import android.content.Intent;
import android.os.Bundle;
import android.widget.Button;
import android.widget.LinearLayout;
import android.widget.TextView;
public class ConfigureWidget extends Activity {
 int id=AppWidgetManager.INVALID_APPWIDGET_ID;
 public void onCreate(Bundle b){super.onCreate(b);setResult(RESULT_CANCELED);
  if(getIntent().getExtras()!=null)id=getIntent().getExtras().getInt(AppWidgetManager.EXTRA_APPWIDGET_ID,AppWidgetManager.INVALID_APPWIDGET_ID);
  if(id==AppWidgetManager.INVALID_APPWIDGET_ID){finish();return;}
  LinearLayout box=new LinearLayout(this);box.setOrientation(1);box.setPadding(24,48,24,24);setContentView(box);
  TextView title=new TextView(this);title.setText("Какво да показва джаджата?");title.setTextSize(22);box.addView(title);
  String[] labels={"Автоматично · домакинство или факт","Факт на деня","Снимка на стадиона"};
  String[] modes={"auto","fact","photo"};
  for(int n=0;n<labels.length;n++){final String mode=modes[n];Button btn=new Button(this);btn.setText(labels[n]);box.addView(btn);
   btn.setOnClickListener(v->{getSharedPreferences("widget",0).edit().putString("mode"+id,mode).apply();
    Intent result=new Intent();result.putExtra(AppWidgetManager.EXTRA_APPWIDGET_ID,id);setResult(RESULT_OK,result);
    sendBroadcast(new Intent(this,RadarWidget.class).setAction("bg.armyradar.REFRESH").putExtra(AppWidgetManager.EXTRA_APPWIDGET_ID,id));finish();});
  }
 }
}
