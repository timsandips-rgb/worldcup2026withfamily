// Live Leaderboard Component (ES6 Module)

import { 
  getStoredMatches, 
  getStoredParticipants, 
  generateWhatsAppLeaderboardText 
} from '../utils.js';
import { calculateParticipantTotal } from '../scoring.js';

export function renderLeaderboardView(container) {
  // Show spinner while fetching latest data from server
  container.innerHTML = `
    <div class="loading-spinner">
      <i class="fa-solid fa-circle-notch fa-spin"></i> Loading Standings...
    </div>
  `;

  Promise.all([getStoredMatches(), getStoredParticipants()]).then(([matches, participants]) => {
    const completedMatches = matches.filter(m => m.status === 'completed');

    // Local component state
    let expandedIdx = null; 

    // Calculate scores for each participant
    let scoredParticipants = participants.map(p => {
      const scoreStats = calculateParticipantTotal(p.predictions, matches);
      return {
        ...p,
        score: scoreStats
      };
    });

    // Rank participants
    scoredParticipants.sort((a, b) => {
      if (b.score.totalPoints !== a.score.totalPoints) {
        return b.score.totalPoints - a.score.totalPoints;
      }
      if (b.score.exactMatchesCount !== a.score.exactMatchesCount) {
        return b.score.exactMatchesCount - a.score.exactMatchesCount;
      }
      if (b.score.outcomeMatchesCount !== a.score.outcomeMatchesCount) {
        return b.score.outcomeMatchesCount - a.score.outcomeMatchesCount;
      }
      return a.name.localeCompare(b.name);
    });

    function render() {
      if (scoredParticipants.length === 0) {
        container.innerHTML = `
          <div class="view-header">
            <div class="view-title-area">
              <h2>Leaderboard Standings</h2>
              <p>Track who is leading the prediction pool in real-time!</p>
            </div>
          </div>
          <div class="glass-card text-center" style="padding: 60px 20px;">
            <i class="fa-solid fa-ranking-star" style="font-size: 3rem; color: var(--text-muted); margin-bottom: 16px;"></i>
            <h3>No Data Available Yet</h3>
            <p style="color: var(--text-secondary); max-width: 450px; margin: 8px auto 24px;">
              Once participants submit their predictions in the portal and matches finish, the ranks will update here.
            </p>
          </div>
        `;
        return;
      }

      let rowsHtml = '';
      scoredParticipants.forEach((p, idx) => {
        const isExpanded = expandedIdx === idx;
        
        // Determine rank marker
        let rankText = `${idx + 1}`;
        if (idx === 0) rankText = '<span class="rank-medal">🥇</span>';
        else if (idx === 1) rankText = '<span class="rank-medal">🥈</span>';
        else if (idx === 2) rankText = '<span class="rank-medal">🥉</span>';

        rowsHtml += `
          <tr class="leaderboard-row" data-idx="${idx}">
            <td class="rank-cell">${rankText}</td>
            <td>
              <div class="participant-cell">
                <span class="participant-name">${p.name}</span>
                <span class="participant-meta-sub"><i class="fa-brands fa-whatsapp"></i> +${p.phone}</span>
              </div>
            </td>
            <td class="points-cell">${p.score.totalPoints} <span style="font-size: 0.75rem; font-weight: normal; color: var(--text-secondary);">pts</span></td>
            <td>
              <div class="detail-pills-row">
                <span class="detail-pill pill-exact">
                  <strong>${p.score.exactMatchesCount}</strong> exact
                </span>
                <span class="detail-pill pill-outcome">
                  <strong>${p.score.outcomeMatchesCount}</strong> outcomes
                </span>
              </div>
            </td>
            <td style="text-align: right;">
              <button class="btn btn-secondary btn-sm btn-toggle-detail" data-idx="${idx}" style="padding: 6px 12px; font-size: 0.75rem;">
                ${isExpanded ? '<i class="fa-solid fa-chevron-up"></i> Hide' : '<i class="fa-solid fa-chevron-down"></i> Breakdown'}
              </button>
            </td>
          </tr>
        `;

        if (isExpanded) {
          rowsHtml += `
            <tr class="drilldown-row">
              <td colspan="5">
                <div class="drilldown-content">
                  <h4 style="margin-bottom: 12px; font-size: 0.95rem; text-transform: uppercase; color: var(--accent-gold); letter-spacing: 0.05em;">Prediction Breakdown:</h4>
                  <div class="drilldown-grid">
                    ${renderDrilldownMatches(p)}
                  </div>
                </div>
              </td>
            </tr>
          `;
        }
      });

      container.innerHTML = `
        <div class="view-header">
          <div class="view-title-area">
            <h2>Leaderboard Standings</h2>
            <p>Real-time scores from <strong>${scoredParticipants.length}</strong> participants across <strong>${completedMatches.length}</strong> completed matches.</p>
          </div>
          <div>
            <button class="btn btn-success" id="btn-share-whatsapp-leaderboard">
              <i class="fa-brands fa-whatsapp"></i> Copy WhatsApp Update
            </button>
          </div>
        </div>

        <!-- Quick Summary Badges -->
        <div style="display: grid; grid-template-columns: repeat(auto-fit, minmax(200px, 1fr)); gap: 16px; margin-bottom: 28px;">
          <div class="glass-card" style="padding: 16px; margin-bottom: 0; display: flex; align-items: center; gap: 16px;">
            <div style="font-size: 2rem; color: var(--accent-gold); background: var(--accent-gold-glow); width: 50px; height: 50px; border-radius: 50%; display: flex; align-items: center; justify-content: center;">
              <i class="fa-solid fa-trophy"></i>
            </div>
            <div>
              <div style="font-size: 1.25rem; font-family: var(--font-header); font-weight: 700;">${scoredParticipants[0].name}</div>
              <div style="font-size: 0.75rem; color: var(--text-secondary); text-transform: uppercase;">Current Leader</div>
            </div>
          </div>

          <div class="glass-card" style="padding: 16px; margin-bottom: 0; display: flex; align-items: center; gap: 16px;">
            <div style="font-size: 2rem; color: var(--accent-teal); background: var(--accent-teal-glow); width: 50px; height: 50px; border-radius: 50%; display: flex; align-items: center; justify-content: center;">
              <i class="fa-solid fa-circle-check"></i>
            </div>
            <div>
              <div style="font-size: 1.25rem; font-family: var(--font-header); font-weight: 700;">${completedMatches.length} / ${matches.length}</div>
              <div style="font-size: 0.75rem; color: var(--text-secondary); text-transform: uppercase;">Matches Played</div>
            </div>
          </div>
        </div>

        <!-- Leaderboard Table Card -->
        <div class="glass-card" style="padding: 0; overflow: hidden;">
          <div class="leaderboard-table-container">
            <table class="leaderboard-table">
              <thead>
                <tr>
                  <th style="width: 70px;">Rank</th>
                  <th>Participant</th>
                  <th>Total Points</th>
                  <th>Accuracy</th>
                  <th style="width: 120px; text-align: right;"></th>
                </tr>
              </thead>
              <tbody>
                ${rowsHtml}
              </tbody>
            </table>
          </div>
        </div>
      `;

      attachEventListeners();
    }

    function renderDrilldownMatches(p) {
      if (completedMatches.length === 0) {
        return `<p style="font-size: 0.85rem; color: var(--text-muted); grid-column: span 3;">No matches completed yet to calculate scores.</p>`;
      }

      let drillHtml = '';
      
      completedMatches.forEach(match => {
        const pred = p.predictions[match.id];
        const matchScore = p.score.matchBreakdown[match.id];
        
        const isExact = matchScore.exactMatch;
        const isOutcome = matchScore.outcomeMatch;
        
        let badgeClass = 'drilldown-points';
        let ptsText = `+${matchScore.points} pts`;
        if (isExact) badgeClass = 'drilldown-points exact';
        if (matchScore.points === 0) {
          badgeClass = 'drilldown-points';
          ptsText = '0 pts';
        }

        const predText = pred ? `${pred.scoreA} - ${pred.scoreB}` : 'No prediction';
        const actualText = `${match.scoreA} - ${match.scoreB}`;

        drillHtml += `
          <div class="drilldown-match-item ${isExact ? 'exact-score' : (isOutcome ? 'correct-outcome' : '')}">
            <div style="display: flex; justify-content: space-between; margin-bottom: 6px; font-size: 0.75rem; color: var(--text-muted); font-weight: 500;">
              <span>${match.group}</span>
              <span>${match.date}</span>
            </div>
            <div style="font-weight: 600; font-size: 0.85rem;">
              ${match.flagA} ${match.teamA} vs ${match.teamB} ${match.flagB}
            </div>
            <div class="drilldown-match-scores">
              <div>
                <span style="color: var(--text-muted);">Pred:</span> <strong style="color: var(--accent-gold); font-family: monospace;">${predText}</strong>
                <span style="color: var(--text-muted); margin-left: 8px;">Actual:</span> <strong style="font-family: monospace;">${actualText}</strong>
              </div>
              <span class="${badgeClass}" style="font-weight: bold; font-family: var(--font-header);">${ptsText}</span>
            </div>
            <div style="font-size: 0.7rem; color: var(--text-muted); margin-top: 4px; border-top: 1px dashed rgba(255,255,255,0.05); padding-top: 4px;">
              ${matchScore.details}
            </div>
          </div>
        `;
      });

      return drillHtml;
    }

    function attachEventListeners() {
      // Breakdown Toggles
      const toggleButtons = container.querySelectorAll('.btn-toggle-detail');
      toggleButtons.forEach(btn => {
        btn.addEventListener('click', (e) => {
          const idx = parseInt(e.target.closest('.btn-toggle-detail').getAttribute('data-idx'), 10);
          expandedIdx = (expandedIdx === idx) ? null : idx;
          render();
        });
      });

      // Copy WhatsApp Leaderboard update
      container.querySelector('#btn-share-whatsapp-leaderboard').addEventListener('click', () => {
        const waText = generateWhatsAppLeaderboardText(scoredParticipants, completedMatches.length);
        navigator.clipboard.writeText(waText).then(() => {
          const shareBtn = container.querySelector('#btn-share-whatsapp-leaderboard');
          const oldHtml = shareBtn.innerHTML;
          shareBtn.innerHTML = `<i class="fa-solid fa-check"></i> Copied Standing Update!`;
          setTimeout(() => { shareBtn.innerHTML = oldHtml; }, 2000);
        });
      });
    }

    render();
  });
}
