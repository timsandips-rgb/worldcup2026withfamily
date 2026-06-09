// World Cup 2026 Prediction Portal Utility Helpers

import { DEFAULT_MATCHES } from './data.js';

// LOCAL STORAGE KEYS
const KEYS = {
  PARTICIPANTS: 'wc26_predictor_participants',
  MATCHES: 'wc26_predictor_matches',
  ADMIN_LOGGED: 'wc26_predictor_admin_logged',
  MY_PREDICTIONS: 'wc26_predictor_my_predictions',
  MY_REGISTRATION: 'wc26_predictor_my_registration'
};

/**
 * Encodes participant registration and predictions into a compact sync code.
 * Format: WCP26|[Name]|[Phone]|[matchId]:[scoreA]-[scoreB],[matchId]:[scoreB]...
 */
export function encodePredictionCode(name, phone, predictions) {
  const cleanName = name.replace(/[|]/g, '').trim();
  const cleanPhone = phone.replace(/[|]/g, '').trim();
  
  const predStrings = [];
  Object.keys(predictions).forEach(matchId => {
    const pred = predictions[matchId];
    if (pred && pred.scoreA !== null && pred.scoreB !== null) {
      predStrings.push(`${matchId}:${pred.scoreA}-${pred.scoreB}`);
    }
  });

  return `WCP26|${cleanName}|${cleanPhone}|${predStrings.join(',')}`;
}

/**
 * Decodes a sync code back into a participant object.
 * Returns null if invalid.
 */
export function decodePredictionCode(codeString) {
  if (!codeString || !codeString.startsWith('WCP26|')) return null;

  try {
    const parts = codeString.split('|');
    if (parts.length < 4) return null;

    const name = parts[1].trim();
    const phone = parts[2].trim();
    const predString = parts[3].trim();

    const predictions = {};
    if (predString) {
      predString.split(',').forEach(pair => {
        const [matchId, scores] = pair.split(':');
        if (matchId && scores) {
          const [scoreA, scoreB] = scores.split('-');
          predictions[matchId] = {
            scoreA: parseInt(scoreA, 10),
            scoreB: parseInt(scoreB, 10)
          };
        }
      });
    }

    return {
      name,
      phone,
      predictions,
      timestamp: Date.now()
    };
  } catch (error) {
    console.error("Failed to decode sync code:", error);
    return null;
  }
}

// SERVER REST API & LOCAL STORAGE DATA ACCESSORS

export async function getStoredMatches() {
  try {
    const response = await fetch('/api/matches');
    if (response.ok) {
      const data = await response.json();
      localStorage.setItem(KEYS.MATCHES, JSON.stringify(data));
      return data;
    }
  } catch (e) {
    console.error("Failed to fetch matches from server, falling back to local storage.", e);
  }
  const data = localStorage.getItem(KEYS.MATCHES);
  if (!data) {
    localStorage.setItem(KEYS.MATCHES, JSON.stringify(DEFAULT_MATCHES));
    return DEFAULT_MATCHES;
  }
  const parsed = JSON.parse(data);
  if (parsed.length !== DEFAULT_MATCHES.length) {
    localStorage.setItem(KEYS.MATCHES, JSON.stringify(DEFAULT_MATCHES));
    return DEFAULT_MATCHES;
  }
  return parsed;
}

export function saveStoredMatches(matches) {
  // Keep local storage draft copy
  localStorage.setItem(KEYS.MATCHES, JSON.stringify(matches));
}

export async function saveMatchResult(matchId, scoreA, scoreB, status = 'completed') {
  try {
    const response = await fetch('/api/matches', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ matchId, scoreA, scoreB, status })
    });
    return response.ok;
  } catch (e) {
    console.error("Failed to save match result to server:", e);
    return false;
  }
}

export async function getStoredParticipants() {
  try {
    const response = await fetch('/api/participants');
    if (response.ok) {
      const data = await response.json();
      localStorage.setItem(KEYS.PARTICIPANTS, JSON.stringify(data));
      return data;
    }
  } catch (e) {
    console.error("Failed to fetch participants from server, falling back to local storage.", e);
  }
  const data = localStorage.getItem(KEYS.PARTICIPANTS);
  return data ? JSON.parse(data) : [];
}

export function saveStoredParticipants(participants) {
  // Keep local storage copy
  localStorage.setItem(KEYS.PARTICIPANTS, JSON.stringify(participants));
}

export async function submitPredictionsToServer(name, phone, predictions) {
  try {
    const response = await fetch('/api/participants', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name, phone, predictions })
    });
    if (response.ok) {
      return await response.json();
    }
    const err = await response.json();
    return { success: false, error: err.error || 'Server error' };
  } catch (e) {
    console.error("Failed to submit predictions to server:", e);
    return { success: false, error: 'Connection failed. Ensure the server is running.' };
  }
}

export async function resetAllParticipants() {
  try {
    const response = await fetch('/api/admin/reset', { method: 'POST' });
    return response.ok;
  } catch (e) {
    console.error("Failed to reset participants on server:", e);
    return false;
  }
}

export async function importDbBackup(dbData) {
  try {
    const response = await fetch('/api/admin/import-db', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(dbData)
    });
    return response.ok;
  } catch (e) {
    console.error("Failed to restore backup database on server:", e);
    return false;
  }
}

export function getMyRegistration() {
  const name = localStorage.getItem(KEYS.MY_REGISTRATION + '_name') || '';
  const phone = localStorage.getItem(KEYS.MY_REGISTRATION + '_phone') || '';
  return { name, phone };
}

export function saveMyRegistration(name, phone) {
  localStorage.setItem(KEYS.MY_REGISTRATION + '_name', name);
  localStorage.setItem(KEYS.MY_REGISTRATION + '_phone', phone);
}

export function getMyPredictions() {
  const data = localStorage.getItem(KEYS.MY_PREDICTIONS);
  return data ? JSON.parse(data) : {};
}

export function saveMyPredictions(predictions) {
  localStorage.setItem(KEYS.MY_PREDICTIONS, JSON.stringify(predictions));
}

export function isAdminLoggedIn() {
  return localStorage.getItem(KEYS.ADMIN_LOGGED) === 'true';
}

export function setAdminLoginState(isLogged) {
  localStorage.setItem(KEYS.ADMIN_LOGGED, isLogged ? 'true' : 'false');
}

// WHATSAPP MESSAGING INTEGRATIONS

/**
 * Generates a WhatsApp API link to send predictions to the Admin.
 */
export function getWhatsAppSendLink(adminNumber, syncCode, name) {
  const baseText = `Hello Admin! 🏆\nHere is my FIFA World Cup 2026 Prediction Sheet:\n\n👤 *Participant*: ${name}\n🔑 *Sync Code*:\n\`\`\`\n${syncCode}\n\`\`\`\n\nPlease register me in the pool. Thank you!`;
  const encodedText = encodeURIComponent(baseText);
  
  // Format number (strip spaces, symbols, ensure it starts with country code if not present)
  let cleanNumber = adminNumber.replace(/[^0-9]/g, '');
  
  return `https://wa.me/${cleanNumber}?text=${encodedText}`;
}

/**
 * Generates plain text leaderboard for sharing in the WhatsApp Community.
 */
export function generateWhatsAppLeaderboardText(rankedParticipants, matchesCount) {
  let text = `🏆 *WORLD CUP 2026 PREDICTIONS* 🏆\n📊 *Community Standings & Ranks*\n\n`;
  
  if (rankedParticipants.length === 0) {
    return text + `No participants registered yet. Submit your prediction sheet to join!`;
  }

  rankedParticipants.forEach((p, idx) => {
    let medal = `${idx + 1}.`;
    if (idx === 0) medal = '🥇 1st:';
    else if (idx === 1) medal = '🥈 2nd:';
    else if (idx === 2) medal = '🥉 3rd:';
    
    text += `${medal} *${p.name}* — *${p.score.totalPoints} pts*\n`;
    text += `   ↳ _Exact scores: ${p.score.exactMatchesCount} | Outcomes: ${p.score.outcomeMatchesCount}/${matchesCount}_\n\n`;
  });

  text += `👉 Submit or update predictions before kickoff on June 11!`;
  return text;
}

// COUNTDOWN TIMER HELPERS
export function getCountdownTimeRemaining(kickoffDateString) {
  const kickoffTime = new Date(kickoffDateString).getTime();
  const now = new Date().getTime();
  const timeDifference = kickoffTime - now;

  if (timeDifference <= 0) {
    return { days: 0, hours: 0, minutes: 0, expired: true };
  }

  const days = Math.floor(timeDifference / (1000 * 60 * 60 * 24));
  const hours = Math.floor((timeDifference % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60));
  const minutes = Math.floor((timeDifference % (1000 * 60 * 60)) / (1000 * 60));

  return { days, hours, minutes, expired: false };
}
