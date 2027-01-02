import * as WebPush from "@portable/web-push";

const SITE_ORIGIN = "https://todo7ov.github.io";
function json(data, status=200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      "content-type": "application/json; charset=utf-8",
      "access-control-allow-origin": SITE_ORIGIN,
      "access-control-allow-methods": "GET, POST, OPTIONS",
      "access-control-allow-headers": "content-type",
      "cache-control": "no-store"
    }
  });
}

function corsOptions() {
  return new Response(null, {
    status: 204,
    headers: {
      "access-control-allow-origin": SITE_ORIGIN,
      "access-control-allow-methods": "GET, POST, OPTIONS",
      "access-control-allow-headers": "content-type",
      "access-control-max-age": "86400"
    }
  });
}

async function hashEndpoint(endpoint) {
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(endpoint));
  return [...new Uint8Array(digest)].map(x => x.toString(16).padStart(2, "0")).join("");
}

// Generate the VAPID pair once and keep it only in the private Worker KV namespace.
 // The private key is never returned by any HTTP endpoint.
const VAPID_STATE_KEY = "private:vapid-keypair-v1";
async function vapid(env) {
  let keys = await env.SUBSCRIPTIONS.get(VAPID_STATE_KEY, "json");
  if (!keys?.publicKey || !keys?.privateKey) {
    const generated = await WebPush.generateVapidKeys();
    const candidate = { publicKey: generated.publicKey, privateKey: generated.privateKey };
    await env.SUBSCRIPTIONS.put(VAPID_STATE_KEY, JSON.stringify(candidate));
    keys = await env.SUBSCRIPTIONS.get(VAPID_STATE_KEY, "json") || candidate;
  }
  return {
    subject: "https://todo7ov.github.io/armeyski-radar/",
    publicKey: keys.publicKey,
    privateKey: keys.privateKey
  };
}

const quizPrompts = {
  10: ["Добро утро, армейци! ☀️", "Днешните 10 въпроса за ЦСКА те чакат. Започни деня с куиза!"],
  12: ["Обедна пауза за ЦСКА ⚽", "Колко от 10 ще познаеш днес? Провери знанията си в дневния куиз."],
  14: ["Познаваш ли историята на ЦСКА?", "Провери какво помниш за любимия отбор в днешния куиз."],
  17: ["Време за дневния куиз!", "Отвори куиза и виж дали ще направиш 10 от 10 преди вечерта."],
  19: ["Остава време до полунощ 🌙", "Завърши дневния куиз за ЦСКА, преди да се сменят въпросите."]
};

function quizClock(time) {
  const parts = new Intl.DateTimeFormat("en-GB", {
    timeZone: "Europe/Sofia", year: "numeric", month: "2-digit", day: "2-digit",
    hour: "2-digit", minute: "2-digit", hourCycle: "h23"
  }).formatToParts(time);
  const {year, month, day, hour, minute} = Object.fromEntries(parts.map(p => [p.type, p.value]));
  const date = year + "-" + month + "-" + day;
  const yesterday = new Date(Date.parse(date) - 86400000).toISOString().slice(0, 10);
  return {date, yesterday, hour: Number(hour), minute: Number(minute)};
}

async function clearQuiz(env,id) {
  const {date,yesterday} = quizClock(Date.now());
  await Promise.all([date,yesterday].map(day => env.SUBSCRIPTIONS.delete("quiz:"+day+":"+id)));
}

async function recordQuiz(request, env) {
  const {endpoint, auth, day} = await request.json().catch(() => null) || {};
  const {date, yesterday} = quizClock(Date.now());
  if (typeof endpoint !== "string" || !endpoint.startsWith("https://") || !auth || (day !== date && day !== yesterday)) {
    return json({error: "Invalid quiz completion"}, 400);
  }
  const id = await hashEndpoint(endpoint);
  const sub = await env.SUBSCRIPTIONS.get("sub:" + id, "json");
  if (!sub?.quizOptIn || sub.keys?.auth !== auth) return json({error: "Unknown subscription"}, 403);
  await env.SUBSCRIPTIONS.put("quiz:" + day + ":" + id, "done", {expirationTtl: 172800});
  return json({ok: true});
}

async function remindQuiz(env, time) {
  const slot = quizClock(time);
  const {date, hour, minute} = slot;
  if (!quizPrompts[hour] || minute !== 0 || (date === "2027-01-02" && hour === 10)) return;
  const [title, body] = quizPrompts[hour];
  return sendToAll(env, {title, body, url: "https://todo7ov.github.io/armeyski-radar/games.html#daily-quiz"}, "quiz:" + date + ":" + hour, slot);
}

async function sendToAll(env, message, campaignKey, slot) {
  const vapidKeys = await vapid(env);
  let cursor;
  let total = 0;
  let sent = 0;
  let removed = 0;
  let failed = 0;
  let skipped = 0;
  do {
    const page = await env.SUBSCRIPTIONS.list({ prefix: "sub:", cursor, limit: 100 });
    for (const key of page.keys) {
      total++;
      const deliveryKey = campaignKey
        ? "delivery:" + campaignKey + ":" + key.name.slice(4)
        : null;
      if (deliveryKey && await env.SUBSCRIPTIONS.get(deliveryKey)) {
        skipped++;
        continue;
      }
      const raw = await env.SUBSCRIPTIONS.get(key.name);
      if (!raw) continue;
      const prefs = JSON.parse(raw);
      if (slot && prefs.quizOptIn === null && !prefs.includesQuiz) { skipped++; continue; }
      let payload = message;
      if (slot && prefs.quizOptIn) {
        const id = key.name.slice(4);
        if (await env.SUBSCRIPTIONS.get("quiz:" + slot.date + ":" + id)) {
          skipped++;
          continue;
        }
        if (slot.hour >= 17 && await env.SUBSCRIPTIONS.get("quiz:" + slot.yesterday + ":" + id)) {
          payload = slot.hour === 17
            ? { ...message, title: "🔥 Продължи серията си!", body: "Вчера се справи. Завърши и днешния куиз, за да запазиш серията си." }
            : { ...message, title: "🔥 Серията ти е в риск!", body: "Завърши куиза до полунощ, за да не изгубиш серията си." };
        }
      }
      try {
        const subscription = JSON.parse(raw);
        const result = await WebPush.send({
          subscription,
          payload: JSON.stringify(payload),
          vapid: vapidKeys,
          ttl: slot ? 900 : 3600,
          urgency: "high"
        });
        if (result.kind === "gone") {
          await env.SUBSCRIPTIONS.delete(key.name);
          removed++;
          if (deliveryKey && !slot) await env.SUBSCRIPTIONS.put(deliveryKey, "gone", {expirationTtl:172800});
        } else {
          sent++;
          if (deliveryKey) await env.SUBSCRIPTIONS.put(deliveryKey, new Date().toISOString(), {expirationTtl: slot ? 86400 : 172800});
        }
      } catch (error) {
        const status = Number(error?.status || error?.response?.status || 0);
        if (status === 404 || status === 410 || error?.name === "InvalidInputError") {
          await env.SUBSCRIPTIONS.delete(key.name);
          removed++;
          if (deliveryKey && !slot) await env.SUBSCRIPTIONS.put(deliveryKey, "gone", {expirationTtl:172800});
        } else {
          failed++;
          console.error("Push send failed", status);
        }
      }
    }
    cursor = page.list_complete ? undefined : page.cursor;
  } while (cursor);
  const summary = { campaignKey: campaignKey || null, total, sent, removed, failed, skipped };
  console.log("Push delivery", summary);
  return summary;
}

async function runCampaign(env, campaignKey, message) {
  const startedAt = await env.SUBSCRIPTIONS.get(campaignKey);
  if (startedAt && Date.now() - Date.parse(startedAt) > 24 * 60 * 60 * 1000) {
    return;
  }
  if (!startedAt) await env.SUBSCRIPTIONS.put(campaignKey, new Date().toISOString());
  const result = await sendToAll(env, message, campaignKey);
  console.log("Push campaign progress", {
    campaignKey,
    sent: result.sent,
    failed: result.failed,
    skipped: result.skipped,
    total: result.total
  });
}


export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    if (request.method === "OPTIONS") return corsOptions();

    // Public, read-only health check must also work from monitoring tools and address bar.
    if (request.method === "GET" && url.pathname === "/health") {
      return json({ ok: true, service: "armeyski-radar-push" });
    }

    if (request.headers.get("origin") !== SITE_ORIGIN) return json({ error: "Origin not allowed" }, 403);

    if (request.method === "GET" && url.pathname === "/config") {
      try {
        const keys = await vapid(env);
        return json({ publicKey: keys.publicKey });
      } catch (error) {
        console.error("VAPID initialization failed", String(error));
        return json({ error: "Push initialization failed" }, 503);
      }
    }

    if (request.method === "POST" && url.pathname === "/quiz-complete") return recordQuiz(request, env);

    if (request.method === "POST" && url.pathname === "/subscribe") {
      try {
        const subscription = await request.json();
        if (!subscription?.endpoint?.startsWith("https://") || !subscription?.keys?.p256dh || !subscription?.keys?.auth) {
          return json({ error: "Invalid push subscription" }, 400);
        }
        const id = await hashEndpoint(subscription.endpoint);
        const {endpoint, keys:{auth,p256dh}} = subscription;
        const old = await env.SUBSCRIPTIONS.get("sub:" + id, "json");
        if (old && old.keys.auth !== auth) return json({error:"Subscription mismatch"},403);
        const quizOptIn = subscription.quizOptIn === true ? new Date().toISOString() : null;
        await env.SUBSCRIPTIONS.put("sub:" + id, JSON.stringify({endpoint,keys:{auth,p256dh},quizOptIn,includesQuiz:true,updatedAt:new Date().toISOString()}));
        if (!quizOptIn) await clearQuiz(env,id);
        return json({ ok: true });
      } catch (error) {
        return json({ error: String(error) }, 400);
      }
    }

    if (request.method === "POST" && url.pathname === "/unsubscribe") {
      try {
        const body = await request.json();
        if (!body?.endpoint?.startsWith("https://")) return json({ error: "Invalid endpoint" }, 400);
        const id = await hashEndpoint(body.endpoint);
        await env.SUBSCRIPTIONS.delete("sub:" + id);
        await clearQuiz(env,id);
        return json({ ok: true });
      } catch (error) {
        return json({ error: String(error) }, 400);
      }
    }

    return json({ error: "Not found" }, 404);
  },

  async scheduled(controller, env, ctx) {
    ctx.waitUntil(remindQuiz(env,controller.scheduledTime));
  }
};
