

(function () {
  'use strict';

  let notifUnsub = null;

  async function createNotification(payload = {}) {
    if (typeof db === 'undefined' || !db || typeof db.collection !== 'function') {
      return null;
    }

    const safePayload = {
      userId: payload.userId || '',
      title: payload.title || payload.subject || 'Notification',
      message: payload.message || '',
      read: false,
      readBy: [],
      createdAt: firebase.firestore.FieldValue.serverTimestamp(),
      ...payload
    };

    safePayload.userId = safePayload.userId || '';
    safePayload.title = safePayload.title || 'Notification';
    safePayload.message = safePayload.message || '';
    safePayload.read = safePayload.read === true;
    safePayload.readBy = Array.isArray(safePayload.readBy) ? safePayload.readBy : [];

    try {
      const docRef = await db.collection('notifications').add({
        userId: safePayload.userId,
        title: safePayload.title,
        message: safePayload.message,
        read: safePayload.read,
        readBy: safePayload.readBy,
        createdAt: firebase.firestore.FieldValue.serverTimestamp(),
        ...(safePayload.audience ? { audience: safePayload.audience } : {}),
        ...(safePayload.type ? { type: safePayload.type } : {}),
        ...(safePayload.metadata ? { metadata: safePayload.metadata } : {})
      });
      return docRef;
    } catch (error) {
      return null;
    }
  }

  function listenForNotifications(userId, callback) {
    if (typeof db === 'undefined' || !db || !userId) return;

    if (notifUnsub) notifUnsub();

    notifUnsub = db.collection('notifications')
      .where('userId', '==', userId)
      .orderBy('createdAt', 'desc')
      .limit(20)
      .onSnapshot((snap) => {
        const notifs = [];
        snap.forEach(doc => notifs.push({ id: doc.id, ...doc.data() }));
        if (typeof callback === 'function') {
          callback(notifs);
        }
      }, () => {});
  }

  function listenForAudience(audience, callback) {
    if (typeof db === 'undefined' || !db || !audience) return;

    return db.collection('notifications')
      .where('audience', '==', audience)
      .orderBy('createdAt', 'desc')
      .limit(20)
      .onSnapshot((snap) => {
        const notifs = [];
        snap.forEach(doc => notifs.push({ id: doc.id, ...doc.data() }));
        if (typeof callback === 'function') {
          callback(notifs);
        }
      }, () => {});
  }

  async function markAsRead(notificationId, userId) {
    if (typeof db === 'undefined' || !db || !notificationId || !userId) return null;
    try {
      return await db.collection('notifications').doc(notificationId)
        .update({ readBy: firebase.firestore.FieldValue.arrayUnion(userId) });
    } catch (err) {
      return null;
    }
  }

  async function markAllRead(userId, notifications) {
    if (!Array.isArray(notifications) || !userId) return;
    const unread = notifications.filter(n => !(n.readBy || []).includes(userId));
    if (unread.length === 0) return;
    try {
      await Promise.all(unread.map(n =>
        db.collection('notifications').doc(n.id)
          .update({ readBy: firebase.firestore.FieldValue.arrayUnion(userId) })
          .catch(() => {})
      ));
    } catch (err) {
    }
  }

  async function deleteNotification(notificationId) {
    if (typeof db === 'undefined' || !db || !notificationId) return null;
    try {
      return await db.collection('notifications').doc(notificationId).delete();
    } catch (err) {
      return null;
    }
  }

  window.NzeruNotifications = {
    createNotification,
    listenForNotifications,
    listenForAudience,
    markAsRead,
    markAllRead,
    deleteNotification
  };
  window.createNotification = createNotification;
  window.createNotificationService = createNotification;
})();
