# Background push notifications (Cloudflare)

This project uses GitHub Pages for the website and a Cloudflare Worker for scheduled ticket checks and Web Push delivery.

## 1. Create a KV namespace

In the Cloudflare dashboard:
1. Open **Workers & Pages → KV**.
2. Create a namespace named `RADAR_SUBSCRIPTIONS`.
3. Copy its namespace ID.

In `wrangler.toml`, replace `REPLACE_WITH_KV_NAMESPACE_ID` with that ID.

## 2. Generate VAPID keys locally

On a computer with Node.js 24+ installed, clone this repository and run:

```sh
npm install
node scripts/generate-vapid.mjs
```

The script prints three values. Use a real contact email for the subject. Do not commit the private key.

## 3. Deploy the Worker

From the repository folder:

```sh
npx wrangler login
npx wrangler deploy
```

When prompted, authorize Wrangler with your Cloudflare account.

Then add these Worker secrets (Cloudflare dashboard → Workers & Pages → armeyski-radar-push → Settings → Variables and Secrets):

- `VAPID_PUBLIC_KEY` — public key printed by the generator
- `VAPID_PRIVATE_KEY` — private key printed by the generator; mark as Secret
- `VAPID_SUBJECT` — `mailto:your-real-email@example.com`

The KV binding name must be exactly `SUBSCRIPTIONS`. The Cron trigger is configured for every five minutes.

## 4. Connect the website

After deployment, the Worker URL will look like:

`https://armeyski-radar-push.YOUR_ACCOUNT_SUBDOMAIN.workers.dev`

Open `index.html` and replace `YOUR_SUBDOMAIN` in the `PUSH_API` constant with your actual Cloudflare Workers subdomain. Commit that change to GitHub.

Check that opening `https://YOUR_WORKER_URL/health` returns JSON with `"ok":true`, and `/config` returns a public key.

## 5. Subscribe on each device

Open the radar in a supported browser, install it to the home screen if using a phone, and press **Включи известия при затворено приложение**. Allow notifications.

A browser subscription is stored separately for each device/browser. Repeat this step on each device where you want notifications.

## What it checks

The scheduled Worker reads the current match ID from the site's `data.json`, queries the public tickets API, and sends a push only when the ticket status changes. On the first check for a new match it stores a baseline and does not send a false alert.

## Notes

- GitHub Pages remains the static website host.
- The Worker uses Cloudflare KV to store subscriptions and the last known ticket status.
- Cron runs every five minutes. This is less immediate than the old in-page 20-second polling, but it works while the website is closed.
- Cloudflare free limits and policies can change. Staying within free limits is not a lifetime guarantee.
- Web Push delivery depends on the browser, operating system, notification permissions, and push service. iPhone/iPad support requires a compatible iOS/iPadOS version and installing the site to the Home Screen.
