// World Cup 2026 Prediction App Entry Point (ES6 Module)

import { renderPredictorView } from './components/predictor.js';
import { renderLeaderboardView } from './components/leaderboard.js';
import { renderAdminView } from './components/admin.js';
import { getCountdownTimeRemaining } from './utils.js';

// KICKOFF CONSTANT (Mexico City Opening Game: June 11, 2026, 17:00 CST / 2026-06-11T17:00:00-06:00)
// Using standard UTC representation for reliable cross-browser date parsing
const WORLD_CUP_KICKOFF = "2026-06-11T23:00:00Z"; 

document.addEventListener('DOMContentLoaded', () => {
  const viewContainer = document.getElementById('app-view-container');
  const navButtons = document.querySelectorAll('.nav-btn');
  
  let currentTab = 'predictor'; // predictor, leaderboard, admin

  // ROUTER CONTROLLER
  function navigateTo(tabName) {
    currentTab = tabName;
    
    // Update active nav button
    navButtons.forEach(btn => {
      const btnTab = btn.getAttribute('data-tab');
      if (btnTab === tabName) {
        btn.classList.add('active');
      } else {
        btn.classList.remove('active');
      }
    });

    // Render active view
    switch (tabName) {
      case 'predictor':
        renderPredictorView(viewContainer);
        break;
      case 'leaderboard':
        renderLeaderboardView(viewContainer);
        break;
      case 'admin':
        renderAdminView(viewContainer, navigateTo);
        break;
      default:
        renderPredictorView(viewContainer);
    }

    // Scroll to top on navigation
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  // NAVIGATION LISTENERS
  navButtons.forEach(btn => {
    btn.addEventListener('click', (e) => {
      const tab = e.target.closest('.nav-btn').getAttribute('data-tab');
      navigateTo(tab);
    });
  });

  // COUNTDOWN INITIALIZER
  function startKickoffCountdown() {
    const clock = document.getElementById('countdown-clock');
    
    function updateClock() {
      const remaining = getCountdownTimeRemaining(WORLD_CUP_KICKOFF);
      
      if (remaining.expired) {
        clock.innerText = "⚽ TOURNAMENT LIVE!";
        clock.style.color = "var(--accent-teal)";
        clearInterval(timerInterval);
        return;
      }
      
      clock.innerText = `${remaining.days}d ${remaining.hours}h ${remaining.minutes}m`;
    }

    updateClock(); // Initial run
    const timerInterval = setInterval(updateClock, 60000); // Update every minute
  }

  // BOOTUP LOGIC
  startKickoffCountdown();
  
  // Check if URL specifies a tab, default to predictor
  const urlParams = new URLSearchParams(window.location.search);
  const tabParam = urlParams.get('tab');
  if (tabParam && ['predictor', 'leaderboard', 'admin'].includes(tabParam)) {
    navigateTo(tabParam);
  } else {
    navigateTo('predictor');
  }
});
