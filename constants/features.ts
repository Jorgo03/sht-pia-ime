// Product switches for whole features.
//
// AI chat: parked on 2026-11-04 (DECISIONS.md C2), brought back by the owner
// on 2026-11-26 as Era, the assistant: her button in the bottom-right corner
// of the tab screens (components/era/era-button.tsx), the /assistant screen,
// and the chat on each listing. Set this to false to hide all of it again;
// /assistant then sends people home, and the AI chat tests read this switch.
export const AI_CHAT_ENABLED = true;

// "Email code" sign-in needs an email provider (website/src/lib/features.js says
// why). Set EXPO_PUBLIC_EMAIL_SENDING_ENABLED=true once a stranger receives a code.
export const EMAIL_SENDING_ENABLED = process.env.EXPO_PUBLIC_EMAIL_SENDING_ENABLED === 'true';
