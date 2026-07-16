// NZERU AI Assistant - Chat Controller (v4 — Rotating Questions + Bigger Panel)

(function () {
  const isInPagesFolder = window.location.pathname.includes('/pages/');
  const prefix = isInPagesFolder ? '../' : '';

  // ── DOM Elements ──────────────────────────────────────────────────────────
  const container       = document.getElementById('nzeruAiAssistantContainer');
  const mascot          = document.getElementById('nzeruAiMascot');
  const bubble          = document.getElementById('nzeruAiBubble');
  const badge           = document.getElementById('nzeruAiBadge');
  const panel           = document.getElementById('nzeruChatPanel');
  const chatMessages    = document.getElementById('nzeruChatMessages');
  const chatInput       = document.getElementById('nzeruChatInput');
  const sendBtn         = document.getElementById('nzeruSendBtn');
  const closeBtn        = document.getElementById('nzeruCloseBtn');
  const minimizeBtn     = document.getElementById('nzeruMinimizeBtn');
  const themeToggle     = document.getElementById('nzeruThemeToggle');
  const typingIndicator = document.getElementById('nzeruTypingIndicator');
  const suggestionsBox  = document.getElementById('nzeruChatSuggestions');

  if (!panel || !mascot) return;

  // ── Rotating Question Sets ────────────────────────────────────────────────
  // Each click on a chip will rotate to the next set automatically.
  const questionSets = [
    [
      "How do I register?",
      "What courses are available?",
      "What are the fees?",
      "Contact support",
      "Student portal",
      "About NZERU"
    ],
    [
      "MSCE subjects?",
      "IGCSE subjects?",
      "Professional courses?",
      "How long are courses?",
      "Do you offer certificates?",
      "Are classes online?"
    ],
    [
      "Excel training details?",
      "Research methodology course?",
      "Project management course?",
      "Monitoring & Evaluation course?",
      "Data analysis course?",
      "Proposal writing course?"
    ],
    [
      "Monthly tuition fees?",
      "Extra subjects cost?",
      "TNM Mpamba payment?",
      "Airtel Money account?",
      "Bank transfer details?",
      "Can I pay later?"
    ],
    [
      "How do I submit application?",
      "When is registration deadline?",
      "Do you support students outside Blantyre?",
      "Self-paced or live sessions?",
      "How to access the portal?",
      "WhatsApp number?"
    ],
    [
      "What documents do I need?",
      "Can I study part-time?",
      "Are there weekend classes?",
      "What is the admission process?",
      "How do I get exam results?",
      "Can I pay in installments?"
    ],
    [
      "What are the entry requirements?",
      "Do you offer career guidance?",
      "How do I join the WhatsApp group?",
      "Can I ask about payment plans?",
      "Do you have tutor support?",
      "How do I contact the admin team?"
    ],
    [
      "What subjects are available for MSCE?",
      "What are the professional development topics?",
      "Do you offer online lessons?",
      "How do I reset my portal password?",
      "Can I switch programs after applying?",
      "What is the first step to enroll?"
    ]
  ];

  let currentSetIndex = 0;

  // ── Version-based cache busting ───────────────────────────────────────────
  const ASSISTANT_VERSION = 'v4-local';
  const storedVersion = localStorage.getItem('nzeru_assistant_version');
  if (storedVersion !== ASSISTANT_VERSION) {
    localStorage.removeItem('nzeru_chat_history');
    localStorage.setItem('nzeru_assistant_version', ASSISTANT_VERSION);
  }

  // ── Conversation Memory ───────────────────────────────────────────────────
  let chatHistory = [];

  // ── Chat History Persistence ──────────────────────────────────────────────
  function loadChatHistory() {
    try {
      const stored = localStorage.getItem('nzeru_chat_history');
      if (stored) {
        chatHistory = JSON.parse(stored);
        renderHistory();
      } else {
        addBotMessage(
          "👋 Hello! I am your NZERU Assistant.\n\nI can help with:\n📝 Registration\n📚 Courses & Subjects\n💰 Fees & Payment\n📞 Contact & Support\n🔐 Student Portal\n\nTap a suggested question below or type your own!"
        );
      }
    } catch (e) {
      console.warn("Failed to load chat history:", e);
    }
  }

  function saveChatHistory() {
    try {
      localStorage.setItem('nzeru_chat_history', JSON.stringify(chatHistory.slice(-20)));
    } catch (e) { /* silent */ }
  }

  // ── Render ────────────────────────────────────────────────────────────────
  function renderHistory() {
    chatMessages.innerHTML = '';
    chatHistory.forEach(msg => {
      if (msg.isWhatsApp) {
        appendWhatsAppFallback(false);
      } else {
        appendMessageBubble(msg.text, msg.sender, msg.timestamp, false);
      }
    });
    scrollToBottom();
  }

  // Light markdown rendering: **bold** and newlines
  function formatText(raw) {
    return raw
      .replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>')
      .replace(/\n/g, '<br>');
  }

  function appendMessageBubble(text, sender, timestampStr, animate = true) {
    const time = timestampStr || now();
    const msgDiv = document.createElement('div');
    msgDiv.className = `nzeru-msg ${sender === 'user' ? 'outgoing' : 'incoming'}`;

    const textSpan = document.createElement('span');
    textSpan.innerHTML = formatText(text);
    msgDiv.appendChild(textSpan);

    // Append contextual navigation action buttons for bot messages
    if (sender === 'bot') {
      const actions = getChatActions(text);
      if (actions.length > 0) {
        const btnContainer = document.createElement('div');
        btnContainer.className = 'nzeru-action-btn-container';
        actions.forEach(act => {
          const link = document.createElement('a');
          link.href = act.url;
          link.className = 'nzeru-action-link';
          link.textContent = act.label; // textContent avoids HTML injection
          if (/^https?:\/\//.test(act.url)) {
            link.target = '_blank';
            link.rel = 'noopener noreferrer';
          }
          btnContainer.appendChild(link);
        });
        msgDiv.appendChild(btnContainer);
      }
    }

    const timeSpan = document.createElement('small');
    timeSpan.className = 'nzeru-msg-time';
    timeSpan.textContent = time;
    msgDiv.appendChild(timeSpan);

    if (!animate) msgDiv.style.animation = 'none';
    chatMessages.appendChild(msgDiv);
    scrollToBottom();
  }

  // ── WhatsApp Fallback Message ─────────────────────────────────────────────
  function appendWhatsAppFallback(animate = true) {
    const time = now();
    const msgDiv = document.createElement('div');
    msgDiv.className = 'nzeru-msg incoming';

    // Green WhatsApp button — NO href with # to avoid stray characters
    const waBtn = document.createElement('a');
    const waLink = (window.GeminiConfig && window.GeminiConfig.whatsappLink)
      ? window.GeminiConfig.whatsappLink
      : 'https://wa.me/265998727733?text=Hello%20NZERU%20Education%20Hub%2C%20I%20have%20an%20inquiry.';
    waBtn.href  = waLink || 'https://wa.me/265998727733?text=Hello%20NZERU%20Education%20Hub%2C%20I%20have%20an%20inquiry.';
    waBtn.target = '_blank';
    waBtn.rel    = 'noopener noreferrer';
    waBtn.className = 'nzeru-whatsapp-btn';
    waBtn.setAttribute('aria-label', 'Chat on WhatsApp');

    // Build button contents safely without innerHTML
    const waIcon = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    waIcon.setAttribute('viewBox', '0 0 24 24');
    waIcon.setAttribute('width', '17');
    waIcon.setAttribute('height', '17');
    waIcon.setAttribute('fill', 'currentColor');
    waIcon.style.flexShrink = '0';
    const waPath = document.createElementNS('http://www.w3.org/2000/svg', 'path');
    waPath.setAttribute('d', 'M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413z');
    waIcon.appendChild(waPath);
    waBtn.appendChild(waIcon);
    waBtn.appendChild(document.createTextNode(' Chat on WhatsApp'));
    msgDiv.appendChild(waBtn);

    const timeSpan = document.createElement('small');
    timeSpan.className = 'nzeru-msg-time';
    timeSpan.textContent = time;
    msgDiv.appendChild(timeSpan);

    if (!animate) msgDiv.style.animation = 'none';
    chatMessages.appendChild(msgDiv);
    scrollToBottom();
  }

  // ── Message Adders ────────────────────────────────────────────────────────
  function now() {
    return new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  }

  function addBotMessage(text) {
    const timestamp = now();
    chatHistory.push({ sender: 'bot', text, timestamp });
    appendMessageBubble(text, 'bot', timestamp);
    saveChatHistory();
  }

  function addUserMessage(text) {
    const timestamp = now();
    chatHistory.push({ sender: 'user', text, timestamp });
    appendMessageBubble(text, 'user', timestamp);
    saveChatHistory();
  }

  function addWhatsAppFallback() {
    chatHistory.push({ isWhatsApp: true });
    appendWhatsAppFallback(true);
    saveChatHistory();
  }

  // ── Navigation Action Buttons (NO # hrefs) ────────────────────────────────
  function getChatActions(text) {
    const actions = [];
    const t = text.toLowerCase();

    if (t.includes('register') || t.includes('enroll') || t.includes('apply') || t.includes('application')) {
      if (t.includes('msce') || t.includes('secondary') || t.includes('igsce') || t.includes('igcse')) {
        actions.push({ label: '📝 MSCE/IGCSE Registration Form', url: `${prefix}pages/register-msce-igsce.html` });
      } else if (t.includes('professional') || t.includes('excel') || t.includes('research') || t.includes('m&e') || t.includes('project')) {
        actions.push({ label: '💼 Professional Course Registration', url: `${prefix}pages/register-professional-development.html` });
      } else {
        actions.push({ label: '📝 MSCE/IGCSE Registration Form', url: `${prefix}pages/register-msce-igsce.html` });
        actions.push({ label: '💼 Professional Course Registration', url: `${prefix}pages/register-professional-development.html` });
      }
    }

    if (t.includes('course') || t.includes('subject') || t.includes('lesson') || t.includes('programme')) {
      if (!actions.some(a => a.url.includes('msce-igsce.html')))
        actions.push({ label: '📚 MSCE/IGCSE Lessons Page', url: `${prefix}pages/msce-igsce.html` });
      if (!actions.some(a => a.url.includes('professional-development')))
        actions.push({ label: '🎓 Professional Courses Page', url: `${prefix}pages/professional-development.html` });
    }

    if (t.includes('contact') || t.includes('whatsapp') || t.includes('phone') || t.includes('email') || t.includes('reach')) {
      actions.push({
        label: '💬 Chat on WhatsApp',
        url: 'https://wa.me/265998727733?text=Hello%20NZERU%20Education%20Hub%2C%20I%20have%20an%20inquiry.'
      });
    }

    if (t.includes('portal') || t.includes('login') || t.includes('dashboard')) {
      actions.push({ label: '🔐 Student Portal Login', url: `${prefix}pages/dashboard.html` });
    }

    return actions;
  }

  // ── Rotating Suggested Questions ──────────────────────────────────────────
  function loadSuggestedQuestions(setIndex) {
    const qs = questionSets[setIndex % questionSets.length];
    suggestionsBox.innerHTML = '';
    qs.forEach(q => {
      const chip = document.createElement('button');
      chip.className = 'nzeru-suggestion-chip';
      chip.type = 'button';
      chip.textContent = q;
      chip.addEventListener('click', (e) => {
        e.preventDefault();
        e.stopPropagation();

        // Rotate to the next question set immediately so the suggestions keep expanding.
        currentSetIndex = (currentSetIndex + 1) % questionSets.length;
        loadSuggestedQuestions(currentSetIndex);
        handleUserSubmit(q);
      });
      suggestionsBox.appendChild(chip);
    });
  }

  // ── UI Utilities ──────────────────────────────────────────────────────────
  function scrollToBottom() {
    chatMessages.scrollTop = chatMessages.scrollHeight;
  }
  function showTypingIndicator() {
    typingIndicator.style.display = 'flex';
    scrollToBottom();
  }
  function hideTypingIndicator() {
    typingIndicator.style.display = 'none';
  }

  function setPanelState(isOpen) {
    panel.classList.toggle('open', isOpen);
    panel.classList.remove('minimized');
    panel.style.opacity = isOpen ? '1' : '0';
    panel.style.transform = isOpen ? 'translateY(0) scale(1)' : 'translateY(20px) scale(0.95)';
    panel.style.pointerEvents = isOpen ? 'auto' : 'none';
    panel.setAttribute('aria-hidden', isOpen ? 'false' : 'true');

    if (bubble) {
      bubble.classList.toggle('show', !isOpen);
    }

    if (isOpen) {
      setTimeout(scrollToBottom, 150);
    }
  }

  window.openNzeruAssistant = () => {
    setPanelState(true);
    if (badge && badge.classList.contains('show')) {
      badge.classList.remove('show');
      localStorage.setItem('nzeru_assistant_visited', 'true');
    }
  };

  window.closeNzeruAssistant = () => setPanelState(false);

  // ── Message Submission Handler ────────────────────────────────────────────
  async function handleUserSubmit(text) {
    const query = (text || chatInput.value).trim();
    if (!query) return;

    chatInput.value = '';
    chatInput.focus();

    addUserMessage(query);
    showTypingIndicator();

    // Small delay so typing indicator feels natural
    await new Promise(r => setTimeout(r, 500));

    try {
      const reply = await askAI(query, chatHistory);
      hideTypingIndicator();
      addBotMessage(reply);
    } catch (err) {
      hideTypingIndicator();
      if (err.message === 'UNKNOWN_QUESTION') {
        addWhatsAppFallback();
      } else {
        addBotMessage('Something went wrong. Please try again or contact us on WhatsApp.');
      }
    }
  }

  // ── Event Listeners ───────────────────────────────────────────────────────
  const togglePanel = (e) => {
    if (e) {
      e.preventDefault();
      e.stopPropagation();
    }

    const isOpen = panel.classList.contains('open');
    if (isOpen) {
      setPanelState(false);
    } else {
      setPanelState(true);
      if (badge && badge.classList.contains('show')) {
        badge.classList.remove('show');
        localStorage.setItem('nzeru_assistant_visited', 'true');
      }
    }
  };

  mascot.tabIndex = 0;
  const openFromMascot = (e) => {
    if (e) {
      e.preventDefault();
      e.stopPropagation();
    }
    setPanelState(true);
    if (badge && badge.classList.contains('show')) {
      badge.classList.remove('show');
      localStorage.setItem('nzeru_assistant_visited', 'true');
    }
  };

  ['click', 'pointerup', 'touchend'].forEach((eventName) => {
    mascot.addEventListener(eventName, openFromMascot);
  });

  mascot.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      openFromMascot(e);
    }
  });

  closeBtn.addEventListener('click', (e) => {
    e.stopPropagation();
    setPanelState(false);
  });

  minimizeBtn.addEventListener('click', (e) => {
    e.stopPropagation();
    const isMin = panel.classList.toggle('minimized');
    minimizeBtn.innerText = isMin ? '⤢' : '−';
  });

  document.addEventListener('click', (e) => {
    if (!container.contains(e.target) && panel.classList.contains('open')) {
      setPanelState(false);
    }
  });

  sendBtn.addEventListener('click', () => handleUserSubmit());
  chatInput.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') { e.preventDefault(); handleUserSubmit(); }
  });

  // ── Dark Mode ─────────────────────────────────────────────────────────────
  function initTheme() {
    const saved = localStorage.getItem('nzeru_assistant_theme');
    const prefersDark = window.matchMedia('(prefers-color-scheme: dark)').matches;
    const dark = saved === 'dark' || (!saved && prefersDark);
    panel.classList.toggle('dark', dark);
    themeToggle.innerText = dark ? '☀️' : '🌙';
  }

  themeToggle.addEventListener('click', (e) => {
    e.stopPropagation();
    const isDark = panel.classList.toggle('dark');
    themeToggle.innerText = isDark ? '☀️' : '🌙';
    localStorage.setItem('nzeru_assistant_theme', isDark ? 'dark' : 'light');
  });

  // ── Init ──────────────────────────────────────────────────────────────────
  initTheme();
  loadChatHistory();
  loadSuggestedQuestions(currentSetIndex);

})();
