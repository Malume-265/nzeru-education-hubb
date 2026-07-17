// NZERU AI Assistant - Orchestrator & DOM Scanner

(function () {
  const isInPagesFolder = window.location.pathname.includes('/pages/');
  const prefix = isInPagesFolder ? '../' : '';

  // ────── DYNAMIC LOADER FOR STYLES & SCRIPTS ──────
  function loadStylesheet(url) {
    if (document.querySelector(`link[href="${url}"]`)) return;
    const link = document.createElement('link');
    link.rel = 'stylesheet';
    link.href = url;
    document.head.appendChild(link);
  }

  function loadScript(url) {
    return new Promise((resolve, reject) => {
      // Check if already loaded
      if (document.querySelector(`script[src="${url}"]`)) {
        resolve();
        return;
      }
      const script = document.createElement('script');
      script.src = url;
      script.onload = resolve;
      script.onerror = () => reject(new Error(`Failed to load script: ${url}`));
      document.body.appendChild(script);
    });
  }

  // ────── DOM STRUCTURE & SCANNING ENGINE ──────
  function getWebsiteContext() {
    try {
      const pageTitle = document.title || "NZERU Education Hub";
      const currentUrl = window.location.href;
      
      // Extract Headings
      const headings = Array.from(document.querySelectorAll('h1, h2, h3'))
        .map(h => h.innerText.trim())
        .filter(text => text.length > 0)
        .slice(0, 15);

      // Extract Forms and Inputs
      const forms = Array.from(document.querySelectorAll('form')).map((form, index) => {
        const formId = form.id || `form-${index}`;
        const inputs = Array.from(form.querySelectorAll('input, select, textarea')).map(input => {
          const name = input.name || input.id || "unnamed";
          const type = input.type || input.tagName.toLowerCase();
          const labelEl = form.querySelector(`label[for="${input.id}"]`) || input.closest('label');
          const labelText = labelEl ? labelEl.innerText.trim() : "";
          return `${type} (name: "${name}"${labelText ? `, label: "${labelText}"` : ""})`;
        });
        return `Form ID: "${formId}" with inputs: [${inputs.join(', ')}]`;
      });

      // Extract Important Links & Buttons
      const buttons = Array.from(document.querySelectorAll('button, a.btn, a.cta-btn, .review-action-btn'))
        .map(btn => {
          const text = btn.innerText.trim();
          const dest = btn.tagName.toLowerCase() === 'a' ? btn.getAttribute('href') : 'triggers form action';
          return `Button/Link: "${text}" (dest: "${dest}")`;
        })
        .filter(b => b.length > 0)
        .slice(0, 20);

      // Extract Main Text (limit to 12000 characters to prevent token overload)
      const pageText = document.body.innerText.slice(0, 12000);

      const domContext = `
Active Page: "${pageTitle}"
URL: "${currentUrl}"

Headings present:
${headings.map(h => `- ${h}`).join('\n')}

Forms present:
${forms.map(f => `- ${f}`).join('\n')}

Interactive elements / Buttons / Links:
${buttons.map(b => `- ${b}`).join('\n')}

Full page visible text snippet:
${pageText}
`;
      return domContext;
    } catch (e) {
      console.warn("DOM scanning failed:", e);
      return "Current page context is unavailable.";
    }
  }

  // ────── INJECT CHATBOT ELEMENT STRUCTURE ──────
  function injectAssistantMarkup() {
    if (document.getElementById('nzeruAiAssistantContainer')) return;

    const container = document.createElement('div');
    container.id = 'nzeruAiAssistantContainer';
    container.className = 'nzeru-ai-container';

    container.innerHTML = `
      <!-- Speech Bubble -->
      <div class="nzeru-ai-bubble" id="nzeruAiBubble">👋 Need Help?</div>

      <!-- Mascot Wrapper -->
      <div class="nzeru-ai-mascot-wrapper" id="nzeruAiMascot" role="button" tabindex="0" aria-label="Open NZERU Assistant" onclick="if (window.openNzeruAssistant) window.openNzeruAssistant();" onkeydown="if (event.key === 'Enter' || event.key === ' ') { event.preventDefault(); if (window.openNzeruAssistant) window.openNzeruAssistant(); }">
        <div class="nzeru-ai-badge" id="nzeruAiBadge"></div>
        <svg class="nzeru-ai-mascot-svg" viewBox="0 0 70 70" xmlns="http://www.w3.org/2000/svg">
          <!-- SVG Styles for transforms relative to eyes' centers -->
          <style>
            .nzeru-mascot-eye-left { transform-origin: 24px 32px; }
            .nzeru-mascot-eye-right { transform-origin: 46px 32px; }
          </style>
          <!-- Mascot Outer Circle -->
          <circle cx="35" cy="35" r="30" fill="url(#nzeruMascotGrad)" stroke="#7c3ded" stroke-width="2.5"/>
          <!-- Mascot Blush Cheeks -->
          <circle cx="16" cy="38" r="3.5" fill="#ff4757" opacity="0.35"/>
          <circle cx="54" cy="38" r="3.5" fill="#ff4757" opacity="0.35"/>
          <!-- Eyes -->
          <ellipse class="nzeru-mascot-eye nzeru-mascot-eye-left" cx="24" cy="32" rx="4" ry="6.5" fill="#2d1a47"/>
          <ellipse class="nzeru-mascot-eye nzeru-mascot-eye-right" cx="46" cy="32" rx="4" ry="6.5" fill="#2d1a47"/>
          <!-- Curved Mouth -->
          <path class="nzeru-mascot-mouth" id="nzeruMascotMouth" d="M 28 46 Q 35 50 42 46" stroke="#2d1a47" stroke-width="3.5" stroke-linecap="round" fill="none"/>
          
          <defs>
            <linearGradient id="nzeruMascotGrad" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stop-color="#ffffff" />
              <stop offset="100%" stop-color="#f5eefc" />
            </linearGradient>
          </defs>
        </svg>
      </div>

      <!-- Chat Panel Skeleton -->
      <div class="nzeru-chat-panel" id="nzeruChatPanel">
        <!-- Header -->
        <div class="nzeru-chat-header">
          <div class="nzeru-chat-header-info">
            <div class="nzeru-header-mascot">
              <svg viewBox="0 0 70 70" width="22" height="22">
                <circle cx="35" cy="35" r="30" fill="#fff" stroke="#7c3ded" stroke-width="2"/>
                <ellipse cx="24" cy="32" rx="4" ry="6" fill="#7c3ded"/>
                <ellipse cx="46" cy="32" rx="4" ry="6" fill="#7c3ded"/>
                <path d="M 28 40 Q 35 45 42 40" stroke="#7c3ded" stroke-width="3" stroke-linecap="round" fill="none"/>
              </svg>
            </div>
            <div class="nzeru-header-details">
              <h4>NZERU Assistant</h4>
              <div class="nzeru-header-status">
                <span class="nzeru-status-dot"></span>
                <span>Active Website Employee</span>
              </div>
            </div>
          </div>
          <div class="nzeru-chat-controls">
            <button class="nzeru-control-btn" id="nzeruThemeToggle" title="Toggle Theme" aria-label="Toggle Dark Mode">🌙</button>
            <button class="nzeru-control-btn" id="nzeruMinimizeBtn" title="Minimize Chat" aria-label="Minimize Chat">−</button>
            <button class="nzeru-control-btn" id="nzeruCloseBtn" title="Close Chat" aria-label="Close Chat">×</button>
          </div>
        </div>

        <!-- Messages Area -->
        <div class="nzeru-chat-messages" id="nzeruChatMessages">
          <!-- Messages dynamically populated by chat.js -->
        </div>

        <!-- Typing Indicator -->
        <div class="nzeru-typing-indicator" id="nzeruTypingIndicator">
          <span class="nzeru-typing-dot"></span>
          <span class="nzeru-typing-dot"></span>
          <span class="nzeru-typing-dot"></span>
        </div>

        <!-- Suggestion Chips -->
        <div class="nzeru-chat-suggestions-wrap" id="nzeruSuggestionsWrap">
          <div class="nzeru-chat-suggestions-title">💡 Suggested Questions</div>
          <div class="nzeru-chat-suggestions" id="nzeruChatSuggestions">
            <!-- Chips populated by chat.js -->
          </div>
        </div>

        <!-- Footer Input -->
        <div class="nzeru-chat-footer">
          <div class="nzeru-chat-input-wrapper">
            <input type="text" class="nzeru-chat-input" id="nzeruChatInput" placeholder="Ask about registration, fees, courses..." autocomplete="off">
          </div>
          <button class="nzeru-send-btn" id="nzeruSendBtn" aria-label="Send Message">
            <svg viewBox="0 0 24 24">
              <path d="M2.01 21L23 12 2.01 3 2 10l15 2-15 2z"/>
            </svg>
          </button>
        </div>
      </div>
    `;

    document.body.appendChild(container);
  }

  // ────── SPEECH BUBBLE MESSAGE ROTATOR ──────
  const bubbleMessages = [
    "👋 Need Help?",
    "🎓 Registration Open!",
    "📚 Explore Our Courses",
    "💰 Ask About Fees",
    "🤖 Ask Me Anything!",
    "🚀 How Can I Help Today?"
  ];
  let currentBubbleIndex = 0;
  let bubbleInterval = null;

  function startBubbleRotator() {
    const bubble = document.getElementById('nzeruAiBubble');
    if (!bubble) return;

    // Show initially after 1.5s
    setTimeout(() => {
      // Don't show if panel is already open
      const panel = document.getElementById('nzeruChatPanel');
      if (panel && panel.classList.contains('open')) return;
      
      bubble.classList.add('show');
    }, 1500);

    bubbleInterval = setInterval(() => {
      bubble.classList.remove('show');
      setTimeout(() => {
        const panel = document.getElementById('nzeruChatPanel');
        if (panel && panel.classList.contains('open')) return;

        currentBubbleIndex = (currentBubbleIndex + 1) % bubbleMessages.length;
        bubble.textContent = bubbleMessages[currentBubbleIndex];
        bubble.classList.add('show');
      }, 500); // 0.5s transition out-in
    }, 5500);
  }

  // ────── MASCOT BLINKING SYSTEM ──────
  function startBlinkSystem() {
    const eyes = document.querySelectorAll('.nzeru-mascot-eye');
    if (eyes.length === 0) return;

    const triggerBlink = () => {
      eyes.forEach(eye => eye.classList.add('blink'));
      setTimeout(() => {
        eyes.forEach(eye => eye.classList.remove('blink'));
        
        // Schedule next blink in 4-6 seconds
        const nextBlinkTime = 4000 + Math.random() * 2000;
        setTimeout(triggerBlink, nextBlinkTime);
      }, 150);
    };

    // First trigger
    setTimeout(triggerBlink, 3000);
  }

  // ────── FIRST VISIT NOTIFICATION BADGE ──────
  function setupNotificationBadge() {
    const badge = document.getElementById('nzeruAiBadge');
    if (!badge) return;

    const visited = localStorage.getItem('nzeru_assistant_visited');
    if (!visited) {
      badge.classList.add('show');
    }
  }

  // ────── INITIALIZE ALL ENGINE COMPONENTS ──────
  async function loadEngineScripts() {
    // 2. Load API config & Gemini API Integration
    await loadScript(`${prefix}js/ai/config.min.js`);
    await loadScript(`${prefix}js/ai/gemini.min.js`);

    // 3. Load all knowledge bases
    await loadScript(`${prefix}js/knowledge/faq.min.js`);
    await loadScript(`${prefix}js/knowledge/courses.min.js`);
    await loadScript(`${prefix}js/knowledge/fees.min.js`);
    await loadScript(`${prefix}js/knowledge/registration.min.js`);
    await loadScript(`${prefix}js/knowledge/contact.min.js`);

    // 6. Load UI Controller script
    await loadScript(`${prefix}js/chat.min.js`);
  }

  function init() {
    // 1. Load stylesheet + paint the mascot/bubble immediately — cheap,
    // no extra network beyond one CSS file, so the widget never blocks
    // on the heavier chat engine below.
    loadStylesheet(`${prefix}css/assistant.min.css`);
    injectAssistantMarkup();

    // 4. Expose dynamic DOM context scanner to global scope
    window.getWebsiteContext = getWebsiteContext;

    // 5. Start Mascot animations and bubblers
    startBubbleRotator();
    startBlinkSystem();
    setupNotificationBadge();

    // The Gemini engine, knowledge base, and chat UI (~40KB across 8
    // requests) aren't needed until the visitor actually opens the chat,
    // so they're deferred off the critical initial-load path. This runs
    // once the browser is idle (or after a short fallback delay on
    // browsers without requestIdleCallback, e.g. Safari) rather than
    // competing with images/CSS/main.js for bandwidth on first load.
    const scheduleEngineLoad = window.requestIdleCallback
      ? (fn) => window.requestIdleCallback(fn, { timeout: 3000 })
      : (fn) => setTimeout(fn, 1500);

    let engineLoadPromise = null;
    const startEngineLoad = () => {
      if (!engineLoadPromise) {
        engineLoadPromise = loadEngineScripts();
      }
      return engineLoadPromise;
    };

    // Bootstrapper: if the visitor clicks the mascot before the idle-deferred
    // load has kicked in, load immediately and open the panel once ready,
    // instead of the click silently doing nothing. chat.js overwrites
    // window.openNzeruAssistant with the real handler once it loads.
    window.openNzeruAssistant = function () {
      startEngineLoad().then(() => {
        if (typeof window.openNzeruAssistant === 'function') {
          window.openNzeruAssistant();
        }
      });
    };

    scheduleEngineLoad(startEngineLoad);
  }

  // Run on DOM ready
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
