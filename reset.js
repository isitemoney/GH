const admin = require("firebase-admin");

if (!process.env.FIREBASE_SERVICE_ACCOUNT) {
  console.error("❌ خطأ: لم يتم العثور على متغير البيئة FIREBASE_SERVICE_ACCOUNT. تأكد من إضافته في إعدادات المستودع (Secrets).");
  process.exit(1);
}

const serviceAccount = JSON.parse(process.env.FIREBASE_SERVICE_ACCOUNT);

admin.initializeApp({
  credential: admin.credential.cert(serviceAccount),
  databaseURL: "https://edit-new-default-rtdb.firebaseio.com"
});

const db = admin.database();

async function resetBalances() {
  console.log("⏳ بدء عملية التصفير اليومي...");
  try {
    const usersRef = db.ref("users");
    const snapshot = await usersRef.once("value");
    const users = snapshot.val() || {};
    
    console.log(`📊 عدد المستخدمين: ${Object.keys(users).length}`);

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
      console.log(`✍️ جاري حفظ ${Object.keys(updates).length} تحديث...`);
      await db.ref().update(updates);
      console.log(`✅ تم تصفير ${Object.keys(users).length} مستخدم بنجاح.`);
    } else {
      console.log("ℹ️ لا توجد تحديثات مطلوبة (ربما لا يوجد مستخدمين أو الأرباح صفر).");
    }
    
    process.exit(0);
  } catch (error) {
    console.error("❌ حدث خطأ أثناء التصفير:", error);
    process.exit(1);
  }
}

resetBalances();
