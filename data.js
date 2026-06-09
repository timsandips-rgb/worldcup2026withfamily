// World Cup 2026 Match Fixtures Data (Group Stage)
// Programmatically generates all 72 matches for the 12 groups (A-L), 6 games in each group.

const groupsData = {
  "Group A": [
    { name: "Mexico", flag: "🇲🇽" },
    { name: "South Africa", flag: "🇿🇦" },
    { name: "Korea Republic", flag: "🇰🇷" },
    { name: "Ireland", flag: "🇮🇪" }
  ],
  "Group B": [
    { name: "Canada", flag: "🇨🇦" },
    { name: "Qatar", flag: "🇶🇦" },
    { name: "Switzerland", flag: "🇨🇭" },
    { name: "Wales", flag: "🏴󠁧󠁢󠁷󠁬󠁳󠁿" }
  ],
  "Group C": [
    { name: "Brazil", flag: "🇧🇷" },
    { name: "Morocco", flag: "🇲🇦" },
    { name: "Haiti", flag: "🇭🇹" },
    { name: "Scotland", flag: "🏴󠁧󠁢󠁳󠁣󠁴󠁿" }
  ],
  "Group D": [
    { name: "USA", flag: "🇺🇸" },
    { name: "Paraguay", flag: "🇵🇾" },
    { name: "Australia", flag: "🇦🇺" },
    { name: "Slovakia", flag: "🇸🇰" }
  ],
  "Group E": [
    { name: "Germany", flag: "🇩🇪" },
    { name: "Ecuador", flag: "🇪🇨" },
    { name: "Côte d'Ivoire", flag: "🇨🇮" },
    { name: "Curaçao", flag: "🇨🇼" }
  ],
  "Group F": [
    { name: "Netherlands", flag: "🇳🇱" },
    { name: "Japan", flag: "🇯🇵" },
    { name: "Sweden", flag: "🇸🇪" },
    { name: "Tunisia", flag: "🇹🇳" }
  ],
  "Group G": [
    { name: "Belgium", flag: "🇧🇪" },
    { name: "Egypt", flag: "🇪🇬" },
    { name: "Iran", flag: "🇮🇷" },
    { name: "New Zealand", flag: "🇳🇿" }
  ],
  "Group H": [
    { name: "France", flag: "🇫🇷" },
    { name: "Chile", flag: "🇨🇱" },
    { name: "Nigeria", flag: "🇳🇬" },
    { name: "Uzbekistan", flag: "🇺🇿" }
  ],
  "Group I": [
    { name: "Spain", flag: "🇪🇸" },
    { name: "Colombia", flag: "🇨🇴" },
    { name: "Algeria", flag: "🇩🇿" },
    { name: "Honduras", flag: "🇭🇳" }
  ],
  "Group J": [
    { name: "England", flag: "🏴󠁧󠁢󠁥󠁮󠁧󠁿" },
    { name: "Panama", flag: "🇵🇦" },
    { name: "Croatia", flag: "🇭🇷" },
    { name: "Ghana", flag: "🇬🇭" }
  ],
  "Group K": [
    { name: "Portugal", flag: "🇵🇹" },
    { name: "Poland", flag: "🇵🇱" },
    { name: "Cameroon", flag: "🇨🇲" },
    { name: "Peru", flag: "🇵🇪" }
  ],
  "Group L": [
    { name: "Argentina", flag: "🇦🇷" },
    { name: "Senegal", flag: "🇸🇳" },
    { name: "Denmark", flag: "🇩🇰" },
    { name: "Ukraine", flag: "🇺🇦" }
  ]
};

const venues = [
  "Estadio Azteca, Mexico City",
  "BMO Field, Toronto",
  "Hard Rock Stadium, Miami",
  "Lumen Field, Seattle",
  "Mercedes-Benz Stadium, Atlanta",
  "AT&T Stadium, Dallas",
  "Lincoln Financial Field, Philadelphia",
  "BC Place, Vancouver",
  "Gillette Stadium, Boston",
  "SoFi Stadium, Los Angeles",
  "Levi's Stadium, San Francisco",
  "MetLife Stadium, New York"
];

function generateMatches() {
  const matches = [];
  let matchIdCounter = 1;
  const sortedGroupNames = Object.keys(groupsData).sort();

  sortedGroupNames.forEach((groupName, gIdx) => {
    const teams = groupsData[groupName];
    const venue = venues[gIdx % venues.length];
    
    // Stagger dates based on group offset index
    const dateOffset = Math.floor(gIdx / 2);
    
    // 6 Round-Robin Matchups:
    // 1. Team 1 vs Team 2
    // 2. Team 3 vs Team 4
    // 3. Team 1 vs Team 3
    // 4. Team 2 vs Team 4
    // 5. Team 4 vs Team 1
    // 6. Team 2 vs Team 3
    const pairings = [
      { a: 0, b: 1, day: 11 + dateOffset, time: "15:00" },
      { a: 2, b: 3, day: 12 + dateOffset, time: "18:00" },
      { a: 0, b: 2, day: 16 + dateOffset, time: "16:00" },
      { a: 1, b: 3, day: 17 + dateOffset, time: "20:00" },
      { a: 3, b: 0, day: 21 + dateOffset, time: "14:00" },
      { a: 1, b: 2, day: 22 + dateOffset, time: "19:00" }
    ];

    pairings.forEach(pair => {
      const dayStr = pair.day < 10 ? `0${pair.day}` : `${pair.day}`;
      matches.push({
        id: `m${matchIdCounter++}`,
        group: groupName,
        teamA: teams[pair.a].name,
        flagA: teams[pair.a].flag,
        teamB: teams[pair.b].name,
        flagB: teams[pair.b].flag,
        date: `2026-06-${dayStr}`,
        time: pair.time,
        venue: venue,
        status: "scheduled",
        scoreA: null,
        scoreB: null
      });
    });
  });

  return matches;
}

export const DEFAULT_MATCHES = generateMatches();
