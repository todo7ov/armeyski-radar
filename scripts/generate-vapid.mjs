import * as WebPush from "@portable/web-push";

const keys = await WebPush.generateVapidKeys();
console.log("VAPID_PUBLIC_KEY=" + keys.publicKey);
console.log("VAPID_PRIVATE_KEY=" + keys.privateKey);
console.log("VAPID_SUBJECT=mailto:YOUR_EMAIL_ADDRESS");
console.log("\nKeep VAPID_PRIVATE_KEY secret. Never commit it or share it in chat.");
