// World Cup 2026 Prediction Scoring Engine

/**
 * Calculates the score for a single match prediction.
 * 
 * Rules:
 * 1. Correct outcome (Winner or Draw) = 5 points
 * 2. If correct outcome:
 *    - Winner's goals match = +3 points
 *    - Loser's goals match = +2 points
 *    - For a Draw: if exact scores match, both goals match (+3 and +2 = +5), totaling 10.
 * 3. Incorrect outcome = 0 points (even if individual goals match)
 * 
 * @param {Object} pred - { scoreA: number, scoreB: number } or null
 * @param {Object} actual - { scoreA: number, scoreB: number }
 * @returns {Object} - { points: number, outcomeMatch: boolean, exactMatch: boolean, details: string }
 */
export function calculateMatchScore(pred, actual) {
  // If no prediction was made or actual result is not in, return 0 points
  if (!pred || pred.scoreA === null || pred.scoreB === null || 
      actual.scoreA === null || actual.scoreB === null) {
    return { points: 0, outcomeMatch: false, exactMatch: false, details: "No prediction or no result" };
  }

  const predA = parseInt(pred.scoreA, 10);
  const predB = parseInt(pred.scoreB, 10);
  const actA = parseInt(actual.scoreA, 10);
  const actB = parseInt(actual.scoreB, 10);

  if (isNaN(predA) || isNaN(predB) || isNaN(actA) || isNaN(actB)) {
    return { points: 0, outcomeMatch: false, exactMatch: false, details: "Invalid scores" };
  }

  // Determine actual outcome: 'A' (Team A win), 'B' (Team B win), 'D' (Draw)
  let actualOutcome = 'D';
  if (actA > actB) actualOutcome = 'A';
  else if (actB > actA) actualOutcome = 'B';

  // Determine predicted outcome
  let predOutcome = 'D';
  if (predA > predB) predOutcome = 'A';
  else if (predB > predA) predOutcome = 'B';

  // Outcome mismatch = 0 points
  if (actualOutcome !== predOutcome) {
    return {
      points: 0,
      outcomeMatch: false,
      exactMatch: false,
      details: `Wrong outcome (Predicted: ${predOutcome}, Actual: ${actualOutcome})`
    };
  }

  // Base points for correct outcome
  let points = 5;
  let winnerScoreMatch = false;
  let loserScoreMatch = false;

  if (actualOutcome === 'D') {
    // For a draw, if they predicted the exact score, they get both bonuses
    if (predA === actA) {
      winnerScoreMatch = true;
      loserScoreMatch = true;
      points += 5; // +3 and +2
    }
  } else if (actualOutcome === 'A') {
    // Team A is the winner, Team B is the loser
    if (predA === actA) {
      winnerScoreMatch = true;
      points += 3;
    }
    if (predB === actB) {
      loserScoreMatch = true;
      points += 2;
    }
  } else {
    // Team B is the winner, Team A is the loser
    if (predB === actB) {
      winnerScoreMatch = true;
      points += 3;
    }
    if (predA === actA) {
      loserScoreMatch = true;
      points += 2;
    }
  }

  const exactMatch = winnerScoreMatch && loserScoreMatch;

  return {
    points,
    outcomeMatch: true,
    exactMatch,
    winnerScoreMatch,
    loserScoreMatch,
    details: exactMatch ? "Exact Score Match!" : (points > 5 ? "Correct Outcome + Partial Score" : "Correct Outcome Only")
  };
}

/**
 * Calculates total cumulative scores for a participant.
 * 
 * @param {Object} predictions - Map of matchId -> { scoreA, scoreB }
 * @param {Array} actualMatches - Array of actual match objects
 * @returns {Object} - Cumulative score statistics
 */
export function calculateParticipantTotal(predictions, actualMatches) {
  let totalPoints = 0;
  let exactMatchesCount = 0;
  let outcomeMatchesCount = 0;
  const matchBreakdown = {};

  actualMatches.forEach(match => {
    if (match.status === 'completed' && match.scoreA !== null && match.scoreB !== null) {
      const pred = predictions[match.id];
      const scoreResult = calculateMatchScore(pred, match);
      
      totalPoints += scoreResult.points;
      if (scoreResult.exactMatch) exactMatchesCount++;
      if (scoreResult.outcomeMatch) outcomeMatchesCount++;
      
      matchBreakdown[match.id] = scoreResult;
    } else {
      matchBreakdown[match.id] = { points: 0, outcomeMatch: false, exactMatch: false, details: "Not played yet" };
    }
  });

  return {
    totalPoints,
    exactMatchesCount,
    outcomeMatchesCount,
    matchBreakdown
  };
}

/**
 * Runs a self-contained validation test of the scoring logic.
 * Helps verify that all score cases calculate exactly as requested.
 */
export function runScoringTests() {
  const tests = [
    // Correct Winner + Exact Match
    { pred: { scoreA: 2, scoreB: 1 }, actual: { scoreA: 2, scoreB: 1 }, expectedPoints: 10, expectedExact: true },
    // Correct Winner + Winner score match only
    { pred: { scoreA: 2, scoreB: 1 }, actual: { scoreA: 2, scoreB: 0 }, expectedPoints: 8, expectedExact: false },
    // Correct Winner + Loser score match only
    { pred: { scoreA: 2, scoreB: 1 }, actual: { scoreA: 3, scoreB: 1 }, expectedPoints: 7, expectedExact: false },
    // Correct Winner + No score match
    { pred: { scoreA: 2, scoreB: 1 }, actual: { scoreA: 4, scoreB: 0 }, expectedPoints: 5, expectedExact: false },
    // Correct Draw + Exact Match
    { pred: { scoreA: 1, scoreB: 1 }, actual: { scoreA: 1, scoreB: 1 }, expectedPoints: 10, expectedExact: true },
    // Correct Draw + No score match
    { pred: { scoreA: 1, scoreB: 1 }, actual: { scoreA: 2, scoreB: 2 }, expectedPoints: 5, expectedExact: false },
    // Wrong Outcome
    { pred: { scoreA: 2, scoreB: 1 }, actual: { scoreA: 1, scoreB: 2 }, expectedPoints: 0, expectedExact: false },
    { pred: { scoreA: 1, scoreB: 1 }, actual: { scoreA: 2, scoreB: 1 }, expectedPoints: 0, expectedExact: false },
  ];

  const results = tests.map((t, idx) => {
    const res = calculateMatchScore(t.pred, t.actual);
    const passed = res.points === t.expectedPoints && res.exactMatch === t.expectedExact;
    return {
      test: idx + 1,
      pred: `${t.pred.scoreA}-${t.pred.scoreB}`,
      actual: `${t.actual.scoreA}-${t.actual.scoreB}`,
      expected: t.expectedPoints,
      actualPoints: res.points,
      passed
    };
  });

  return results;
}
