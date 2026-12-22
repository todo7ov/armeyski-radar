package bg.armyradar.widget;
import android.app.PendingIntent;
import android.appwidget.AppWidgetManager;
import android.appwidget.AppWidgetProvider;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.graphics.Bitmap;
import android.graphics.BitmapFactory;
import android.net.Uri;
import android.view.View;
import android.widget.RemoteViews;
import org.json.JSONArray;
import org.json.JSONObject;
import java.io.*;
import java.net.*;
import java.util.concurrent.*;
import java.text.NumberFormat;
import java.util.Locale;

public class RadarWidget extends AppWidgetProvider {
 protected String preferredMode(){return "auto";}
 static final String SITE="https://todo7ov.github.io/armeyski-radar/";
 static final ExecutorService POOL=Executors.newCachedThreadPool();
 static byte[] read(String url) throws Exception {
  HttpURLConnection c=(HttpURLConnection)new URL(url).openConnection();
  c.setConnectTimeout(4000);c.setReadTimeout(4000);c.setUseCaches(false);
  try(InputStream in=c.getInputStream();ByteArrayOutputStream out=new ByteArrayOutputStream()){
   byte[] b=new byte[4096];int n;while((n=in.read(b))!=-1)out.write(b,0,n);return out.toByteArray();
  }finally{c.disconnect();}
 }
 static String bundled(Context c) throws Exception {
  try(InputStream in=c.getAssets().open("widget-feed.json");ByteArrayOutputStream out=new ByteArrayOutputStream()){
   byte[] b=new byte[4096];int n;while((n=in.read(b))!=-1)out.write(b,0,n);return out.toString("UTF-8");
  }
 }
 public void onUpdate(Context c,AppWidgetManager m,int[] ids){
  SharedPreferences prefs=c.getSharedPreferences("widget",0);
  SharedPreferences.Editor e=prefs.edit();
  for(int id:ids)if(!prefs.contains("mode"+id))e.putString("mode"+id,preferredMode());
  e.apply();refresh(c,ids);
 }
 public void onReceive(Context c,Intent i){
  if("bg.armyradar.REFRESH".equals(i.getAction())){
   int id=i.getIntExtra(AppWidgetManager.EXTRA_APPWIDGET_ID,AppWidgetManager.INVALID_APPWIDGET_ID);
   if(id!=AppWidgetManager.INVALID_APPWIDGET_ID)refresh(c,new int[]{id});
  }else super.onReceive(c,i);
 }
 public void onDeleted(Context c,int[] ids){
  SharedPreferences.Editor e=c.getSharedPreferences("widget",0).edit();
  for(int id:ids){e.remove("mode"+id);new File(c.getFilesDir(),"photo"+id+".png").delete();}e.apply();
 }
 void refresh(Context context,int[] ids){
  Context c=context.getApplicationContext();PendingResult pending=goAsync();
  POOL.execute(()->{
   try{
    CompletableFuture<String> ft=CompletableFuture.supplyAsync(()->{try{return new String(read(SITE+"widget-feed.json"),"UTF-8");}catch(Exception e){return null;}},POOL);
    CompletableFuture<String> dt=CompletableFuture.supplyAsync(()->{try{return new String(read(SITE+"data.json"),"UTF-8");}catch(Exception e){return null;}},POOL);
    String feed=ft.get(6,TimeUnit.SECONDS),data=dt.get(6,TimeUnit.SECONDS);
    SharedPreferences prefs=c.getSharedPreferences("widget",0);
    if(feed==null)feed=prefs.getString("feed",null);
    if(feed==null)feed=bundled(c);else prefs.edit().putString("feed",feed).apply();
    JSONObject f=new JSONObject(feed),d=data==null?null:new JSONObject(data);
    long day=System.currentTimeMillis()/86400000L;
    JSONArray facts=f.getJSONArray("facts"),photos=f.getJSONArray("gallery");
    JSONObject fact=facts.getJSONObject((int)(day%facts.length()));
    JSONObject photo=photos.getJSONObject((int)(day%photos.length()));
    Bitmap bitmap=null;boolean needsPhoto=false;
    for(int id:ids)if("photo".equals(prefs.getString("mode"+id,"auto")))needsPhoto=true;
    if(needsPhoto)try{
     byte[] b;
     try{b=read(SITE+photo.getString("path"));}catch(Exception offline){
      try(InputStream in=c.getAssets().open("photos/"+new File(photo.getString("path")).getName());ByteArrayOutputStream out=new ByteArrayOutputStream()){
       byte[] buf=new byte[4096];int n;while((n=in.read(buf))!=-1)out.write(buf,0,n);b=out.toByteArray();
      }
     }
     BitmapFactory.Options opts=new BitmapFactory.Options();opts.inJustDecodeBounds=true;BitmapFactory.decodeByteArray(b,0,b.length,opts);
     opts.inSampleSize=1;while(opts.outWidth/opts.inSampleSize>800)opts.inSampleSize*=2;
     opts.inJustDecodeBounds=false;bitmap=BitmapFactory.decodeByteArray(b,0,b.length,opts);
     if(bitmap!=null&&bitmap.getWidth()>480){int h=Math.max(1,bitmap.getHeight()*480/bitmap.getWidth());bitmap=Bitmap.createScaledBitmap(bitmap,480,h,true);}
    }catch(Exception ignored){}
    for(int id:ids){
     String mode=prefs.getString("mode"+id,"auto"),title,body,url=SITE;
     boolean home=false;JSONObject m=d==null?null:d.optJSONObject("match");
     if(m!=null&&!m.optBoolean("postponed")&&m.optString("home").contains("ЦСКА")&&m.optString("venue").contains("Българска армия")&&!m.isNull("kick")){
      try{home=java.time.OffsetDateTime.parse(m.getString("kick")).toInstant().toEpochMilli()>System.currentTimeMillis();}catch(Exception ignored){}
     }
     if("photo".equals(mode)){
      title="СНИМКА НА ДЕНЯ";body=photo.getString("title");
      File file=new File(c.getFilesDir(),"photo"+id+".png");
      if(bitmap!=null)try(FileOutputStream out=new FileOutputStream(file)){bitmap.compress(Bitmap.CompressFormat.PNG,90,out);prefs.edit().putString("photoTitle"+id,body).apply();}
      else body=prefs.getString("photoTitle"+id,"Снимката временно не е налична.");
     }else if("auto".equals(mode)&&home){
      title="ДОМАКИНСТВО";int cap=(m.optString("comp").contains("Лига на конференциите")?f.getJSONObject("capacity").getInt("uefa"):f.getJSONObject("capacity").getInt("league"));
      int sold=d.optInt("estSold",0);
      body=m.optString("home")+" – "+m.optString("away")+"\n"+(sold>0?"Оценка билети: "+Math.min(100,Math.round(sold*100f/cap))+"% · "+NumberFormat.getIntegerInstance(new Locale("bg","BG")).format(sold)+" / "+cap:"Няма обявена бройка билети.");
     }else{
      title="ФАКТ НА ДЕНЯ";body=fact.getString("text");url=fact.optString("source",SITE);
     }
     render(c,id,title,body,url,"photo".equals(mode)); 
    }
   }catch(Exception e){for(int id:ids)render(c,id,"АРМЕЙСКИ РАДАР","Няма връзка с данните.",SITE,false);}
   finally{pending.finish();}
  });
 }
 static void render(Context c,int id,String title,String body,String url,boolean photo){
  RemoteViews v=new RemoteViews(c.getPackageName(),R.layout.widget);
  v.setTextViewText(R.id.heading,title);v.setTextViewText(R.id.body,body);
  File file=new File(c.getFilesDir(),"photo"+id+".png");Bitmap b=photo?BitmapFactory.decodeFile(file.getPath()):null;
  v.setViewVisibility(R.id.photo,b==null?View.GONE:View.VISIBLE);if(b!=null)v.setImageViewBitmap(R.id.photo,b);
  Intent open=new Intent(Intent.ACTION_VIEW,Uri.parse(url));
  v.setOnClickPendingIntent(R.id.body,PendingIntent.getActivity(c,id,open,PendingIntent.FLAG_IMMUTABLE|PendingIntent.FLAG_UPDATE_CURRENT));
  Intent update=new Intent(c,RadarWidget.class).setAction("bg.armyradar.REFRESH").putExtra(AppWidgetManager.EXTRA_APPWIDGET_ID,id);
  v.setOnClickPendingIntent(R.id.update,PendingIntent.getBroadcast(c,id,update,PendingIntent.FLAG_IMMUTABLE|PendingIntent.FLAG_UPDATE_CURRENT));
  AppWidgetManager.getInstance(c).updateAppWidget(id,v);
 }
}
