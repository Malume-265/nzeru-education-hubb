# NZERU AI Mascot Component

This component defines the SVG vector mascot and HTML overlay structures for the AI website assistant.

## Mascot SVG Layout
```xml
<svg class="nzeru-ai-mascot-svg" viewBox="0 0 70 70" xmlns="http://www.w3.org/2000/svg">
  <circle cx="35" cy="35" r="30" fill="url(#nzeruMascotGrad)" stroke="#7c3ded" stroke-width="2.5"/>
  <circle cx="16" cy="38" r="3.5" fill="#ff4757" opacity="0.35"/>
  <circle cx="54" cy="38" r="3.5" fill="#ff4757" opacity="0.35"/>
  <ellipse cx="24" cy="32" rx="4" ry="6.5" fill="#2d1a47"/>
  <ellipse cx="46" cy="32" rx="4" ry="6.5" fill="#2d1a47"/>
  <path d="M 28 40 Q 35 43 42 40" stroke="#2d1a47" stroke-width="3.5" stroke-linecap="round" fill="none"/>
</svg>
```

This vector markup is injected dynamically by `/js/assistant.js` to enable smooth animation states (blinking eyes, scale effects, and smiles on hover) and facilitate easy portability.
