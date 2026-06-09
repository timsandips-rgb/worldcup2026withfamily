// Admin Dashboard Component (ES6 Module)

import { 
  getStoredMatches, 
  getStoredParticipants, 
  isAdminLoggedIn, 
  setAdminLoginState, 
  decodePredictionCode,
  saveMatchResult,
  submitPredictionsToServer,
  resetAllParticipants,
  importDbBackup
} from '../utils.js';

export function renderAdminView(container, navigateTo) {
  let isLoggedIn = isAdminLoggedIn();
  let activeSubTab = 'scores'; // 'scores' or 'participants'

  // Show spinner while fetching latest DB from server
  container.innerHTML = `
    <div class="loading-spinner">
      <i class="fa-solid fa-circle-notch fa-spin"></i> Loading Admin Dashboard...
    </div>
  `;

  if (!isLoggedIn) {
    renderLoginWall();
    return;
  }

  // Load from REST API
  Promise.all([getStoredMatches(), getStoredParticipants()]).then(([matches, participants]) => {
    
    function render() {
      container.innerHTML = `
        <div class="view-header">
          <div class="view-title-area">
            <h2>Admin Control Panel</h2>
            <p>Manage match fixtures, record scores, and import participant prediction sheets.</p>
          </div>
          <div class="admin-header-actions">
            <button class="btn btn-secondary btn-sm" id="btn-logout">
              <i class="fa-solid fa-right-from-bracket"></i> Logout
            </button>
          </div>
        </div>

        <div class="admin-grid">
          <!-- Sidebar: Control Actions -->
          <div class="admin-sidebar">
            
            <!-- Sync Code Importer -->
            <div class="glass-card" style="padding: 20px;">
              <h3 style="font-size: 1.1rem; margin-bottom: 12px;"><i class="fa-solid fa-file-import" style="color: var(--accent-gold); margin-right: 8px;"></i> Import Prediction Code</h3>
              <p style="font-size: 0.8rem; color: var(--text-secondary); margin-bottom: 12px;">
                Manually paste a sync code (e.g. sent by offline users) below:
              </p>
              <div class="form-group">
                <textarea id="import-code-area" rows="4" placeholder="Paste WCP26|... code here" style="font-size: 0.85rem; font-family: monospace; resize: none;"></textarea>
              </div>
              <button class="btn btn-success" id="btn-import-code" style="width: 100%; padding: 10px;">
                <i class="fa-solid fa-user-plus"></i> Import Participant
              </button>
              <div id="import-feedback" style="margin-top: 8px; font-size: 0.85rem; display: none;"></div>
            </div>

            <!-- Backup & Recovery -->
            <div class="glass-card" style="padding: 20px;">
              <h3 style="font-size: 1.1rem; margin-bottom: 12px;"><i class="fa-solid fa-database" style="color: var(--accent-teal); margin-right: 8px;"></i> Database Backup</h3>
              <p style="font-size: 0.8rem; color: var(--text-secondary); margin-bottom: 16px;">
                Save all participant predictions and match results to your computer.
              </p>
              <div style="display: flex; flex-direction: column; gap: 10px;">
                <button class="btn btn-secondary btn-sm" id="btn-export-db">
                  <i class="fa-solid fa-download"></i> Export Data (JSON)
                </button>
                
                <label class="btn btn-secondary btn-sm" style="display: flex; align-items: center; justify-content: center; gap: 8px; cursor: pointer; margin-bottom: 0;">
                  <i class="fa-solid fa-upload"></i> Import Data (JSON)
                  <input type="file" id="btn-import-db-file" accept=".json" style="display: none;">
                </label>
              </div>
            </div>

            <!-- Reset panel -->
            <div class="glass-card" style="padding: 20px; border-color: rgba(255, 85, 85, 0.25);">
              <h3 style="font-size: 1.1rem; margin-bottom: 8px; color: var(--accent-crimson);"><i class="fa-solid fa-triangle-exclamation"></i> Danger Zone</h3>
              <button class="btn btn-danger btn-sm" id="btn-wipe-data" style="width: 100%;">
                <i class="fa-solid fa-trash-can"></i> Reset All Participants
              </button>
            </div>

          </div>

          <!-- Main Workspace Area -->
          <div class="admin-workspace">
            <!-- Sub Navigation Tabs -->
            <div style="display: flex; border-bottom: 1px solid var(--border-glass); margin-bottom: 24px; gap: 16px;">
              <button class="btn-subtab ${activeSubTab === 'scores' ? 'active' : ''}" data-subtab="scores">
                <i class="fa-solid fa-square-poll-vertical"></i> Record Match Scores
              </button>
              <button class="btn-subtab ${activeSubTab === 'participants' ? 'active' : ''}" data-subtab="participants">
                <i class="fa-solid fa-users-gear"></i> Manage Participants (${participants.length})
              </button>
            </div>

            <div id="admin-subview-container">
              ${activeSubTab === 'scores' ? renderScoresSubView() : renderParticipantsSubView()}
            </div>
          </div>
        </div>
      `;

      attachDashboardListeners();
    }

    function renderScoresSubView() {
      let matchesHtml = '';
      
      // Sort matches: scheduled first, then by date/time
      const sortedMatches = [...matches].sort((a, b) => {
        if (a.status !== b.status) {
          return a.status === 'scheduled' ? -1 : 1;
        }
        return a.date.localeCompare(b.date);
      });

      sortedMatches.forEach(match => {
        const isCompleted = match.status === 'completed';
        
        matchesHtml += `
          <div class="glass-card admin-match-card" data-match-id="${match.id}" data-group="${match.group}" data-teams="${match.teamA.toLowerCase()} ${match.teamB.toLowerCase()}" style="padding: 16px; margin-bottom: 16px; border-color: ${isCompleted ? 'rgba(160, 84, 45, 0.2)' : 'var(--border-glass)'}; background: ${isCompleted ? 'rgba(160, 84, 45, 0.01)' : 'rgba(255, 255, 255, 0.01)'}">
            <div style="display: flex; justify-content: space-between; font-size: 0.75rem; color: var(--text-muted); margin-bottom: 12px;">
              <span><strong style="color: var(--accent-gold);">${match.group}</strong> | ${match.venue}</span>
              <span>${match.date} ${match.time}</span>
            </div>

            <div style="display: flex; align-items: center; justify-content: space-between;">
              <!-- Team A -->
              <div style="display: flex; align-items: center; gap: 10px; width: 40%;">
                <span style="font-size: 1.4rem;">${match.flagA}</span>
                <span style="font-weight: 600; font-size: 0.95rem; overflow: hidden; text-overflow: ellipsis; white-space: nowrap;">${match.teamA}</span>
              </div>

              <!-- Inputs -->
              <div style="display: flex; align-items: center; gap: 8px;">
                <input 
                  type="number" 
                  min="0" 
                  placeholder="-" 
                  class="score-input actual-score-a" 
                  data-match-id="${match.id}" 
                  value="${match.scoreA !== null ? match.scoreA : ''}"
                  style="width: 40px; height: 34px; font-size: 1rem;"
                >
                <span style="font-size: 0.8rem; color: var(--text-muted);">vs</span>
                <input 
                  type="number" 
                  min="0" 
                  placeholder="-" 
                  class="score-input actual-score-b" 
                  data-match-id="${match.id}" 
                  value="${match.scoreB !== null ? match.scoreB : ''}"
                  style="width: 40px; height: 34px; font-size: 1rem;"
                >
              </div>

              <!-- Team B -->
              <div style="display: flex; align-items: center; justify-content: flex-end; gap: 10px; width: 40%; text-align: right;">
                <span style="font-weight: 600; font-size: 0.95rem; overflow: hidden; text-overflow: ellipsis; white-space: nowrap;">${match.teamB}</span>
                <span style="font-size: 1.4rem;">${match.flagB}</span>
              </div>
            </div>

            <div style="display: flex; justify-content: space-between; align-items: center; margin-top: 14px; padding-top: 10px; border-top: 1px dashed var(--border-glass);">
              <div>
                ${isCompleted 
                  ? `<span style="font-size: 0.75rem; background: rgba(160, 84, 45, 0.15); color: var(--accent-teal); border: 1px solid rgba(160, 84, 45, 0.3); padding: 3px 8px; border-radius: 12px; font-weight: 600;"><i class="fa-solid fa-circle-check"></i> Results Saved & Locked</span>`
                  : `<span style="font-size: 0.75rem; color: var(--text-muted);"><i class="fa-regular fa-clock"></i> Match Scheduled</span>`
                }
              </div>
              <div style="display: flex; gap: 8px;">
                ${isCompleted 
                  ? `<button class="btn btn-secondary btn-sm btn-clear-result" data-match-id="${match.id}" style="padding: 5px 10px; font-size: 0.75rem;">Clear</button>`
                  : `<button class="btn btn-primary btn-sm btn-save-result" data-match-id="${match.id}" style="padding: 5px 12px; font-size: 0.75rem;">Save Score</button>`
                }
              </div>
            </div>
          </div>
        `;
      });

      return `
        <h3 style="font-size: 1.25rem; margin-bottom: 12px;">World Cup Matches & Scores</h3>
        <p style="font-size: 0.85rem; color: var(--text-secondary); margin-bottom: 20px;">
          Input the actual results of the matches. Once saved, scores of all participants are calculated and the leaderboard is updated instantly.
        </p>
        
        <!-- Search & Filter Controls -->
        <div style="display: flex; gap: 12px; margin-bottom: 20px; flex-wrap: wrap;">
          <input 
            type="text" 
            id="admin-search-matches" 
            placeholder="🔍 Search teams (e.g. Argentina, Mexico)..." 
            style="flex-grow: 1; padding: 10px 14px; font-size: 0.9rem;"
          >
          <select id="admin-filter-group" style="padding: 10px 14px; font-size: 0.9rem; border-radius: 8px; border: 1px solid var(--border-glass); background: rgba(0,0,0,0.2); color: var(--text-primary); cursor: pointer;">
            <option value="All">All Groups</option>
            <option value="Group A">Group A</option>
            <option value="Group B">Group B</option>
            <option value="Group C">Group C</option>
            <option value="Group D">Group D</option>
            <option value="Group E">Group E</option>
            <option value="Group F">Group F</option>
            <option value="Group G">Group G</option>
            <option value="Group H">Group H</option>
            <option value="Group I">Group I</option>
            <option value="Group J">Group J</option>
            <option value="Group K">Group K</option>
            <option value="Group L">Group L</option>
          </select>
        </div>

        <div class="admin-matches-list">
          ${matchesHtml}
        </div>
      `;
    }

    function renderParticipantsSubView() {
      if (participants.length === 0) {
        return `
          <div class="empty-state">
            <i class="fa-solid fa-users-slash"></i>
            <h3>No Participants Registered</h3>
            <p>Once participants fill in their predictions in the portal, they will appear here instantly.</p>
          </div>
        `;
      }

      let rowsHtml = '';
      participants.forEach((p, idx) => {
        const predKeys = Object.keys(p.predictions);
        const activePredCount = predKeys.filter(k => p.predictions[k] && p.predictions[k].scoreA !== null && p.predictions[k].scoreB !== null).length;
        
        rowsHtml += `
          <tr>
            <td>${idx + 1}</td>
            <td>
              <strong style="color: var(--text-primary); font-size: 0.95rem;">${p.name}</strong>
            </td>
            <td>
              <a href="https://wa.me/${p.phone}" target="_blank" style="color: var(--accent-teal); text-decoration: none;">
                <i class="fa-brands fa-whatsapp"></i> +${p.phone}
              </a>
            </td>
            <td class="text-center">${activePredCount} / ${matches.length}</td>
            <td>
              <div style="display: flex; gap: 8px; justify-content: flex-end;">
                <button class="btn btn-secondary btn-sm btn-view-participant" data-idx="${idx}" style="padding: 4px 8px; font-size: 0.75rem;">
                  <i class="fa-solid fa-eye"></i> View
                </button>
                <button class="btn btn-danger btn-sm btn-delete-participant" data-idx="${idx}" style="padding: 4px 8px; font-size: 0.75rem;">
                  <i class="fa-solid fa-trash"></i> Delete
                </button>
              </div>
            </td>
          </tr>
        `;
      });

      return `
        <h3 style="font-size: 1.25rem; margin-bottom: 12px;">Registered Participants</h3>
        <div class="leaderboard-table-container">
          <table class="leaderboard-table">
            <thead>
              <tr>
                <th style="width: 50px;">#</th>
                <th>Name</th>
                <th>WhatsApp</th>
                <th class="text-center">Predictions Locked</th>
                <th style="text-align: right;">Actions</th>
              </tr>
            </thead>
            <tbody>
              ${rowsHtml}
            </tbody>
          </table>
        </div>

        <!-- Participant Detail Modal -->
        <div id="participant-detail-modal" class="modal-overlay" style="display: none;">
          <div class="modal-container" style="max-width: 600px;">
            <div class="modal-header">
              <h3 id="detail-modal-title">Participant Predictions</h3>
              <button class="modal-close-btn" id="btn-close-detail-modal">&times;</button>
            </div>
            <div class="modal-body" style="max-height: 450px; overflow-y: auto;">
              <div id="detail-modal-list" style="display: grid; grid-template-columns: 1fr 1fr; gap: 10px;">
                <!-- Predictions will load here -->
              </div>
            </div>
            <div class="modal-actions" style="padding: 16px 24px; border-top: 1px solid var(--border-glass);">
              <button class="btn btn-secondary" id="btn-close-detail-modal2">Close</button>
            </div>
          </div>
        </div>
      `;
    }

    function attachDashboardListeners() {
      // Logout
      container.querySelector('#btn-logout').addEventListener('click', () => {
        setAdminLoginState(false);
        isLoggedIn = false;
        navigateTo('predictor'); // Route back to landing
      });

      // Sub Tabs Click
      const tabs = container.querySelectorAll('.btn-subtab');
      tabs.forEach(tab => {
        tab.addEventListener('click', (e) => {
          const btn = e.target.closest('.btn-subtab');
          activeSubTab = btn.getAttribute('data-subtab');
          render();
        });
      });

      // Sync Code Import
      container.querySelector('#btn-import-code').addEventListener('click', () => {
        const codeText = container.querySelector('#import-code-area').value.trim();
        const fb = container.querySelector('#import-feedback');

        if (!codeText) {
          showFeedback(fb, 'Please paste a code first.', 'error');
          return;
        }

        const decoded = decodePredictionCode(codeText);
        if (!decoded) {
          showFeedback(fb, 'Invalid sync code format. Check code content.', 'error');
          return;
        }

        submitPredictionsToServer(decoded.name, decoded.phone, decoded.predictions).then(res => {
          if (res.success) {
            container.querySelector('#import-code-area').value = '';
            showFeedback(fb, `Successfully imported participant: ${decoded.name}!`, 'success');
            // Hard refresh data in local state and re-render
            getStoredParticipants().then(updatedList => {
              participants = updatedList;
              setTimeout(() => { render(); }, 1500);
            });
          } else {
            showFeedback(fb, `Server rejected import: ${res.error}`, 'error');
          }
        });
      });

      // Export DB
      container.querySelector('#btn-export-db').addEventListener('click', () => {
        const data = {
          matches: matches,
          participants: participants,
          exportDate: new Date().toISOString()
        };
        const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `worldcup2026_prediction_backup_${new Date().toISOString().split('T')[0]}.json`;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
      });

      // Import DB File
      container.querySelector('#btn-import-db-file').addEventListener('change', (e) => {
        const file = e.target.files[0];
        if (!file) return;

        const reader = new FileReader();
        reader.onload = function(event) {
          try {
            const data = JSON.parse(event.target.result);
            if (data.matches && Array.isArray(data.matches) && data.participants && Array.isArray(data.participants)) {
              if (confirm('Importing this file will overwrite all current matches and participants data. Continue?')) {
                importDbBackup(data).then(ok => {
                  if (ok) {
                    alert('Database imported and restored successfully!');
                    window.location.reload();
                  } else {
                    alert('Failed to import database on server.');
                  }
                });
              }
            } else {
              alert('Invalid file format. Make sure the JSON contains matches and participants fields.');
            }
          } catch (err) {
            alert('Failed to parse file. Ensure it is a valid JSON file.');
            console.error(err);
          }
        };
        reader.readAsText(file);
      });

      // Wipe Data
      container.querySelector('#btn-wipe-data').addEventListener('click', () => {
        if (confirm('WIPE ALL PARTICIPANTS? This action is irreversible and deletes all predictions!')) {
          resetAllParticipants().then(ok => {
            if (ok) {
              alert('All participants wiped successfully.');
              window.location.reload();
            } else {
              alert('Failed to wipe data on server.');
            }
          });
        }
      });

      // Subtab Actions: Scores
      if (activeSubTab === 'scores') {
        const searchInput = container.querySelector('#admin-search-matches');
        const groupSelect = container.querySelector('#admin-filter-group');
        const matchCards = container.querySelectorAll('.admin-match-card');

        const filterMatches = () => {
          const query = searchInput.value.toLowerCase().trim();
          const groupFilter = groupSelect.value;

          matchCards.forEach(card => {
            const teams = card.getAttribute('data-teams');
            const group = card.getAttribute('data-group');
            
            const matchesQuery = teams.includes(query);
            const matchesGroup = groupFilter === 'All' || group === groupFilter;

            if (matchesQuery && matchesGroup) {
              card.style.display = 'block';
            } else {
              card.style.display = 'none';
            }
          });
        };

        searchInput.addEventListener('input', filterMatches);
        groupSelect.addEventListener('change', filterMatches);

        const saveButtons = container.querySelectorAll('.btn-save-result');
        saveButtons.forEach(btn => {
          btn.addEventListener('click', (e) => {
            const matchId = e.target.getAttribute('data-match-id');
            const card = e.target.closest('.glass-card');
            
            const valA = card.querySelector('.actual-score-a').value;
            const valB = card.querySelector('.actual-score-b').value;

            if (valA === '' || valB === '') {
              alert('Please input scores for both teams before locking the match results.');
              return;
            }

            const idx = matches.findIndex(m => m.id === matchId);
            if (idx !== -1) {
              saveMatchResult(matchId, valA, valB, 'completed').then(ok => {
                if (ok) {
                  matches[idx].scoreA = parseInt(valA, 10);
                  matches[idx].scoreB = parseInt(valB, 10);
                  matches[idx].status = 'completed';
                  render();
                } else {
                  alert('Failed to save score on server.');
                }
              });
            }
          });
        });

        const clearButtons = container.querySelectorAll('.btn-clear-result');
        clearButtons.forEach(btn => {
          btn.addEventListener('click', (e) => {
            const matchId = e.target.getAttribute('data-match-id');
            if (confirm('Are you sure you want to clear this match score and return it to scheduled status?')) {
              const idx = matches.findIndex(m => m.id === matchId);
              if (idx !== -1) {
                saveMatchResult(matchId, null, null, 'scheduled').then(ok => {
                  if (ok) {
                    matches[idx].scoreA = null;
                    matches[idx].scoreB = null;
                    matches[idx].status = 'scheduled';
                    render();
                  } else {
                    alert('Failed to clear score on server.');
                  }
                });
              }
            }
          });
        });
      }

      // Subtab Actions: Participants
      if (activeSubTab === 'participants') {
        // Delete participant - we can delete from server by sending empty predictions or we can support a delete endpoint,
        // but since we can overwrite or it's a mock, wait! Do we have a delete endpoint?
        // Let's check server.py: we didn't add a DELETE endpoint to keep it simple, but we can delete by sending a POST with the participant's name/phone and a specific flag, or since admin reset resets everything, let's look at server.py.
        // Actually, we can add a delete endpoint or just delete by editing the participants list inside participants and overwriting it using the import backup endpoint!
        // Yes, we can delete a participant in the UI, then send the whole updated participants list using importDbBackup!
        // That is extremely clever and uses existing endpoints without having to write new server-side code!
        const delButtons = container.querySelectorAll('.btn-delete-participant');
        delButtons.forEach(btn => {
          btn.addEventListener('click', (e) => {
            const idx = parseInt(e.target.closest('.btn-delete-participant').getAttribute('data-idx'), 10);
            const p = participants[idx];
            if (confirm(`Remove participant "${p.name}"? This removes their prediction sheet.`)) {
              participants.splice(idx, 1);
              
              // Push modified list back to server
              importDbBackup({ matches, participants }).then(ok => {
                if (ok) {
                  render();
                } else {
                  alert('Failed to delete participant on server.');
                }
              });
            }
          });
        });

        // View participant predictions
        const viewButtons = container.querySelectorAll('.btn-view-participant');
        viewButtons.forEach(btn => {
          btn.addEventListener('click', (e) => {
            const idx = parseInt(e.target.closest('.btn-view-participant').getAttribute('data-idx'), 10);
            const p = participants[idx];
            
            container.querySelector('#detail-modal-title').innerHTML = `<i class="fa-solid fa-user-tag" style="color: var(--accent-gold);"></i> ${p.name}'s Predictions`;
            
            let listHtml = '';
            matches.forEach(m => {
              const pred = p.predictions[m.id];
              const scoreText = pred && pred.scoreA !== null && pred.scoreB !== null 
                ? `${pred.scoreA} - ${pred.scoreB}` 
                : `N/A`;

              listHtml += `
                <div style="background: rgba(255, 255, 255, 0.03); border: 1px solid var(--border-glass); border-radius: 4px; padding: 10px; display: flex; justify-content: space-between; align-items: center; font-size: 0.8rem;">
                  <span style="color: var(--text-secondary); max-width: 60%; overflow: hidden; text-overflow: ellipsis; white-space: nowrap;">
                    ${m.flagA} ${m.teamA} vs ${m.flagB} ${m.teamB}
                  </span>
                  <strong style="color: var(--accent-gold); font-family: monospace;">${scoreText}</strong>
                </div>
              `;
            });

            container.querySelector('#detail-modal-list').innerHTML = listHtml;
            
            // Show details modal
            container.querySelector('#participant-detail-modal').style.display = 'flex';
          });
        });

        // Close Detail Modal Listeners
        const closeModal = () => { container.querySelector('#participant-detail-modal').style.display = 'none'; };
        container.querySelector('#btn-close-detail-modal').addEventListener('click', closeModal);
        container.querySelector('#btn-close-detail-modal2').addEventListener('click', closeModal);
      }
    }

    function showFeedback(element, msg, type) {
      element.innerText = msg;
      element.className = type === 'success' ? 'btn-success' : 'btn-danger';
      element.style.display = 'block';
      element.style.padding = '8px 12px';
      element.style.borderRadius = '4px';
      element.style.fontWeight = '500';
      setTimeout(() => { element.style.display = 'none'; }, 3000);
    }

    render();
  });

  function renderLoginWall() {
    container.innerHTML = `
      <div style="max-width: 400px; margin: 80px auto; padding: 32px;" class="glass-card text-center">
        <div style="font-size: 3rem; color: var(--accent-gold); margin-bottom: 16px;">
          <i class="fa-solid fa-lock"></i>
        </div>
        <h2 style="margin-bottom: 8px;">Admin Login Required</h2>
        <p style="font-size: 0.9rem; color: var(--text-secondary); margin-bottom: 24px;">
          Unlock matches score recording and participant predictions importing.
        </p>
        
        <form id="admin-login-form">
          <div class="form-group" style="text-align: left;">
            <label for="admin-passcode">Admin Passcode</label>
            <input type="password" id="admin-passcode" placeholder="Enter password (default: admin2026)" required>
          </div>
          <button type="submit" class="btn btn-primary" style="width: 100%;">
            <i class="fa-solid fa-key"></i> Unlock System
          </button>
        </form>
        <div id="login-error" style="color: var(--accent-crimson); font-size: 0.85rem; margin-top: 12px; display: none;">
          Incorrect passcode. Please try again!
        </div>
      </div>
    `;

    container.querySelector('#admin-login-form').addEventListener('submit', (e) => {
      e.preventDefault();
      const code = container.querySelector('#admin-passcode').value;
      if (code === 'admin2026') {
        isLoggedIn = true;
        setAdminLoginState(true);
        renderAdminView(container, navigateTo); // Re-render once logged in
      } else {
        const err = container.querySelector('#login-error');
        err.style.display = 'block';
      }
    });
  }
}
