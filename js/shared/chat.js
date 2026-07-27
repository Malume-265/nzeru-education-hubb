(function () {
  'use strict';

  const MESSAGE_PAGE_SIZE = 50;
  const PUBLIC_CHAT_ID = 'public-chat-global';
  const TYPING_TIMEOUT = 3000;
  const MAX_PINNED = 10;

  const TEACHER_GROUP_IDS = {
    msce: 'teacher-group-msce',
    igcse: 'teacher-group-igcse',
    professional: 'teacher-group-professional',
    all: 'teacher-group-all'
  };

  const TEACHER_GROUP_NAMES = {
    msce: 'MSCE Teachers',
    igcse: 'IGCSE Teachers',
    professional: 'Professional Development Teachers',
    all: 'All Teachers'
  };
  let _activeChatId = null;
  let _activeChatType = null;
  let _currentChatPartner = null;
  let _unsubs = [];
  let _typingTimer = null;

  function _db() {
    return (typeof db !== 'undefined' && db) ? db : (typeof firebase !== 'undefined' ? firebase.firestore() : null);
  }

  function _esc(str) {
    return window.NzeruUtils ? NzeruUtils.escHtml(str) : String(str || '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  }

  function _initials(name) {
    return window.NzeruUtils ? NzeruUtils.initials(name) : (name || '?').charAt(0).toUpperCase();
  }

  async function findChat(filters) {
    const d = _db();
    if (!d) return null;
    const keys = Object.keys(filters);
    if (keys.length === 0) return null;
    let ref = d.collection('chats');
    keys.forEach(k => {
      const v = filters[k];
      if (Array.isArray(v)) ref = ref.where(k, 'array-contains', v[0]);
      else ref = ref.where(k, '==', v);
    });
    const snap = await ref.limit(1).get().catch(() => null);
    if (snap && !snap.empty) { const doc = snap.docs[0]; return { id: doc.id, ...doc.data() }; }
    return null;
  }

  async function createChat(chatData) {
    const d = _db();
    if (!d) throw new Error('Firestore not initialized');
    const ref = await d.collection('chats').add({
      ...chatData,
      participants: chatData.participants || [],
      createdAt: firebase.firestore.FieldValue.serverTimestamp(),
      lastMessage: '',
      lastMessageAt: firebase.firestore.FieldValue.serverTimestamp()
    });
    return { id: ref.id, ...chatData };
  }

  async function sendMessage(chatId, text, senderProfile, messageType = 'text', attachmentUrl = '') {
    const d = _db();
    if (!d || !chatId || !text) return null;
    const msgData = {
      chatId,
      senderId: senderProfile.uid || senderProfile.id || '',
      senderName: senderProfile.name || senderProfile.email || 'Unknown',
      senderRole: senderProfile.role || 'student',
      text: String(text).trim(),
      timestamp: firebase.firestore.FieldValue.serverTimestamp(),
      messageType: messageType || 'text',
      attachmentUrl: attachmentUrl || '',
      readBy: [senderProfile.uid || senderProfile.id || ''],
      delivered: false
    };
    const msgRef = await d.collection('chats').doc(chatId).collection('messages').add(msgData);
    const chatRef = d.collection('chats').doc(chatId);
    await chatRef.set({
      lastMessage: String(text).trim().substring(0, 200),
      lastMessageAt: firebase.firestore.FieldValue.serverTimestamp(),
      lastSenderId: senderProfile.uid || '',
      lastSenderName: senderProfile.name || ''
    }, { merge: true });
    return { id: msgRef.id, ...msgData };
  }

  async function deleteMessage(chatId, messageId) {
    const d = _db();
    if (!d || !chatId || !messageId) throw new Error('Invalid parameters');
    await d.collection('chats').doc(chatId).collection('messages').doc(messageId).delete();
    return { success: true };
  }

  async function fetchMessages(chatId, limit = MESSAGE_PAGE_SIZE) {
    const d = _db();
    if (!d || !chatId) return [];
    const snap = await d.collection('chats').doc(chatId).collection('messages')
      .orderBy('timestamp', 'desc').limit(limit).get().catch(() => null);
    if (!snap || snap.empty) return [];
    return snap.docs.map(doc => ({ id: doc.id, ...doc.data() })).reverse();
  }

  function listenToMessages(chatId, callback) {
    const d = _db();
    if (!d || !chatId) return () => {};
    const unsub = d.collection('chats').doc(chatId).collection('messages')
      .orderBy('timestamp', 'asc').limitToLast(MESSAGE_PAGE_SIZE)
      .onSnapshot(snap => { callback(snap.docs.map(doc => ({ id: doc.id, ...doc.data() }))); },
        err => { console.warn('[NzeruChat] msg listener error:', err); });
    _unsubs.push(unsub);
    return unsub;
  }

  function listenToUserChats(userUid, callback) {
    const d = _db();
    if (!d || !userUid) return () => {};
    const unsub = d.collection('chats')
      .where('participants', 'array-contains', userUid)
      .orderBy('lastMessageAt', 'desc')
      .onSnapshot(snap => { callback(snap.docs.map(doc => ({ id: doc.id, ...doc.data() }))); },
        err => { console.warn('[NzeruChat] user chats listener error:', err); });
    _unsubs.push(unsub);
    return unsub;
  }

  async function ensurePublicChat() {
    const d = _db();
    if (!d) throw new Error('Firestore not initialized');
    const ref = d.collection('chats').doc(PUBLIC_CHAT_ID);
    const snap = await ref.get().catch(() => null);
    if (snap && snap.exists) return { id: snap.id, ...snap.data() };
    await ref.set({
      type: 'public', name: 'Global Public Chat', participants: [],
      createdBy: 'system', createdAt: firebase.firestore.FieldValue.serverTimestamp(),
      lastMessage: '', lastMessageAt: firebase.firestore.FieldValue.serverTimestamp()
    });
    return { id: PUBLIC_CHAT_ID, type: 'public', name: 'Global Public Chat', participants: [] };
  }

  function startTyping(chatId, userId, userName) {
    const d = _db();
    if (!d || !chatId) return;
    d.collection('chats').doc(chatId).set({
      typing: { [userId]: { name: userName, at: firebase.firestore.FieldValue.serverTimestamp() } }
    }, { merge: true });
    clearTimeout(_typingTimer);
    _typingTimer = setTimeout(() => stopTyping(chatId, userId), TYPING_TIMEOUT);
  }

  function stopTyping(chatId, userId) {
    const d = _db();
    if (!d || !chatId || !userId) return;
    d.collection('chats').doc(chatId).set({
      typing: { [userId]: firebase.firestore.FieldValue.delete() }
    }, { merge: true });
  }

  function listenToTyping(chatId, callback) {
    const d = _db();
    if (!d || !chatId) return () => {};
    return d.collection('chats').doc(chatId).onSnapshot(snap => {
      if (snap.exists) { const data = snap.data(); callback(data.typing || {}); }
    }, err => { console.warn('[NzeruChat] typing listener error:', err); });
  }

  async function markChatRead(chatId, userId) {
    const d = _db();
    if (!d || !chatId || !userId) return;
    try { await d.collection('chats').doc(chatId).set({ unreadCounts: { [userId]: firebase.firestore.FieldValue.delete() } }, { merge: true }); }
    catch (err) { console.warn('[NzeruChat] markChatRead error:', err); }
  }

  function getUnreadCount(chat, userId) {
    if (!chat || !chat.unreadCounts || !userId) return 0;
    return chat.unreadCounts[userId] || 0;
  }

  
  async function _loadPinnedChats(userUid) {
    const d = _db();
    if (!d) return [];
    try {
      const profileDoc = await d.collection('users').doc(userUid).get();
      if (profileDoc && profileDoc.exists) {
        const data = profileDoc.data() || {};
        return data.pinnedChats || [];
      }
    } catch (_) {}
    return [];
  }

  async function _savePinnedChats(userUid, pinnedIds) {
    const d = _db();
    if (!d) return;
    try { await d.collection('users').doc(userUid).set({ pinnedChats: pinnedIds }, { merge: true }); } catch (_) {}
  }

  
  function _getOnlineStatus(uid, cachedData) {
    if (!cachedData) return { online: false, lastSeen: '' };
    const teachers = cachedData.teachers || [];
    const students = cachedData.students || [];
    const all = [...teachers, ...students];
    const user = all.find(u => (u.uid === uid || u.id === uid));
    if (!user) return { online: false, lastSeen: '' };
    const online = user.online === true;
    let lastSeen = '';
    if (user.lastSeen) {
      const ts = typeof user.lastSeen === 'object' && typeof user.lastSeen.toDate === 'function' ? user.lastSeen.toDate() : new Date(user.lastSeen);
      if (!isNaN(ts.getTime())) {
        const diff = Date.now() - ts.getTime();
        if (diff < 60000) lastSeen = 'Online';
        else if (diff < 3600000) lastSeen = `Last seen ${Math.floor(diff / 60000)}m ago`;
        else if (diff < 86400000) lastSeen = `Last seen ${Math.floor(diff / 3600000)}h ago`;
        else lastSeen = `Last seen ${ts.toLocaleDateString([], { month: 'short', day: 'numeric' })}`;
      }
    }
    if (online) lastSeen = 'Online';
    return { online, lastSeen };
  }

  
  function renderChatTab(area, role, profile, cachedData) {
    if (!area) return;
    area.innerHTML = `
      <div class="chat-container" role="region" aria-label="Chat">
        <div class="chat-sidebar" id="chatSidebar">
          <div class="chat-sidebar-header">
            <h3 class="chat-sidebar-title">Chats</h3>
            <div class="chat-sidebar-actions">
              <button class="chat-settings-btn" id="chatSettingsBtn" title="Notification settings" aria-label="Notification settings">
                <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1 0 2.83 2 2 0 0 1-2.83 0l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-2 2 2 2 0 0 1-2-2v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83 0 2 2 0 0 1 0-2.83l.06-.06A1.65 1.65 0 0 0 4.68 15a1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1-2-2 2 2 0 0 1 2-2h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 0-2.83 2 2 0 0 1 2.83 0l.06.06A1.65 1.65 0 0 0 9 4.68a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 2-2 2 2 0 0 1 2 2v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 0 2 2 0 0 1 0 2.83l-.06.06A1.65 1.65 0 0 0 19.4 9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 2 2 2 2 0 0 1-2 2h-.09a1.65 1.65 0 0 0-1.51 1z"/></svg>
              </button>
            </div>
          </div>
          <div class="chat-search-wrap" role="search">
            <svg class="chat-search-icon" aria-hidden="true" xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/></svg>
            <input type="text" class="chat-search-input" id="chatSearchInput" placeholder="Search messages or people..." autocomplete="off" aria-label="Search messages and conversations" />
            <button class="chat-search-clear" id="chatSearchClear" style="display:none;" title="Clear search" aria-label="Clear search">
              <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>
            </button>
          </div>
          <div class="chat-notif-settings" id="chatNotifSettings" style="display:none;">
            <div class="chat-notif-settings-title">Notification Preferences</div>
            <label class="chat-notif-toggle"><input type="checkbox" id="notifChatToggle" /><span>Chat Notifications</span></label>
            <label class="chat-notif-toggle"><input type="checkbox" id="notifDesktopToggle" /><span>Desktop Notifications</span></label>
            <label class="chat-notif-toggle"><input type="checkbox" id="notifSoundToggle" /><span>Notification Sound</span></label>
            <label class="chat-notif-toggle"><input type="checkbox" id="notifEmailToggle" /><span>Email Notifications</span></label>
          </div>
          <div class="chat-list" id="chatList" role="listbox" aria-label="Conversation list">
            <div class="chat-loading">Loading chats...</div>
          </div>
          <div class="chat-sidebar-footer">
            <button class="chat-sidebar-back-btn" id="chatBackToPortalBtn" aria-label="Back to Portal" tabindex="0">
              <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/><polyline points="9 22 9 12 15 12 15 22"/></svg>
              <span>Back to Portal</span>
            </button>
          </div>
        </div>
        <div class="chat-main" id="chatMain">
          <div class="chat-empty-state" id="chatEmptyState">
            <div class="chat-empty-icon"><svg xmlns="http://www.w3.org/2000/svg" width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" style="color:var(--p-text-3);"><path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/></svg></div>
            <div class="chat-empty-title">Select a conversation</div>
            <div class="chat-empty-sub">Choose a chat from the sidebar to start messaging.</div>
          </div>
          <div class="chat-room" id="chatRoom" style="display:none;" role="region" aria-label="Chat room">
            <div class="chat-room-header" id="chatRoomHeader"></div>
            <div class="chat-messages" id="chatMessages" role="log" aria-label="Messages" aria-live="polite"></div>
            <div class="chat-input-area" id="chatInputArea">
              <div class="chat-input-wrap">
                <button class="chat-attach-btn" id="chatAttachBtn" title="Attach file" aria-label="Attach file">
                  <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21.44 11.05l-9.19 9.19a6 6 0 0 1-8.49-8.49l9.19-9.19a4 4 0 0 1 5.66 5.66l-9.2 9.19a2 2 0 0 1-2.83-2.83l8.49-8.48"/></svg>
                </button>
                <input type="text" class="chat-input" id="chatInput" placeholder="Type a message..." autocomplete="off" aria-label="Message input" />
                <button class="chat-send-btn" id="chatSendBtn" title="Send" aria-label="Send message">
                  <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><line x1="22" y1="2" x2="11" y2="13"/><polygon points="22 2 15 22 11 13 2 9 22 2"/></svg>
                </button>
              </div>
            </div>
          </div>
          <div class="chat-room-actions" id="chatRoomActions">
            <button class="chat-room-action-btn" id="chatBackToListBtn" aria-label="Back to Chats" tabindex="0">
              <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="15 18 9 12 15 6"/></svg>
              <span>Back to Chats</span>
            </button>
            <button class="chat-room-action-btn" id="chatBackToPortalFromRoomBtn" aria-label="Back to Portal" tabindex="0">
              <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/><polyline points="9 22 9 12 15 12 15 22"/></svg>
              <span>Back to Portal</span>
            </button>
          </div>
        </div>
      </div>
    `;
    lucide.createIcons();
    _initChatSystem(area, role, profile, cachedData);
  }

  function _initChatSystem(area, role, profile, cachedData) {
    const chatList = area.querySelector('#chatList');
    const chatRoom = area.querySelector('#chatRoom');
    const chatEmpty = area.querySelector('#chatEmptyState');
    const chatInput = area.querySelector('#chatInput');
    const chatSendBtn = area.querySelector('#chatSendBtn');
    const chatAttachBtn = area.querySelector('#chatAttachBtn');
    const chatRoomHeader = area.querySelector('#chatRoomHeader');
    const chatMessages = area.querySelector('#chatMessages');
    const chatMain = area.querySelector('#chatMain');
    const searchInput = area.querySelector('#chatSearchInput');
    const searchClear = area.querySelector('#chatSearchClear');
    const chatContainer = area.querySelector('.chat-container');

    let activeChatListener = null;
    let activeTypingListener = null;
    let currentChatId = null;
    let currentChatType = null;
    let _searchTimeout = null;
    let _renderedIds = new Set();
    let _messagesInitialRender = false;
    let typingListeners = [];
    let _publicChatCache = null;
    let _lastChatData = [];
    let _pinnedIds = [];
    let _pinnedChatsData = [];

    const userUid = profile.uid || profile.id || '';
    const notificationsEnabled = profile.notifications?.chat !== false;

    _loadPinnedChats(userUid).then(ids => { _pinnedIds = ids; if (_lastChatData.length) _syncChatList(_lastChatData); });

    function _cleanupListeners() {
      _unsubs.forEach(u => { try { if (typeof u === 'function') u(); } catch (_) {} });
      _unsubs.length = 0;
      typingListeners.forEach(u => { try { if (typeof u === 'function') u(); } catch (_) {} });
      typingListeners.length = 0;
    }

    
    const settingsBtn = area.querySelector('#chatSettingsBtn');
    const notifPanel = area.querySelector('#chatNotifSettings');
    const notifChatToggle = area.querySelector('#notifChatToggle');
    const notifDesktopToggle = area.querySelector('#notifDesktopToggle');
    const notifSoundToggle = area.querySelector('#notifSoundToggle');
    const notifEmailToggle = area.querySelector('#notifEmailToggle');
    const notifPrefs = profile.notifications || {};

    [notifChatToggle, notifDesktopToggle, notifSoundToggle, notifEmailToggle].forEach((el, i) => {
      if (el) el.checked = [notifPrefs.chat !== false, notifPrefs.desktop !== false, notifPrefs.sound !== false, notifPrefs.email !== false][i];
    });

    function _saveNotifPrefs() {
      const prefs = {
        chat: !!(notifChatToggle && notifChatToggle.checked),
        desktop: !!(notifDesktopToggle && notifDesktopToggle.checked),
        sound: !!(notifSoundToggle && notifSoundToggle.checked),
        email: !!(notifEmailToggle && notifEmailToggle.checked)
      };
      if (profile.notifications) profile.notifications = prefs;
      const d = _db();
      if (d && profile.uid) d.collection('users').doc(profile.uid).set({ notifications: prefs }, { merge: true }).catch(() => {});
    }

    if (settingsBtn && notifPanel) {
      settingsBtn.addEventListener('click', (e) => { e.stopPropagation(); notifPanel.style.display = notifPanel.style.display !== 'block' ? 'block' : 'none'; });
      document.addEventListener('click', (e) => { if (!settingsBtn.contains(e.target) && !notifPanel.contains(e.target)) notifPanel.style.display = 'none'; });
    }
    [notifChatToggle, notifDesktopToggle, notifSoundToggle, notifEmailToggle].forEach(el => { if (el) el.addEventListener('change', _saveNotifPrefs); });

    
    if (searchInput) {
      searchInput.addEventListener('input', () => {
        const q = searchInput.value.trim();
        if (searchClear) searchClear.style.display = q ? 'flex' : 'none';
        clearTimeout(_searchTimeout);
        _searchTimeout = setTimeout(() => { q.length >= 1 ? _performSearch(q) : _loadChatsList(); }, 300);
      });
    }
    if (searchClear) {
      searchClear.addEventListener('click', () => { if (searchInput) searchInput.value = ''; searchClear.style.display = 'none'; _loadChatsList(); });
    }

    function _performSearch(query) {
      chatList.innerHTML = '<div class="chat-loading">Searching...</div>';
      const d = _db();
      if (!d) return;
      const qLower = query.toLowerCase();
      d.collection('users').limit(50).get().catch(() => null).then(async snap => {
        if (!snap) return;
        const results = [];
        const seen = new Set();
        snap.forEach(doc => {
          const data = doc.data();
          const name = (data.name || data.fullName || data.email || '').toLowerCase();
          const email = (data.email || '').toLowerCase();
          const uid = data.uid || doc.id;
          if (!seen.has(uid) && (name.includes(qLower) || email.includes(qLower))) {
            seen.add(uid);
            results.push({ uid, name: data.name || data.fullName || data.email || 'User', email: data.email || '', role: data.role || 'student', photoURL: data.photoURL || '' });
          }
        });
        if (results.length > 0) { _renderSearchResults(results); return; }
        const msgSnap = await d.collectionGroup('messages').where('text', '>=', query).where('text', '<=', query + '\uf8ff').limit(20).get().catch(() => null);
        if (msgSnap && !msgSnap.empty) {
          const seenChats = new Set();
          msgSnap.forEach(doc => { const data = doc.data(); if (!seenChats.has(data.chatId)) seenChats.add(data.chatId); });
          chatList.innerHTML = '<div class="chat-empty-sidebar"><div class="chat-empty-sidebar-icon"><svg xmlns="http://www.w3.org/2000/svg" width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" style="color:var(--p-text-3);"><circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/></svg></div><div class="chat-empty-sidebar-text">Found messages in ' + seenChats.size + ' conversation(s)</div><div class="chat-empty-sidebar-sub">Open a chat to see matching messages.</div></div>';
          lucide.createIcons(); return;
        }
        chatList.innerHTML = '<div class="chat-empty-sidebar"><div class="chat-empty-sidebar-icon"><svg xmlns="http://www.w3.org/2000/svg" width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" style="color:var(--p-text-3);"><circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/></svg></div><div class="chat-empty-sidebar-text">No results found</div><div class="chat-empty-sidebar-sub">Try a different name, email, or message content.</div></div>';
        lucide.createIcons();
      });
    }

    function _renderSearchResults(results) {
      chatList.innerHTML = '';
      results.forEach(user => {
        const item = document.createElement('div');
        item.className = 'chat-item chat-search-result';
        item.dataset.userUid = user.uid;
        item.setAttribute('role', 'option');
        item.setAttribute('tabindex', '0');
        const avatarHtml = user.photoURL ? `<img src="${_esc(user.photoURL)}" alt="" class="chat-item-avatar-img" />` : `<div class="chat-item-avatar">${_initials(user.name)}</div>`;
        const roleBadge = (user.role === 'administrator' || user.role === 'admin' || user.role === 'super_admin') ? '<span class="chat-role-badge chat-role-admin">Admin</span>' : user.role === 'teacher' ? '<span class="chat-role-badge chat-role-teacher">Teacher</span>' : '';
        item.innerHTML = `${avatarHtml}<div class="chat-item-info"><div class="chat-item-name">${_esc(user.name)} ${roleBadge}</div><div class="chat-item-preview">${_esc(user.email || '')}</div></div>`;
        const openChat = async () => {
          try {
            const chat = await _getOrCreateDirectChat(userUid, user.uid, profile.name, user.name);
            _cleanupListeners();
            chatList.innerHTML = '';
            if (searchInput) searchInput.value = '';
            if (searchClear) searchClear.style.display = 'none';
            _loadChatsList();
            setTimeout(() => _openChat(chat), 400);
          } catch (err) { window.NzeruUtils?.showToast?.('Failed to start chat: ' + err.message, 'error'); }
        };
        item.addEventListener('click', openChat);
        item.addEventListener('keydown', e => { if (e.key === 'Enter') openChat(); });
        chatList.appendChild(item);
      });
    }

    
    function _loadChatsList() {
      chatList.innerHTML = '<div class="chat-loading">Loading chats...</div>';
      if (role === 'student') _loadStudentChats();
      else if (role === 'teacher') _loadTeacherChats();
      else if (role === 'administrator') _loadAdminChats();
      _startPublicChatListener();
      _syncMembership();
    }

    function _syncMembership() {
      const d = _db();
      if (!d || !userUid) return;
      if (role === 'student') _syncStudentMembership(d);
      else if (role === 'teacher') _syncTeacherMembership(d);
      else if (role === 'administrator') _syncAdminMembership(d);
    }

    async function _syncStudentMembership(d) {
      try {
        const profileDoc = await d.collection('users').doc(userUid).get();
        if (!profileDoc.exists) return;
        const pData = profileDoc.data() || {};
        let classId = pData.classId || pData.class || pData.classroom || '';
        let programmeType = pData.programmeType || pData.type || '';
        if (!classId || classId === 'unassigned') {
          try {
            const appSnap = await d.collection('applications').where('uid', '==', userUid).orderBy('createdAt', 'desc').limit(1).get();
            if (!appSnap.empty) {
              const app = appSnap.docs[0].data() || {};
              classId = app.classId || app.selectedClassId || app.classIds?.[0] || classId;
              programmeType = app.programmeType || app.programme || app.type || programmeType;
            }
            if (!classId || classId === 'unassigned') {
              const enrollSnap = await d.collection('studentEnrollments').where('studentId', '==', userUid).limit(1).get();
              if (!enrollSnap.empty) {
                const enrollment = enrollSnap.docs[0].data() || {};
                const enrolledIds = enrollment.classIds || enrollment.enrolledClasses || [];
                classId = enrolledIds[0] || enrollment.classId || classId;
                programmeType = enrollment.programmeType || enrollment.programme || programmeType;
              }
            }
          } catch (_) {}
        }
        if (!classId || classId === 'unassigned') return;
        const chat = await ensureClassChat(classId, pData.className || classId, programmeType);
        if (chat) await _ensureClassChatWithNotif(chat, userUid, profile.name || 'User', 'student');
      } catch (_) {}
    }

    async function _syncTeacherMembership(d) {
      try {
        const profileDoc = await d.collection('users').doc(userUid).get();
        if (!profileDoc.exists) return;
        const pData = profileDoc.data() || {};
        const classIds = [];
        if (pData.classes) classIds.push(...(Array.isArray(pData.classes) ? pData.classes : [pData.classes]));
        if (pData.assignedClasses) classIds.push(...(Array.isArray(pData.assignedClasses) ? pData.assignedClasses : [pData.assignedClasses]));
        if (pData.subjects) {
          const subs = Array.isArray(pData.subjects) ? pData.subjects : [pData.subjects];
          subs.forEach(s => { if (s.classId) classIds.push(s.classId); });
        }
        if (pData.classIds) classIds.push(...(Array.isArray(pData.classIds) ? pData.classIds : [pData.classIds]));
        const uniqueIds = [...new Set(classIds.filter(Boolean))];
        for (const cid of uniqueIds) {
          const chat = await ensureClassChat(cid, '', '');
          if (chat) await _ensureClassChatWithNotif(chat, userUid, profile.name || 'Teacher', 'teacher');
        }
        await addTeacherToProgrammeGroups(userUid);
      } catch (_) {}
    }

    async function _syncAdminMembership(d) {
      try {
        const classSnap = await d.collection('classes').where('status', '!=', 'archived').get().catch(() => null);
        if (!classSnap || classSnap.empty) return;
        for (const doc of classSnap.docs) {
          const classData = doc.data() || {};
          const chat = await ensureClassChat(doc.id, classData.name || doc.id, classData.programme || classData.type || '');
          if (chat) await _ensureClassChatWithNotif(chat, userUid, profile.name || 'Admin', 'admin');
        }
        await ensureTeacherGroups();
        var _groupKeys = Object.keys(TEACHER_GROUP_IDS);
        for (var _gk of _groupKeys) {
          var _gc = await ensureTeacherGroupChat(_gk, TEACHER_GROUP_NAMES[_gk]);
          if (_gc) await _ensureChatMembership(_gc.id, userUid);
        }
      } catch (_) {}
    }

    function _cleanupDuplicatePublicChats() {
      const d = _db();
      if (!d) return;
      d.collection('chats').where('type', '==', 'public').get().then(snap => {
        if (!snap || snap.empty) return;
        snap.forEach(doc => { if (doc.id !== PUBLIC_CHAT_ID) doc.ref.delete().catch(() => {}); });
      }).catch(() => {});
    }

    function _startPublicChatListener() {
      const d = _db();
      if (!d) return;
      ensurePublicChat().catch(() => {});
      _cleanupDuplicatePublicChats();
      const unsub = d.collection('chats').doc(PUBLIC_CHAT_ID)
        .onSnapshot(snap => {
          if (snap && snap.exists) { _publicChatCache = { id: snap.id, ...snap.data() }; _syncChatList(_lastChatData); }
        }, err => { console.warn('[NzeruChat] public chat listener error:', err); });
      _unsubs.push(unsub);
    }

    function _loadStudentChats() {
      const d = _db(); if (!d) return;
      const unsub = d.collection('chats').where('participants', 'array-contains', userUid)
        .onSnapshot(snap => { _syncChatList(snap.docs.map(doc => ({ id: doc.id, ...doc.data() }))); },
          err => { console.warn('[NzeruChat] student chats error:', err); });
      _unsubs.push(unsub);
    }

    function _loadTeacherChats() {
      const d = _db(); if (!d) return;
      var _partList = [];
      var _groupList = [];
      function _reconcile() {
        var _map = {};
        _partList.forEach(function (c) { _map[c.id] = c; });
        _groupList.forEach(function (c) { _map[c.id] = c; });
        _syncChatList(Object.values(_map));
      }
      var _unsub1 = d.collection('chats').where('participants', 'array-contains', userUid)
        .onSnapshot(function (snap) {
          _partList = (snap.docs || []).map(function (d) { return { id: d.id, ...d.data() }; });
          _reconcile();
        }, function (err) { console.warn('[NzeruChat] teacher chats error:', err); });
      var _unsub2 = d.collection('chats').where('type', '==', 'teacher-group')
        .onSnapshot(function (snap) {
          _groupList = (snap.docs || []).map(function (d) { return { id: d.id, ...d.data() }; });
          _reconcile();
        }, function (err) { console.warn('[NzeruChat] teacher groups error:', err); });
      _unsubs.push(_unsub1);
      _unsubs.push(_unsub2);
    }

    function _loadAdminChats() {
      const d = _db(); if (!d) return;
      const unsub = d.collection('chats')
        .onSnapshot(snap => { _syncChatList(snap.docs.map(doc => ({ id: doc.id, ...doc.data() }))); },
          err => { console.warn('[NzeruChat] admin all chats error:', err); });
      _unsubs.push(unsub);
    }

    
    function _syncChatList(chats) {
      const loading = chatList.querySelector('.chat-loading');
      if (loading) loading.remove();

      let chatArray = Array.isArray(chats) ? chats : [];
      _lastChatData = chatArray;

      chatArray = chatArray.filter(c => c.type !== 'public' || c.id === PUBLIC_CHAT_ID);

      if (_publicChatCache && !chatArray.some(c => c.id === PUBLIC_CHAT_ID)) chatArray.unshift(_publicChatCache);

      const seen = new Set();
      const deduped = [];
      chatArray.forEach(chat => { if (!seen.has(chat.id)) { seen.add(chat.id); deduped.push(chat); } });
      chatArray = deduped;

      const pinned = chatArray.filter(c => _pinnedIds.includes(c.id));
      const pinnedSorted = pinned.sort((a, b) => _pinnedIds.indexOf(a.id) - _pinnedIds.indexOf(b.id));
      const pub = chatArray.find(c => c.id === PUBLIC_CHAT_ID);
      const rest = chatArray.filter(c => !_pinnedIds.includes(c.id) && c.id !== PUBLIC_CHAT_ID);
      chatArray = [];
      if (pub) chatArray.push(pub);
      chatArray.push(...pinnedSorted);
      chatArray.push(...rest);

      chatArray.forEach(chat => {
        let item = chatList.querySelector(`[data-chat-id="${chat.id}"]`);
        if (item) { _updateChatItem(item, chat); } else { _appendChatItem(chat); }
      });

      
      chatArray.forEach(chat => {
        let item = chatList.querySelector(`[data-chat-id="${chat.id}"]`);
        if (item) chatList.appendChild(item);
      });

      chatList.querySelectorAll('.chat-item').forEach(el => {
        if (!el.dataset.chatId || !chatArray.some(c => c.id === el.dataset.chatId)) el.remove();
      });

      
      const totalUnread = chatArray.reduce((sum, c) => sum + getUnreadCount(c, userUid), 0);
      let panelBadge = document.getElementById('chatPanelUnreadBadge');
      const chatTitle = document.querySelector('#chatSidebar .chat-sidebar-title');
      if (chatTitle && !panelBadge) {
        panelBadge = document.createElement('span');
        panelBadge.id = 'chatPanelUnreadBadge';
        panelBadge.className = 'chat-panel-badge';
        panelBadge.style.display = 'none';
        chatTitle.appendChild(panelBadge);
      }
      if (panelBadge) {
        if (totalUnread > 0) { panelBadge.style.display = 'inline-flex'; panelBadge.textContent = totalUnread > 99 ? '99+' : totalUnread; }
        else { panelBadge.style.display = 'none'; }
      }

      if (chatList.querySelectorAll('.chat-item').length === 0) {
        if (!chatList.querySelector('.chat-empty-sidebar')) {
          chatList.innerHTML = '<div class="chat-empty-sidebar"><div class="chat-empty-sidebar-icon"><svg xmlns="http://www.w3.org/2000/svg" width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" style="color:var(--p-text-3);"><path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/></svg></div><div class="chat-empty-sidebar-text">No chats yet</div><div class="chat-empty-sidebar-sub">Search for someone to start a conversation.</div></div>';
          lucide.createIcons();
        }
      } else {
        const empty = chatList.querySelector('.chat-empty-sidebar');
        if (empty) empty.remove();
      }
    }

    function _getChatDisplayName(chat) {
      if (chat.type === 'public') return 'Global Public Chat';
      if (chat.type === 'class') return chat.name || 'Class Chat';
      if (chat.type === 'teacher-subject') return chat.name || 'Subject Chat';
      if (chat.type === 'teacher-group') return chat.name || 'Teacher Group';
      const partner = _getChatPartner(chat);
      return partner ? partner.name : 'Unknown User';
    }

    const _nameCache = {};

    function _resolvePartnerName(uid) {
      if (_nameCache[uid]) return;
      const d = _db();
      if (!d) return;
      d.collection('users').doc(uid).get().then(snap => {
        if (!snap || !snap.exists) return;
        const data = snap.data() || {};
        const name = data.name || data.fullName || data.displayName || data.email || '';
        if (name) {
          _nameCache[uid] = { name, photoURL: data.photoURL || '', email: data.email || '' };
          _syncChatList(_lastChatData);
          if (currentChatId) {
            const activeChat = _lastChatData.find(c => c.id === currentChatId);
            if (activeChat) _renderChatHeader(activeChat);
          }
        }
      }).catch(() => {});
    }

    function _getChatPartner(chat) {
      if (!chat || !chat.participants) return null;
      const otherUid = chat.participants.find(p => p !== userUid);
      if (!otherUid) return null;
      const cached = _nameCache[otherUid];
      if (cached) return { uid: otherUid, ...cached };
      const partnerData = _findUserData(otherUid, cachedData);
      if (partnerData) {
        const name = partnerData.name || partnerData.fullName || partnerData.displayName || partnerData.email || '';
        if (name) _nameCache[otherUid] = { name, photoURL: partnerData.photoURL || '', email: partnerData.email || '' };
        return { uid: otherUid, name: name || 'Unknown User', photoURL: partnerData.photoURL || '', email: partnerData.email || '' };
      }
      _resolvePartnerName(otherUid);
      return { uid: otherUid, name: 'Unknown User', photoURL: '', email: '' };
    }

    function _findUserData(uid, data) {
      if (!data) return null;
      const teachers = data.teachers || [];
      const students = data.students || [];
      const all = [...teachers, ...students];
      if (data.profile && (data.profile.uid === uid || data.profile.id === uid)) return data.profile;
      return all.find(u => (u.uid === uid || u.id === uid || u.email === uid)) || null;
    }

    function _togglePin(chatId) {
      const idx = _pinnedIds.indexOf(chatId);
      if (idx >= 0) {
        _pinnedIds.splice(idx, 1);
      } else {
        if (_pinnedIds.length >= MAX_PINNED) {
          window.NzeruUtils?.showToast?.('You can pin up to 10 chats. Please unpin an existing chat before pinning another.', 'warning');
          return;
        }
        _pinnedIds.push(chatId);
      }
      _savePinnedChats(userUid, _pinnedIds);
      _syncChatList(_lastChatData);
    }

    function _appendChatItem(chat) {
      const item = document.createElement('div');
      item.className = 'chat-item' + (_pinnedIds.includes(chat.id) ? ' chat-item-pinned' : '');
      item.dataset.chatId = chat.id;
      item.setAttribute('role', 'option');
      item.setAttribute('tabindex', '0');

      const displayName = _getChatDisplayName(chat);
      const subtitle = _getChatSubtitle(chat, role);
      const unread = getUnreadCount(chat, userUid);
      const isPublic = chat.type === 'public';
      const isPinned = _pinnedIds.includes(chat.id);
      const partner = isPublic ? null : _getChatPartner(chat);
      const onlineStatus = partner ? _getOnlineStatus(partner.uid, cachedData) : { online: false, lastSeen: '' };

      let avatarHtml;
      if (isPublic) {
        avatarHtml = `<div class="chat-item-avatar chat-item-avatar-public"><svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"/><line x1="2" y1="12" x2="22" y2="12"/><path d="M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z"/></svg></div>`;
      } else if (partner && partner.photoURL) {
        avatarHtml = `<div class="chat-item-avatar"><img src="${_esc(partner.photoURL)}" alt="" class="chat-item-avatar-img" />${onlineStatus.online ? '<span class="online-dot"></span>' : ''}</div>`;
      } else {
        avatarHtml = `<div class="chat-item-avatar">${_initials(partner ? partner.name : displayName)}${onlineStatus.online ? '<span class="online-dot"></span>' : ''}</div>`;
      }

      item.innerHTML = `
        ${avatarHtml}
        <div class="chat-item-info">
          <div class="chat-item-name${unread > 0 ? ' chat-item-name-unread' : ''}">${isPinned ? '<svg xmlns="http://www.w3.org/2000/svg" width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="vertical-align:middle;margin-right:3px;color:var(--p-primary, #8a2be2);flex-shrink:0;"><line x1="12" y1="17" x2="12" y2="22"/><path d="M5 17h14v-1.76a2 2 0 0 0-1.11-1.79l-1.78-.9A2 2 0 0 1 15 10.76V6h1a2 2 0 0 0 0-4H8a2 2 0 0 0 0 4h1v4.76a2 2 0 0 1-1.11 1.79l-1.78.9A2 2 0 0 0 5 15.24Z"/></svg>' : ''}${_esc(displayName)}</div>
          <div class="chat-item-preview${unread > 0 ? ' chat-item-preview-unread' : ''}">${_esc(chat.lastMessage || subtitle)}</div>
        </div>
        <div class="chat-item-meta">
          <div class="chat-item-time">${_formatTime(chat.lastMessageAt)}</div>
          ${unread > 0 ? `<div class="chat-item-badge">${unread > 99 ? '99+' : unread}</div>` : ''}
          <button class="chat-pin-btn${isPinned ? ' pinned' : ''}" data-chat-id="${chat.id}" title="${isPinned ? 'Unpin' : 'Pin'} conversation" aria-label="${isPinned ? 'Unpin' : 'Pin'} conversation">
            <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="${isPinned ? 'currentColor' : 'none'}" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><line x1="12" y1="17" x2="12" y2="22"/><path d="M5 17h14v-1.76a2 2 0 0 0-1.11-1.79l-1.78-.9A2 2 0 0 1 15 10.76V6h1a2 2 0 0 0 0-4H8a2 2 0 0 0 0 4h1v4.76a2 2 0 0 1-1.11 1.79l-1.78.9A2 2 0 0 0 5 15.24Z"/></svg>
          </button>
          ${!isPublic && chat.type !== 'class' ? `<button class="chat-delete-chat-btn" data-chat-id="${chat.id}" title="Delete conversation" aria-label="Delete conversation">
            <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="3 6 5 6 21 6"/><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/></svg>
          </button>` : ''}
        </div>
      `;

      const openChat = () => { if (chat.id) _openChat(chat); };
      item.addEventListener('click', openChat);
      item.addEventListener('keydown', e => { if (e.key === 'Enter') openChat(); });

      const pinBtn = item.querySelector('.chat-pin-btn');
      if (pinBtn) pinBtn.addEventListener('click', (e) => { e.stopPropagation(); _togglePin(chat.id); });

      const delBtn = item.querySelector('.chat-delete-chat-btn');
      if (delBtn) {
        delBtn.addEventListener('click', (e) => {
          e.stopPropagation();
          if (confirm('Delete this entire conversation? This cannot be undone.')) {
            deleteChat(chat.id).then(() => {
              item.remove();
              if (currentChatId === chat.id) {
                chatRoom.style.display = 'none';
                chatEmpty.style.display = 'flex';
                if (chatContainer) chatContainer.classList.remove('chat-open');
                currentChatId = null;
                currentChatType = null;
              }
              window.NzeruUtils?.showToast?.('Conversation deleted', 'success');
            }).catch(err => {
              window.NzeruUtils?.showToast?.('Failed to delete: ' + err.message, 'error');
            });
          }
        });
      }

      chatList.appendChild(item);
    }

    function _updateChatItem(item, chat) {
      const preview = item.querySelector('.chat-item-preview');
      const time = item.querySelector('.chat-item-time');
      const name = item.querySelector('.chat-item-name');
      const badge = item.querySelector('.chat-item-badge');
      const pinBtn = item.querySelector('.chat-pin-btn');
      const unread = getUnreadCount(chat, userUid);
      const displayName = _getChatDisplayName(chat);
      const subtitle = _getChatSubtitle(chat, role);
      const isPinned = _pinnedIds.includes(chat.id);

      item.classList.toggle('chat-item-pinned', isPinned);

      if (name) {
        const pinIcon = isPinned
          ? '<svg xmlns="http://www.w3.org/2000/svg" width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="vertical-align:middle;margin-right:3px;color:var(--p-primary, #8a2be2);flex-shrink:0;"><line x1="12" y1="17" x2="12" y2="22"/><path d="M5 17h14v-1.76a2 2 0 0 0-1.11-1.79l-1.78-.9A2 2 0 0 1 15 10.76V6h1a2 2 0 0 0 0-4H8a2 2 0 0 0 0 4h1v4.76a2 2 0 0 1-1.11 1.79l-1.78.9A2 2 0 0 0 5 15.24Z"/></svg>'
          : '';
        name.innerHTML = pinIcon + _esc(displayName);
        name.classList.toggle('chat-item-name-unread', unread > 0);
      }
      if (preview) { preview.textContent = chat.lastMessage || subtitle; preview.classList.toggle('chat-item-preview-unread', unread > 0); }
      if (time) time.textContent = _formatTime(chat.lastMessageAt);
      if (pinBtn) {
        pinBtn.classList.toggle('pinned', isPinned);
        pinBtn.title = isPinned ? 'Unpin' : 'Pin';
        pinBtn.setAttribute('aria-label', isPinned ? 'Unpin conversation' : 'Pin conversation');
        pinBtn.querySelector('svg').setAttribute('fill', isPinned ? 'currentColor' : 'none');
      }

      if (badge) {
        if (unread > 0) { badge.textContent = unread > 99 ? '99+' : unread; } else { badge.remove(); }
      } else if (unread > 0) {
        const meta = item.querySelector('.chat-item-meta');
        if (meta) {
          const newBadge = document.createElement('div');
          newBadge.className = 'chat-item-badge';
          newBadge.textContent = unread > 99 ? '99+' : unread;
          meta.appendChild(newBadge);
        }
      }
    }

    
    function _openChat(chat) {
      currentChatId = chat.id;
      currentChatType = chat.type;
      _activeChatId = chat.id;
      _activeChatType = chat.type;
      _currentChatPartner = _getChatPartner(chat);

      if (activeChatListener) { activeChatListener(); activeChatListener = null; }
      if (activeTypingListener) { activeTypingListener(); activeTypingListener = null; }

      chatEmpty.style.display = 'none';
      chatRoom.style.display = 'flex';
      if (chatContainer) chatContainer.classList.add('chat-open');

      area.querySelectorAll('.chat-item').forEach(el => el.classList.remove('active'));
      const activeItem = area.querySelector(`[data-chat-id="${chat.id}"]`);
      if (activeItem) activeItem.classList.add('active');

      markChatRead(chat.id, userUid);

      _renderChatHeader(chat);
      _loadChatMessages(chat.id);

      chatInput.value = '';
      const send = () => {
        const text = chatInput.value.trim();
        if (!text || !currentChatId) return;
        sendMessage(currentChatId, text, profile).then(() => { chatInput.value = ''; stopTyping(currentChatId, userUid); }).catch(err => { window.NzeruUtils?.showToast?.('Failed to send: ' + err.message, 'error'); });
      };

      chatSendBtn.onclick = send;
      chatInput.onkeydown = (e) => {
        if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); send(); }
        else if (e.key === 'Enter' && e.shiftKey) {}
        else { if (currentChatId) startTyping(currentChatId, userUid, profile.name); }
      };
      chatInput.focus();

      if (chatAttachBtn) {
        chatAttachBtn.onclick = () => {
          const input = document.createElement('input');
          input.type = 'file';
          input.accept = 'image/*,.pdf,.doc,.docx,.txt';
          input.onchange = async (e) => {
            const file = e.target.files[0];
            if (!file || !currentChatId) return;
            sendMessage(currentChatId, `[Attachment: ${file.name}]`, profile, 'file').then(() => { window.NzeruUtils?.showToast?.('File sent', 'success'); }).catch(err => { window.NzeruUtils?.showToast?.('Failed to send file: ' + err.message, 'error'); });
          };
          input.click();
        };
      }
    }

    function _renderChatHeader(chat) {
      const isPublic = chat.type === 'public';
      const partner = _getChatPartner(chat);
      const isGroup = chat.type === 'class' || chat.type === 'teacher-subject' || chat.type === 'teacher-group';

      let avatarHtml, name, subtitle;
      if (isPublic) {
        avatarHtml = `<div class="chat-room-avatar chat-item-avatar-public"><svg xmlns="http://www.w3.org/2000/svg" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"/><line x1="2" y1="12" x2="22" y2="12"/><path d="M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z"/></svg></div>`;
        name = 'Global Public Chat';
        subtitle = 'Everyone can send messages';
      } else if (isGroup) {
        const memberCount = chat.participants ? chat.participants.length : 0;
        avatarHtml = `<div class="chat-room-avatar">${_initials(chat.name || 'G')}</div>`;
        name = chat.name || 'Group Chat';
        subtitle = memberCount + ' member' + (memberCount !== 1 ? 's' : '');
      } else if (partner) {
        const status = _getOnlineStatus(partner.uid, cachedData);
        avatarHtml = partner.photoURL
          ? `<div class="chat-room-avatar"><img src="${_esc(partner.photoURL)}" alt="" class="chat-room-avatar-img" />${status.online ? '<span class="online-dot"></span>' : ''}</div>`
          : `<div class="chat-room-avatar">${_initials(partner.name)}${status.online ? '<span class="online-dot"></span>' : ''}</div>`;
        name = partner.name;
        subtitle = status.online ? 'Online' : (status.lastSeen || partner.email || '');
      } else {
        avatarHtml = `<div class="chat-room-avatar">?</div>`;
        name = 'Unknown User';
        subtitle = '';
      }

      chatRoomHeader.innerHTML = `
        <div class="chat-room-info">
          ${avatarHtml}
          <div>
            <div class="chat-room-name">${_esc(name)}</div>
            <div class="chat-room-subtitle">${_esc(subtitle)}</div>
          </div>
        </div>
      `;
      lucide.createIcons();
    }

    
    function _loadChatMessages(chatId) {
      chatMessages.innerHTML = '<div class="chat-loading-messages">Loading messages...</div>';
      _renderedIds = new Set();
      _messagesInitialRender = false;

      if (activeChatListener) { activeChatListener(); activeChatListener = null; }
      if (activeTypingListener) { activeTypingListener(); activeTypingListener = null; }

      const unsub = listenToMessages(chatId, msgs => {
        if (!_messagesInitialRender) {
          _messagesInitialRender = true;
          _renderMessages(msgs);
          return;
        }
        const newMsgs = msgs.filter(m => !_renderedIds.has(m.id));
        if (newMsgs.length === 0) return;
        const noMsg = chatMessages.querySelector('.chat-no-messages');
        if (noMsg) noMsg.remove();
        const atBottom = chatMessages.scrollHeight - chatMessages.scrollTop - chatMessages.clientHeight < 80;
        const isCurrentChat = chatId === currentChatId;
        const notifPrefs = profile.notifications || {};
        newMsgs.forEach(msg => {
          _renderedIds.add(msg.id);
          _appendMessage(msg, msg.senderId === userUid);
          if (isCurrentChat && msg.senderId !== userUid) { markChatRead(chatId, userUid); }
          else if (!isCurrentChat && msg.senderId !== userUid && notifPrefs.chat !== false) {
            if (notifPrefs.desktop !== false) _requestNotifPermission().then(() => { _sendDesktopNotification(msg.senderName || 'New message', msg.text || '', profile.photoURL || ''); });
            if (notifPrefs.sound !== false) _playNotifSound();
          }
        });
        if (atBottom) chatMessages.scrollTop = chatMessages.scrollHeight;
      });
      activeChatListener = unsub;

      activeTypingListener = listenToTyping(chatId, typing => {
        const typingIndicator = chatMessages.querySelector('.chat-typing-indicator');
        const otherTypers = Object.keys(typing).filter(k => k !== userUid);
        if (otherTypers.length > 0) {
          const names = otherTypers.map(k => typing[k]?.name || 'Someone');
          const text = names.length === 1 ? `${names[0]} is typing...` : `${names.length} people are typing...`;
          if (typingIndicator) { typingIndicator.textContent = text; }
          else {
            const el = document.createElement('div');
            el.className = 'chat-typing-indicator';
            el.textContent = text;
            chatMessages.appendChild(el);
            chatMessages.scrollTop = chatMessages.scrollHeight;
          }
        } else if (typingIndicator) { typingIndicator.remove(); }
      });
      typingListeners.push(activeTypingListener);
    }

    function _renderMessages(msgs) {
      chatMessages.innerHTML = '';
      if (msgs.length === 0) { chatMessages.innerHTML = '<div class="chat-no-messages">No messages yet. Start the conversation!</div>'; return; }
      let lastDate = '';
      msgs.forEach(msg => {
        _renderedIds.add(msg.id);
        const isMine = msg.senderId === userUid;
        const dateStr = _formatDate(msg.timestamp);
        if (dateStr && dateStr !== lastDate) {
          lastDate = dateStr;
          const sep = document.createElement('div');
          sep.className = 'chat-date-separator';
          sep.textContent = dateStr;
          chatMessages.appendChild(sep);
        }
        _appendMessage(msg, isMine);
      });
      chatMessages.scrollTop = chatMessages.scrollHeight;
    }

    function _appendMessage(msg, isMine) {
      const div = document.createElement('div');
      div.className = 'chat-bubble' + (isMine ? ' chat-bubble-mine' : ' chat-bubble-theirs');
      div.setAttribute('role', 'listitem');

      if (currentChatType === 'public') {
        const roleBadge = msg.senderRole === 'administrator' ? '<span class="chat-role-badge chat-role-admin">Admin</span>'
          : msg.senderRole === 'teacher' ? '<span class="chat-role-badge chat-role-teacher">Teacher</span>' : '';
        const deleteBtn = msg.senderId === userUid
          ? `<button class="chat-delete-btn" title="Delete" data-msg-id="${msg.id}" aria-label="Delete message"><svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="3 6 5 6 21 6"/><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/></svg></button>` : '';
        div.innerHTML = `<div class="chat-bubble-header"><div class="chat-bubble-avatar">${_initials(msg.senderName)}</div><span class="chat-bubble-sender">${_esc(msg.senderName)}</span>${roleBadge}<span class="chat-bubble-time">${_formatMsgTime(msg.timestamp)}</span>${deleteBtn}</div><div class="chat-bubble-text">${_formatMessageText(msg.text || '')}</div>`;
      } else {
        const statusIcon = isMine ? '<span class="chat-msg-status"><svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><polyline points="20 6 9 17 4 12"/></svg></span>' : '';
        const deleteBtn = isMine ? `<button class="chat-delete-btn" title="Delete" data-msg-id="${msg.id}" aria-label="Delete message"><svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="3 6 5 6 21 6"/><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/></svg></button>` : '';
        div.innerHTML = `<div class="chat-bubble-text">${_formatMessageText(msg.text || '')}</div><div class="chat-bubble-footer"><span class="chat-bubble-time">${_formatMsgTime(msg.timestamp)}</span>${statusIcon}${deleteBtn}</div>`;
      }

      if (isMine) {
        const btn = div.querySelector('.chat-delete-btn');
        if (btn) {
          btn.addEventListener('click', (e) => {
            e.stopPropagation();
            if (confirm('Delete this message permanently?')) {
              deleteMessage(currentChatId, msg.id).then(() => { window.NzeruUtils?.showToast?.('Message deleted', 'success'); }).catch(err => { window.NzeruUtils?.showToast?.('Failed to delete: ' + err.message, 'error'); });
            }
          });
        }
      }

      chatMessages.appendChild(div);
    }

    function _formatMessageText(text) {
      let escaped = _esc(text);
      escaped = escaped.replace(/\n/g, '<br>');
      escaped = escaped.replace(/(https?:\/\/[^\s<]+)/g, '<a href="$1" target="_blank" rel="noopener" class="chat-link">$1</a>');
      return escaped;
    }

    async function _getOrCreateDirectChat(uid1, uid2, name1, name2) {
      const d = _db();
      if (!d) throw new Error('Firestore not initialized');
      const q1 = await d.collection('chats').where('type', '==', 'direct').where('participants', 'array-contains', uid1).get().catch(() => null);
      if (q1 && !q1.empty) {
        const match = q1.docs.find(doc => { const data = doc.data(); const p = data.participants || []; return p.includes(uid2); });
        if (match) return { id: match.id, ...match.data() };
      }
      return createChat({ type: 'direct', participants: [uid1, uid2] });
    }

    function _getChatSubtitle(chat, role) {
      if (chat.type === 'public') return 'Everyone can send messages';
      if (chat.type === 'class') return 'Class chat';
      if (chat.type === 'teacher-subject') return chat.name || 'Subject chat';
      if (chat.type === 'teacher-group') {
        var _tc = (chat.participants || []).length;
        return _tc + ' member' + (_tc !== 1 ? 's' : '');
      }
      if (chat.type === 'direct') return '';
      return '';
    }

    function _formatTime(timestamp) {
      if (!timestamp) return '';
      let date;
      if (typeof timestamp === 'object' && typeof timestamp.toDate === 'function') date = timestamp.toDate();
      else if (typeof timestamp === 'string' || typeof timestamp === 'number') date = new Date(timestamp);
      else return '';
      if (isNaN(date.getTime())) return '';
      const now = new Date();
      const diffMs = now - date;
      const diffDays = Math.floor(diffMs / (1000 * 60 * 60 * 24));
      if (diffDays === 0) return date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
      if (diffDays === 1) return 'Yesterday';
      if (diffDays < 7) return date.toLocaleDateString([], { weekday: 'short' });
      return date.toLocaleDateString([], { month: 'short', day: 'numeric' });
    }

    function _formatDate(timestamp) {
      if (!timestamp) return '';
      let date;
      if (typeof timestamp === 'object' && typeof timestamp.toDate === 'function') date = timestamp.toDate();
      else if (typeof timestamp === 'string' || typeof timestamp === 'number') date = new Date(timestamp);
      else return '';
      if (isNaN(date.getTime())) return '';
      const now = new Date();
      const diffMs = now - date;
      const diffDays = Math.floor(diffMs / (1000 * 60 * 60 * 24));
      if (diffDays === 0) return 'Today';
      if (diffDays === 1) return 'Yesterday';
      return date.toLocaleDateString([], { weekday: 'long', month: 'long', day: 'numeric' });
    }

    function _formatMsgTime(timestamp) {
      if (!timestamp) return '';
      let date;
      if (typeof timestamp === 'object' && typeof timestamp.toDate === 'function') date = timestamp.toDate();
      else if (typeof timestamp === 'string' || typeof timestamp === 'number') date = new Date(timestamp);
      else return '';
      if (isNaN(date.getTime())) return '';
      return date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    }

    
    (function _initNavButtons() {
      var activeRole = role || 'student';
      var portalMap = { student: 'StudentPortal', teacher: 'TeacherPortal', administrator: 'AdminPortal' };
      var portalObjName = portalMap[activeRole] || 'StudentPortal';

      function goToPortal() {
        var portalObj = window[portalObjName];
        if (portalObj && typeof portalObj.loadTab === 'function') {
          portalObj.loadTab('dashboard-home');
        } else {
          window.location.href = '../../../index.html';
        }
      }

      function goBackToChatList() {
        chatRoom.style.display = 'none';
        chatEmpty.style.display = 'flex';
        if (chatContainer) chatContainer.classList.remove('chat-open');
        area.querySelectorAll('.chat-item').forEach(function(el) { el.classList.remove('active'); });
        if (activeChatListener) { activeChatListener(); activeChatListener = null; }
        if (activeTypingListener) { activeTypingListener(); activeTypingListener = null; }
        currentChatId = null;
        currentChatType = null;
      }

      var backToPortalBtn = area.querySelector('#chatBackToPortalBtn');
      if (backToPortalBtn) backToPortalBtn.addEventListener('click', goToPortal);

      var backToListBtn = area.querySelector('#chatBackToListBtn');
      if (backToListBtn) backToListBtn.addEventListener('click', goBackToChatList);

      var backToPortalFromRoomBtn = area.querySelector('#chatBackToPortalFromRoomBtn');
      if (backToPortalFromRoomBtn) backToPortalFromRoomBtn.addEventListener('click', goToPortal);
    })();

    _loadChatsList();
  }

  async function _ensureClassChatWithNotif(chat, userUid, userName, roleLabel) {
    const d = _db();
    if (!d || !chat || !userUid) return;
    const chatRef = d.collection('chats').doc(chat.id);
    const chatSnap = await chatRef.get().catch(() => null);
    if (!chatSnap || !chatSnap.exists) return;
    const data = chatSnap.data() || {};
    const participants = data.participants || [];
    if (participants.includes(userUid)) return;
    participants.push(userUid);
    await chatRef.set({ participants }, { merge: true }).catch(() => {});
    if (window.NzeruNotifications && window.NzeruNotifications.createNotification) {
      try {
        await window.NzeruNotifications.createNotification({
          userId: userUid,
          title: 'Added to ' + (chat.name || 'Class Chat'),
          message: 'You have been added to the ' + (chat.name || 'Class Chat') + ' ' + roleLabel + ' chat.',
          type: 'chat_added',
          metadata: { chatId: chat.id, chatType: 'class' }
        });
      } catch (_) {}
    }
  }

  async function addUserToClassChat(classId, userUid) {
    const d = _db();
    if (!d || !classId || !userUid) return null;
    const userSnap = await d.collection('users').doc(userUid).get().catch(() => null);
    const userName = (userSnap && userSnap.exists) ? (userSnap.data().name || userSnap.data().email || 'User') : 'User';
    const chat = await ensureClassChat(classId, '', '');
    if (chat) await _ensureClassChatWithNotif(chat, userUid, userName, 'student');
    return chat;
  }

  async function addTeacherToClassChat(classId, teacherUid) {
    const d = _db();
    if (!d || !classId || !teacherUid) return null;
    const teacherSnap = await d.collection('users').doc(teacherUid).get().catch(() => null);
    const teacherName = (teacherSnap && teacherSnap.exists) ? (teacherSnap.data().name || teacherSnap.data().email || 'Teacher') : 'Teacher';
    const chat = await ensureClassChat(classId, '', '');
    if (chat) await _ensureClassChatWithNotif(chat, teacherUid, teacherName, 'teacher');
    return chat;
  }

  async function addTeacherToProgrammeGroups(teacherId) {
    const d = _db();
    if (!d || !teacherId) return;
    const snap = await d.collection('users').doc(teacherId).get().catch(() => null);
    if (!snap || !snap.exists) return;
    const data = snap.data() || {};
    const programmes = data.assignedProgrammes || {};
    const tGroups = new Set();
    if (programmes.msce && programmes.msce.length > 0) tGroups.add('msce');
    if (programmes.igcse && programmes.igcse.length > 0) tGroups.add('igcse');
    if (programmes.professional && programmes.professional.length > 0) tGroups.add('professional');
    tGroups.add('all');
    await ensureTeacherGroups();
    var allGroupKeys = Object.keys(TEACHER_GROUP_IDS);
    for (var i = 0; i < allGroupKeys.length; i++) {
      var key = allGroupKeys[i];
      var chat = await ensureTeacherGroupChat(key, TEACHER_GROUP_NAMES[key]);
      if (!chat) continue;
      if (tGroups.has(key)) {
        await _ensureChatMembership(chat.id, teacherId);
      } else {
        await _removeChatMembership(chat.id, teacherId);
      }
    }
  }

  async function _ensureChatMembership(chatId, userUid) {
    const d = _db();
    if (!d || !chatId || !userUid) return;
    const ref = d.collection('chats').doc(chatId);
    const snap = await ref.get().catch(() => null);
    if (!snap || !snap.exists) return;
    const data = snap.data() || {};
    const participants = data.participants || [];
    if (participants.includes(userUid)) return;
    participants.push(userUid);
    await ref.set({ participants }, { merge: true }).catch(() => {});
  }

  async function _removeChatMembership(chatId, userUid) {
    const d = _db();
    if (!d || !chatId || !userUid) return;
    const ref = d.collection('chats').doc(chatId);
    const snap = await ref.get().catch(() => null);
    if (!snap || !snap.exists) return;
    var participants = snap.data().participants || [];
    var idx = participants.indexOf(userUid);
    if (idx === -1) return;
    participants.splice(idx, 1);
    await ref.set({ participants }, { merge: true }).catch(() => {});
  }

  async function ensureClassChat(classId, className, programmeType) {
    const d = _db();
    if (!d || !classId) return null;
    const existing = await findChat({ classId, type: 'class' });
    if (existing) return existing;
    return createChat({ type: 'class', name: (className || classId) + ' Class Chat', classId, programmeType: programmeType || '', participants: [], teacherIds: [] });
  }

  async function ensureTeacherGroupChat(groupKey, groupName) {
    const d = _db();
    if (!d) return null;
    const chatId = TEACHER_GROUP_IDS[groupKey];
    if (!chatId) return null;
    const ref = d.collection('chats').doc(chatId);
    const snap = await ref.get().catch(() => null);
    if (snap && snap.exists) return { id: snap.id, ...snap.data() };
    await ref.set({
      type: 'teacher-group',
      name: groupName,
      groupKey,
      participants: [],
      createdBy: 'system',
      createdAt: firebase.firestore.FieldValue.serverTimestamp(),
      lastMessage: '',
      lastMessageAt: firebase.firestore.FieldValue.serverTimestamp()
    });
    return { id: chatId, type: 'teacher-group', name: groupName, groupKey, participants: [] };
  }

  async function ensureTeacherGroups() {
    const d = _db();
    if (!d) return;
    const keys = Object.keys(TEACHER_GROUP_IDS);
    await Promise.all(keys.map(k => ensureTeacherGroupChat(k, TEACHER_GROUP_NAMES[k])));
  }

  async function ensureAllClassGroups() {
    const d = _db();
    if (!d) return;
    try {
      const classSnap = await d.collection('classes').where('status', '!=', 'archived').get().catch(() => null);
      if (!classSnap || classSnap.empty) return;
      for (const doc of classSnap.docs) {
        const classData = doc.data() || {};
        await ensureClassChat(doc.id, classData.name || doc.id, classData.programme || classData.type || '');
      }
    } catch (err) { console.warn('[NzeruChat] ensureAllClassGroups error:', err); }
    await ensureTeacherGroups();
  }

  function _requestNotifPermission() {
    if (!('Notification' in window)) return Promise.resolve(false);
    if (Notification.permission === 'granted') return Promise.resolve(true);
    if (Notification.permission === 'denied') return Promise.resolve(false);
    return Notification.requestPermission().then(p => p === 'granted');
  }

  function _sendDesktopNotification(title, body, avatarUrl) {
    if (!('Notification' in window) || Notification.permission !== 'granted') return;
    try { const n = new Notification(title, { body: body || '', icon: avatarUrl || '/favicon.ico', silent: true }); setTimeout(() => n.close(), 5000); } catch (_) {}
  }

  function _playNotifSound() {
    try {
      const ctx = new (window.AudioContext || window.webkitAudioContext)();
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.connect(gain); gain.connect(ctx.destination);
      osc.frequency.value = 520; osc.type = 'sine';
      gain.gain.setValueAtTime(0.15, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.3);
      osc.start(ctx.currentTime); osc.stop(ctx.currentTime + 0.3);
    } catch (_) {}
  }

  async function getOrCreateChat(uid1, uid2) {
    const d = _db();
    if (!d) throw new Error('Firestore not initialized');
    const q1 = await d.collection('chats').where('type', '==', 'direct').where('participants', 'array-contains', uid1).get().catch(() => null);
    if (q1 && !q1.empty) {
      const match = q1.docs.find(doc => { const data = doc.data(); const p = data.participants || []; return p.includes(uid2); });
      if (match) return { id: match.id, ...match.data() };
    }
    return createChat({ type: 'direct', participants: [uid1, uid2] });
  }

  async function deleteChat(chatId) {
    const d = _db();
    if (!d || !chatId) throw new Error('Invalid chat ID');
    if (chatId === PUBLIC_CHAT_ID) throw new Error('Cannot delete Global Public Chat');
    const chatDoc = await d.collection('chats').doc(chatId).get().catch(() => null);
    if (!chatDoc || !chatDoc.exists) throw new Error('Chat not found');
    if (chatDoc.data().type === 'class') throw new Error('Cannot delete Class Chats');
    const msgsSnap = await d.collection('chats').doc(chatId).collection('messages').get().catch(() => null);
    if (msgsSnap && !msgsSnap.empty) {
      const batch = d.batch();
      msgsSnap.docs.forEach(m => batch.delete(m.ref));
      batch.delete(chatDoc.ref);
      await batch.commit();
    } else {
      await chatDoc.ref.delete();
    }
    return { success: true };
  }

  function cleanup() {
    _unsubs.forEach(u => { try { if (typeof u === 'function') u(); } catch (_) {} });
    _unsubs.length = 0;
    _activeChatId = null;
    _activeChatType = null;
    _currentChatPartner = null;
  }

  async function openChatById(chatId) {
    const d = _db();
    if (!d || !chatId) return;
    const snap = await d.collection('chats').doc(chatId).get().catch(() => null);
    if (!snap || !snap.exists) return;
    const chat = { id: snap.id, ...snap.data() };
    if (typeof _openChat === 'function') {
      _cleanupListeners();
      if (typeof _loadChatsList === 'function') _loadChatsList();
      setTimeout(() => _openChat(chat), 400);
    }
  }

  const _existing = window.NzeruChat || {};
  Object.assign(_existing, {
    renderChatTab, findChat, createChat, sendMessage, deleteMessage, fetchMessages,
    listenToMessages, listenToUserChats, ensurePublicChat, ensureClassChat, ensureAllClassGroups,
    ensureTeacherGroups, ensureTeacherGroupChat, addTeacherToProgrammeGroups,
    markChatRead, getUnreadCount, getOrCreateChat, deleteChat, startTyping, stopTyping,
    addUserToClassChat, addTeacherToClassChat, openChatById,
    requestNotifPermission: _requestNotifPermission,
    sendDesktopNotification: _sendDesktopNotification,
    playNotifSound: _playNotifSound,
    TEACHER_GROUP_IDS, TEACHER_GROUP_NAMES,
    PUBLIC_CHAT_ID, cleanup,
    ensureLoaded: function () { return Promise.resolve(); },
    _loaded: true
  });
  window.NzeruChat = _existing;
})();
