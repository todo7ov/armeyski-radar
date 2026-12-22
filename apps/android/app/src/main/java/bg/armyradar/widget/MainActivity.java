package bg.armyradar.widget;
import android.app.Activity;
import android.appwidget.AppWidgetManager;
import android.content.ComponentName;
import android.content.SharedPreferences;
import android.graphics.BitmapFactory;
import android.graphics.Color;
import android.os.Bundle;
import android.view.View;
import android.widget.*;
import org.json.*;
import java.io.InputStream;

public class MainActivity extends Activity {
 LinearLayout box; TextView match,fact,caption; ImageView photo;
 JSONObject feed; int photoIndex;
 public void onCreate(Bundle b){super.onCreate(b);
  ScrollView scroll=new ScrollView(this);scroll.setBackgroundColor(Color.rgb(45,5,15));setContentView(scroll);
  box=new LinearLayout(this);box.setOrientation(1);box.setPadding(24,40,24,24);scroll.addView(box);
  label("АРМЕЙСКИ РАДАР",24,0xffff94a5);
  match=label("Зареждане на мача…",18,Color.WHITE);
  fact=label("",17,Color.WHITE);
  photo=new ImageView(this);photo.setScaleType(ImageView.ScaleType.FIT_CENTER);box.addView(photo,new LinearLayout.LayoutParams(-1,260));
  caption=label("",14,0xffffb9c5);
  Button next=button("Следваща снимка");next.setOnClickListener(v->{photoIndex++;showPhoto();});
  label("Добави джаджа",20,0xffff94a5);
  String[] names={"Автоматично","Факт на деня","Снимка на деня"},modes={"auto","fact","photo"};
  for(int i=0;i<names.length;i++){final String mode=modes[i];Button btn=button(names[i]);
   btn.setOnClickListener(v->pin(mode));}
  label("Можеш да добавиш джаджа и от менюто на началния екран.",14,0xffffb9c5);
  try{feed=new JSONObject(RadarWidget.bundled(this));photoIndex=(int)(System.currentTimeMillis()/86400000L%feed.getJSONArray("gallery").length());showDaily();}catch(Exception ignored){}
  RadarWidget.POOL.execute(()->{
   try{JSONObject d=new JSONObject(new String(RadarWidget.read(RadarWidget.SITE+"data.json"),"UTF-8"));
    JSONObject m=d.getJSONObject("match");String t=m.getString("home")+" – "+m.getString("away")+"\n"+(m.optBoolean("postponed")?"Отложен · дата предстои":m.optString("comp"));
    runOnUiThread(()->match.setText(t));
   }catch(Exception e){runOnUiThread(()->match.setText("Няма връзка с данните."));}
   try{JSONObject f=new JSONObject(new String(RadarWidget.read(RadarWidget.SITE+"widget-feed.json"),"UTF-8"));
    runOnUiThread(()->{feed=f;showDaily();});}catch(Exception ignored){}
  });
 }
 TextView label(String t,int size,int color){TextView v=new TextView(this);v.setText(t);v.setTextSize(size);v.setTextColor(color);v.setPadding(0,12,0,12);box.addView(v);return v;}
 Button button(String t){Button b=new Button(this);b.setText(t);box.addView(b);return b;}
 void showDaily(){try{JSONArray a=feed.getJSONArray("facts");fact.setText("Факт на деня\n"+a.getJSONObject((int)(System.currentTimeMillis()/86400000L%a.length())).getString("text"));showPhoto();}catch(Exception ignored){}}
 void showPhoto(){try{JSONArray a=feed.getJSONArray("gallery");JSONObject p=a.getJSONObject(photoIndex%a.length());
  String file=new java.io.File(p.getString("path")).getName();
  try(InputStream in=getAssets().open("photos/"+file)){photo.setImageBitmap(BitmapFactory.decodeStream(in));}
  caption.setText(p.getString("title"));}catch(Exception ignored){}}
 void pin(String mode){AppWidgetManager m=AppWidgetManager.getInstance(this);
  if(!m.isRequestPinAppWidgetSupported()){Toast.makeText(this,"Добави джаджата от началния екран.",Toast.LENGTH_LONG).show();return;}
  Class<?> provider=mode.equals("fact")?FactWidget.class:mode.equals("photo")?PhotoWidget.class:RadarWidget.class;
  m.requestPinAppWidget(new ComponentName(this,provider),null,null);
 }
}
