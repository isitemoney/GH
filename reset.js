const admin = require("firebase-admin");

const serviceAccount = JSON.parse(process.env.FIREBASE_SERVICE_ACCOUNT);

admin.initializeApp({
  credential: admin.credential.cert(serviceAccount),
  databaseURL: "https://edit-new-default-rtdb.firebaseio.com"
});

const db = admin.database();

async function resetBalances() {
  try {
    console.log("Starting daily reset...");
    const usersRef = db.ref("users");
    const snapshot = await usersRef.once("value");
    const users = snapshot.val() || {};

    const updates = {};
    const resetDayString = new Date().toDateString();

    for (const uid in users) {
      const user = users[uid];
      const todayBalance = user.todayBalance || 0;

      updates[`users/${uid}/todayBalance`] = 0;
      updates[`users/${uid}/todayClicks`] = 0;
      updates[`users/${uid}/lastResetDay`] = resetDayString;

      if (todayBalance > 0) {
        updates[`users/${uid}/withdrawableBalance`] = Number(
          ((user.withdrawableBalance || 0) + todayBalance).toFixed(2)
        );
      }
    }

    if (Object.keys(updates).length > 0) {
      await db.ref().update(updates);
      console.log(`✅ Successfully reset balances for ${Object.keys(users).length} users.`);
    } else {
      console.log("No users found to reset.");
    }
    
    process.exit(0);
  } catch (error) {
    console.error("❌ Error during reset:", error);
    process.exit(1);
  }
}

resetBalances();
