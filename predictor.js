// Participant Prediction Component (ES6 Module)

import { 
  getStoredMatches, 
  getMyRegistration, 
  saveMyRegistration, 
  getMyPredictions, 
  saveMyPredictions,
  submitPredictionsToServer
} from '../utils.js';

export function renderPredictorView(container) {
  // Show spinner while fetching latest matches from server
  container.innerHTML = `
    <div class="loading-spinner">
      <i class="fa-solid fa-circle-notch fa-spin"></i> Loading Predictor Sheet...
    </div>
  `;

  getStoredMatches().then(matches => {
    const registration = getMyRegistration();
    const savedPredictions = getMyPredictions();

    // Local component state
    let currentPredictions = { ...savedPredictions };
    let name = registration.name;
    let phone = registration.phone;

    // Group matches by group
    const matchesByGroup = {};
    matches.forEach(match => {
      if (!matchesByGroup[match.group]) {
        matchesByGroup[match.group] = [];
      }
      matchesByGroup[match.group].push(match);
    });

    const sortedGroups = Object.keys(matchesByGroup).sort();

    function render() {
      // Calculate progress
      const totalMatches = matches.length;
      const predictedCount = Object.keys(currentPredictions).filter(
        id => currentPredictions[id] && 
              currentPredictions[id].scoreA !== '' && 
              currentPredictions[id].scoreA !== null &&
              currentPredictions[id].scoreB !== '' &&
              currentPredictions[id].scoreB !== null
      ).length;

      let groupsHtml = '';
      
      sortedGroups.forEach(groupName => {
        const groupMatches = matchesByGroup[groupName];
        let matchesHtml = '';

        groupMatches.forEach(match => {
          const pred = currentPredictions[match.id] || { scoreA: '', scoreB: '' };
          
          // Calculate predicted outcome class
          let outcomeClass = '';
          let outcomeLabel = 'No prediction';
          
          const scoreAVal = pred.scoreA;
          const scoreBVal = pred.scoreB;
          
          if (scoreAVal !== '' && scoreBVal !== '' && scoreAVal !== null && scoreBVal !== null) {
            const sA = parseInt(scoreAVal, 10);
            const sB = parseInt(scoreBVal, 10);
            if (sA > sB) {
              outcomeClass = 'win-a';
              outcomeLabel = `${match.teamA} Win`;
            } else if (sB > sA) {
              outcomeClass = 'win-b';
              outcomeLabel = `${match.teamB} Win`;
            } else {
              outcomeClass = 'draw';
              outcomeLabel = 'Draw Game';
            }
          }

          // Check if actual match is played
          const isMatchPlayed = match.status === 'completed';
          const disabledAttr = isMatchPlayed ? 'disabled' : '';

          matchesHtml += `
            <div class="match-card ${isMatchPlayed ? 'completed' : ''}" data-match-id="${match.id}">
              <div class="match-meta">
                <span class="match-group-tag">${match.group}</span>
                <span><i class="fa-solid fa-calendar-days"></i> ${match.date} (${match.time})</span>
              </div>
              
              <div class="match-teams-container">
                <!-- Team A -->
                <div class="team-row">
                  <div class="team-info">
                    <span class="team-flag">${match.flagA}</span>
                    <span class="team-name">${match.teamA}</span>
                  </div>
                  <div class="score-input-wrapper">
                    <input 
                      type="number" 
                      min="0" 
                      max="99" 
                      placeholder="-" 
                      class="score-input pred-score-a" 
                      data-match-id="${match.id}" 
                      value="${pred.scoreA !== null ? pred.scoreA : ''}"
                      ${disabledAttr}
                    >
                  </div>
                </div>
                
                <!-- Team B -->
                <div class="team-row">
                  <div class="team-info">
                    <span class="team-flag">${match.flagB}</span>
                    <span class="team-name">${match.teamB}</span>
                  </div>
                  <div class="score-input-wrapper">
                    <input 
                      type="number" 
                      min="0" 
                      max="99" 
                      placeholder="-" 
                      class="score-input pred-score-b" 
                      data-match-id="${match.id}" 
                      value="${pred.scoreB !== null ? pred.scoreB : ''}"
                      ${disabledAttr}
                    >
                  </div>
                </div>
              </div>
              
              <div class="match-meta-bottom" style="display: flex; justify-content: space-between; align-items: center; border-top: 1px solid var(--border-glass); padding-top: 10px; margin-top: 8px;">
                <div class="match-outcome-pill ${outcomeClass}">${outcomeLabel}</div>
                <span style="font-size: 0.75rem; color: var(--text-muted);"><i class="fa-solid fa-location-dot"></i> ${match.venue.split(',')[1] || match.venue}</span>
              </div>
              ${isMatchPlayed ? `<div style="position: absolute; top: 8px; right: 8px; font-size: 0.7rem; background: var(--accent-teal-glow); color: var(--accent-teal); border: 1px solid var(--accent-teal); padding: 2px 6px; border-radius: 4px; font-weight: bold; text-transform: uppercase;">Result: ${match.scoreA}-${match.scoreB}</div>` : ''}
            </div>
          `;
        });

        groupsHtml += `
          <div class="group-section" data-group-name="${groupName}">
            <h3 class="group-title">
              <span>${groupName} Fixtures</span>
              <span>Group Stage</span>
            </h3>
            <div class="matches-grid">
              ${matchesHtml}
            </div>
          </div>
        `;
      });

      container.innerHTML = `
        <div class="view-header">
          <div class="view-title-area">
            <h2>Predict Match Scores</h2>
            <p>Enter your predictions. Ranks update in real-time as match results are logged!</p>
          </div>
        </div>

        <!-- Registration Glass Card -->
        <div class="glass-card">
          <h3 style="margin-bottom: 18px; font-size: 1.25rem;"><i class="fa-solid fa-address-card" style="color: var(--accent-gold); margin-right: 8px;"></i> Participant Information</h3>
          <div class="form-row">
            <div class="form-group">
              <label for="participant-name">Full Name</label>
              <input type="text" id="participant-name" placeholder="Enter your full name" value="${name}">
            </div>
            <div class="form-group">
              <label for="participant-phone">WhatsApp Number (with country code)</label>
              <input type="text" id="participant-phone" placeholder="e.g. 14155552671" value="${phone}">
            </div>
          </div>
          <p style="font-size: 0.8rem; color: var(--text-muted); margin-top: -8px;">
            *Your phone number maps your entry in the system. Ensure it starts with the country code (no '+' or spaces, e.g. 1 for US, 91 for India).
          </p>
        </div>

        <!-- Instruction Notification -->
        <div class="notification-banner">
          <i class="fa-solid fa-circle-info"></i>
          <div>
            <p>
              <strong>Scoring Engine:</strong> Predict exact scores! Correct outcome is <strong>5 points</strong>. If correct outcome, get <strong>+3 points</strong> if winner's score matches, and <strong>+2 points</strong> if loser's score matches (10 points max for exact match).
            </p>
          </div>
        </div>

        <!-- Group Filter Tabs -->
        <div class="group-filter-bar" style="display: flex; gap: 8px; overflow-x: auto; padding: 12px 0; margin-bottom: 24px; border-bottom: 1px solid var(--border-glass); -webkit-overflow-scrolling: touch; scrollbar-width: none;">
          <button class="filter-btn active" data-filter="All" style="padding: 8px 16px; border-radius: 20px; border: 1.5px solid var(--accent-gold); background: rgba(255, 215, 0, 0.05); color: var(--accent-gold); cursor: pointer; font-weight: 600; font-family: var(--font-header); font-size: 0.85rem; white-space: nowrap; transition: var(--transition-fast);">All Groups</button>
          ${sortedGroups.map(g => `<button class="filter-btn" data-filter="${g}" style="padding: 8px 16px; border-radius: 20px; border: 1.5px solid var(--border-glass); background: rgba(255,255,255,0.03); color: var(--text-secondary); cursor: pointer; font-weight: 600; font-family: var(--font-header); font-size: 0.85rem; white-space: nowrap; transition: var(--transition-fast);">${g}</button>`).join('')}
        </div>

        <!-- Group-wise Matches -->
        <div class="predictor-matches-container">
          ${groupsHtml}
        </div>

        <!-- Sticky Submit Bar -->
        <div class="submit-panel">
          <div class="submit-stats">
            <div class="stat-item">
              <span class="stat-val" id="progress-value">${predictedCount} / ${totalMatches}</span>
              <span class="stat-lbl">Matches Predicted</span>
            </div>
            <div class="stat-item">
              <span class="stat-val" style="color: var(--accent-teal);" id="points-potential">${predictedCount * 10}</span>
              <span class="stat-lbl">Max Possible Points</span>
            </div>
          </div>
          <div style="display: flex; gap: 12px;">
            <button class="btn btn-secondary" id="btn-save-draft">
              <i class="fa-solid fa-floppy-disk"></i> Save Draft
            </button>
            <button class="btn btn-primary" id="btn-submit-predictions">
              <i class="fa-solid fa-paper-plane"></i> Submit Predictions
            </button>
          </div>
        </div>

        <!-- Submission Success Modal -->
        <div id="submit-modal" class="modal-overlay" style="display: none;">
          <div class="modal-container" style="max-width: 450px;">
            <div class="modal-header">
              <h3><i class="fa-solid fa-circle-check" style="color: var(--accent-teal); margin-right: 8px;"></i> Submission Successful</h3>
              <button class="modal-close-btn" id="btn-close-modal">&times;</button>
            </div>
            <div class="modal-body" style="text-align: center; padding: 30px 24px;">
              <div style="font-size: 3.5rem; color: var(--accent-teal); margin-bottom: 16px;">
                <i class="fa-solid fa-circle-check"></i>
              </div>
              <h4 style="font-size: 1.3rem; margin-bottom: 8px; font-family: var(--font-header);">Predictions Registered!</h4>
              <p style="color: var(--text-secondary); margin-bottom: 20px; font-size: 0.95rem;">
                Congratulations <strong id="modal-success-name" style="color: var(--accent-gold);"></strong>, your prediction sheet has been uploaded directly to the central database.
              </p>
              <div style="background: rgba(0, 0, 0, 0.2); border: 1px solid var(--border-glass); padding: 12px; border-radius: 8px; margin-bottom: 24px;">
                <span style="font-size: 0.85rem; color: var(--text-muted); text-transform: uppercase; display: block; margin-bottom: 4px;">Predictions Recorded</span>
                <strong style="font-size: 1.25rem; color: var(--accent-gold); font-family: var(--font-header);" id="modal-success-count">0 / 72</strong>
              </div>
              <button class="btn btn-primary" id="btn-modal-success-ok" style="width: 100%;">
                Great, thank you!
              </button>
            </div>
          </div>
        </div>
      `;

      attachEventListeners();
    }

    function attachEventListeners() {
      // Group filter buttons listener
      const filterBtns = container.querySelectorAll('.filter-btn');
      const groupSections = container.querySelectorAll('.group-section');
      
      filterBtns.forEach(btn => {
        btn.addEventListener('click', (e) => {
          const clickedBtn = e.target.closest('.filter-btn');
          const filterVal = clickedBtn.getAttribute('data-filter');
          
          // Update active class on buttons
          filterBtns.forEach(b => {
            if (b === clickedBtn) {
              b.classList.add('active');
              b.style.borderColor = 'var(--accent-gold)';
              b.style.color = 'var(--accent-gold)';
              b.style.background = 'rgba(255, 215, 0, 0.05)';
            } else {
              b.classList.remove('active');
              b.style.borderColor = 'var(--border-glass)';
              b.style.color = 'var(--text-secondary)';
              b.style.background = 'rgba(255,255,255,0.03)';
            }
          });
          
          // Toggle visibility of group sections
          groupSections.forEach(section => {
            const groupName = section.getAttribute('data-group-name');
            if (filterVal === 'All' || filterVal === groupName) {
              section.style.display = 'block';
            } else {
              section.style.display = 'none';
            }
          });
        });
      });

      // Score inputs change listener
      const inputs = container.querySelectorAll('.score-input');
      inputs.forEach(input => {
        input.addEventListener('input', (e) => {
          const matchId = e.target.getAttribute('data-match-id');
          const isA = e.target.classList.contains('pred-score-a');
          const val = e.target.value;

          if (!currentPredictions[matchId]) {
            currentPredictions[matchId] = { scoreA: null, scoreB: null };
          }

          if (val === '') {
            currentPredictions[matchId][isA ? 'scoreA' : 'scoreB'] = null;
          } else {
            currentPredictions[matchId][isA ? 'scoreA' : 'scoreB'] = parseInt(val, 10);
          }

          // Save draft locally
          saveMyPredictions(currentPredictions);

          // Update card outcome pill styling instantly
          updateMatchCardUI(matchId);
          updateStickyProgress();
        });
      });

      // Save Draft manually
      container.querySelector('#btn-save-draft').addEventListener('click', () => {
        saveRegistrationDetails();
        saveMyPredictions(currentPredictions);
        alert('Draft saved successfully! You can resume editing anytime on this device.');
      });

      // Close modal actions
      const closeModal = () => { container.querySelector('#submit-modal').style.display = 'none'; };
      container.querySelector('#btn-close-modal').addEventListener('click', closeModal);
      container.querySelector('#btn-modal-success-ok').addEventListener('click', closeModal);

      // Submit predictions to API
      container.querySelector('#btn-submit-predictions').addEventListener('click', async () => {
        saveRegistrationDetails();
        if (!name || !phone) {
          alert('Please fill in your Name and WhatsApp Number in the Participant Information card first.');
          window.scrollTo({ top: 0, behavior: 'smooth' });
          return;
        }

        const predictedCount = Object.keys(currentPredictions).filter(
          id => currentPredictions[id] && 
                currentPredictions[id].scoreA !== '' && 
                currentPredictions[id].scoreA !== null &&
                currentPredictions[id].scoreB !== '' &&
                currentPredictions[id].scoreB !== null
        ).length;

        if (confirm(`Submit predictions to tournament database (${predictedCount} / ${totalMatches} filled)?`)) {
          const submitBtn = container.querySelector('#btn-submit-predictions');
          const oldHtml = submitBtn.innerHTML;
          
          submitBtn.disabled = true;
          submitBtn.innerHTML = `<i class="fa-solid fa-circle-notch fa-spin"></i> Submitting...`;

          try {
            const res = await submitPredictionsToServer(name, phone, currentPredictions);
            
            submitBtn.disabled = false;
            submitBtn.innerHTML = oldHtml;

            if (res.success) {
              container.querySelector('#modal-success-name').innerText = name;
              container.querySelector('#modal-success-count').innerText = `${predictedCount} / ${totalMatches}`;
              container.querySelector('#submit-modal').style.display = 'flex';
            } else {
              alert(`Submission failed: ${res.error || 'Server rejected request'}`);
            }
          } catch (e) {
            submitBtn.disabled = false;
            submitBtn.innerHTML = oldHtml;
            alert('Connection failed. Make sure the admin server is running and accessible.');
          }
        }
      });
    }

    function saveRegistrationDetails() {
      name = container.querySelector('#participant-name').value.trim();
      phone = container.querySelector('#participant-phone').value.trim();
      saveMyRegistration(name, phone);
    }

    function updateMatchCardUI(matchId) {
      const card = container.querySelector(`.match-card[data-match-id="${matchId}"]`);
      if (!card) return;

      const pill = card.querySelector('.match-outcome-pill');
      const pred = currentPredictions[matchId];
      
      if (pred && pred.scoreA !== null && pred.scoreB !== null) {
        const sA = parseInt(pred.scoreA, 10);
        const sB = parseInt(pred.scoreB, 10);
        
        pill.className = 'match-outcome-pill';
        if (sA > sB) {
          pill.classList.add('win-a');
          pill.innerText = `${card.querySelector('.team-row:first-child .team-name').innerText} Win`;
        } else if (sB > sA) {
          pill.classList.add('win-b');
          pill.innerText = `${card.querySelector('.team-row:nth-child(2) .team-name').innerText} Win`;
        } else {
          pill.classList.add('draw');
          pill.innerText = 'Draw Game';
        }
      } else {
        pill.className = 'match-outcome-pill';
        pill.innerText = 'No prediction';
      }
    }

    function updateStickyProgress() {
      const predictedCount = Object.keys(currentPredictions).filter(
        id => currentPredictions[id] && 
              currentPredictions[id].scoreA !== '' && 
              currentPredictions[id].scoreA !== null &&
              currentPredictions[id].scoreB !== '' &&
              currentPredictions[id].scoreB !== null
      ).length;
      
      container.querySelector('#progress-value').innerText = `${predictedCount} / ${matches.length}`;
      container.querySelector('#points-potential').innerText = predictedCount * 10;
    }

    render();
  });
}
