package bg.armyradar.widget;
import android.app.PendingIntent;
import android.appwidget.AppWidgetManager;
import android.appwidget.AppWidgetProvider;
import android.content.ComponentName;
import android.content.Context;
import android.content.Intent;
import android.net.Uri;
import android.widget.RemoteViews;
import org.json.JSONObject;
import java.net.HttpURLConnection;
import java.net.URL;
import java.io.ByteArrayOutputStream;
import java.io.InputStream;
import java.text.DateFormat;
import java.util.Date;
public class RadarWidget extends AppWidgetProvider {
 static final String SITE="https://todo7ov.github.io/armeyski-radar/";
 public void onUpdate(Context c,AppWidgetManager m,int[] ids){ refresh(c); }
 public void onReceive(Context c,Intent i){super.onReceive(c,i); if ("bg.armyradar.REFRESH".equals(i.getAction())) refresh(c);}
 static void render(Context c,String title,String status){
  AppWidgetManager m=AppWidgetManager.getInstance(c);
  ComponentName component=new ComponentName(c,RadarWidget.class);
  RemoteViews v=new RemoteViews(c.getPackageName(),R.layout.widget);
  v.setTextViewText(R.id.match,title); v.setTextViewText(R.id.status,status);
  Intent open=new Intent(Intent.ACTION_VIEW,Uri.parse(SITE));
  v.setOnClickPendingIntent(R.id.match,PendingIntent.getActivity(c,0,open,PendingIntent.FLAG_IMMUTABLE|PendingIntent.FLAG_UPDATE_CURRENT));
  Intent update=new Intent(c,RadarWidget.class).setAction("bg.armyradar.REFRESH");
  v.setOnClickPendingIntent(R.id.update,PendingIntent.getBroadcast(c,1,update,PendingIntent.FLAG_IMMUTABLE|PendingIntent.FLAG_UPDATE_CURRENT));
  m.updateAppWidget(component,v);
 }
 void refresh(Context context){
  Context c=context.getApplicationContext(); PendingResult pending=goAsync();
  android.os.AsyncTask.THREAD_POOL_EXECUTOR.execute(()->{
   HttpURLConnection conn=null;
   try {
    conn=(HttpURLConnection)new URL(SITE+"data.json?t="+System.currentTimeMillis()).openConnection();
    conn.setConnectTimeout(8000);conn.setReadTimeout(8000);
    ByteArrayOutputStream out=new ByteArrayOutputStream();
    try(InputStream in=conn.getInputStream()){byte[] b=new byte[4096];int n;while((n=in.read(b))!=-1)out.write(b,0,n);}
    JSONObject m=new JSONObject(out.toString("UTF-8")).getJSONObject("match");
    String status=m.optBoolean("postponed")?"Отложен · дата предстои":(m.isNull("kick")?"Дата предстои":m.optString("kick"));
    String title=m.optString("home")+" – "+m.optString("away");
    c.getSharedPreferences("radar",0).edit().putString("title",title).putString("status",status).apply();
    render(c,title,status);
   }catch(Exception e){
    android.content.SharedPreferences p=c.getSharedPreferences("radar",0);
    render(c,p.getString("title","Армейски радар"),p.getString("status","Няма връзка")+" · няма обновяване");
   }finally{if(conn!=null)conn.disconnect();pending.finish();}
  });
 }
}
