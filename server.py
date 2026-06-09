#!/usr/bin/env python3
import http.server
import socketserver
import json
import os
import time
import urllib.parse

PORT = 8000
DB_DIR = "data"
DB_FILE = os.path.join(DB_DIR, "db.json")

# Default World Cup 2026 Groups and Teams
GROUPS_DATA = {
    "Group A": [
        {"name": "Mexico", "flag": "🇲🇽"},
        {"name": "South Africa", "flag": "🇿🇦"},
        {"name": "Korea Republic", "flag": "🇰🇷"},
        {"name": "Ireland", "flag": "🇮🇪"}
    ],
    "Group B": [
        {"name": "Canada", "flag": "🇨🇦"},
        {"name": "Qatar", "flag": "🇶🇦"},
        {"name": "Switzerland", "flag": "🇨🇭"},
        {"name": "Wales", "flag": "🏴󠁧󠁢󠁷󠁬󠁳󠁿"}
    ],
    "Group C": [
        {"name": "Brazil", "flag": "🇧🇷"},
        {"name": "Morocco", "flag": "🇲🇦"},
        {"name": "Haiti", "flag": "🇭🇹"},
        {"name": "Scotland", "flag": "🏴󠁧󠁢󠁳󠁣󠁴󠁿"}
    ],
    "Group D": [
        {"name": "USA", "flag": "🇺🇸"},
        {"name": "Paraguay", "flag": "🇵🇾"},
        {"name": "Australia", "flag": "🇦🇺"},
        {"name": "Slovakia", "flag": "🇸🇰"}
    ],
    "Group E": [
        {"name": "Germany", "flag": "🇩🇪"},
        {"name": "Ecuador", "flag": "🇪🇨"},
        {"name": "Côte d'Ivoire", "flag": "🇨🇮"},
        {"name": "Curaçao", "flag": "🇨🇼"}
    ],
    "Group F": [
        {"name": "Netherlands", "flag": "🇳🇱"},
        {"name": "Japan", "flag": "🇯🇵"},
        {"name": "Sweden", "flag": "🇸🇪"},
        {"name": "Tunisia", "flag": "🇹🇳"}
    ],
    "Group G": [
        {"name": "Belgium", "flag": "🇧🇪"},
        {"name": "Egypt", "flag": "🇪🇬"},
        {"name": "Iran", "flag": "🇮🇷"},
        {"name": "New Zealand", "flag": "🇳🇿"}
    ],
    "Group H": [
        {"name": "France", "flag": "🇫🇷"},
        {"name": "Chile", "flag": "🇨🇱"},
        {"name": "Nigeria", "flag": "🇳🇬"},
        {"name": "Uzbekistan", "flag": "🇺🇿"}
    ],
    "Group I": [
        {"name": "Spain", "flag": "🇪🇸"},
        {"name": "Colombia", "flag": "🇨🇴"},
        {"name": "Algeria", "flag": "🇩🇿"},
        {"name": "Honduras", "flag": "🇭🇳"}
    ],
    "Group J": [
        {"name": "England", "flag": "🏴󠁧󠁢󠁥󠁮󠁧󠁿"},
        {"name": "Panama", "flag": "🇵🇦"},
        {"name": "Croatia", "flag": "🇭🇷"},
        {"name": "Ghana", "flag": "🇬🇭"}
    ],
    "Group K": [
        {"name": "Portugal", "flag": "🇵🇹"},
        {"name": "Poland", "flag": "🇵🇱"},
        {"name": "Cameroon", "flag": "🇨🇲"},
        {"name": "Peru", "flag": "🇵🇪"}
    ],
    "Group L": [
        {"name": "Argentina", "flag": "🇦🇷"},
        {"name": "Senegal", "flag": "🇸🇳"},
        {"name": "Denmark", "flag": "🇩🇰"},
        {"name": "Ukraine", "flag": "🇺🇦"}
    ]
}

VENUES = [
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
]

def generate_default_matches():
    matches = []
    match_id = 1
    sorted_groups = sorted(list(GROUPS_DATA.keys()))
    
    for g_idx, group_name in enumerate(sorted_groups):
        teams = GROUPS_DATA[group_name]
        venue = VENUES[g_idx % len(VENUES)]
        date_offset = g_idx // 2
        
        pairings = [
            {"a": 0, "b": 1, "day": 11 + date_offset, "time": "15:00"},
            {"a": 2, "b": 3, "day": 12 + date_offset, "time": "18:00"},
            {"a": 0, "b": 2, "day": 16 + date_offset, "time": "16:00"},
            {"a": 1, "b": 3, "day": 17 + date_offset, "time": "20:00"},
            {"a": 3, "b": 0, "day": 21 + date_offset, "time": "14:00"},
            {"a": 1, "b": 2, "day": 22 + date_offset, "time": "19:00"}
        ]
        
        for pair in pairings:
            day_str = f"0{pair['day']}" if pair['day'] < 10 else f"{pair['day']}"
            matches.append({
                "id": f"m{match_id}",
                "group": group_name,
                "teamA": teams[pair['a']]["name"],
                "flagA": teams[pair['a']]["flag"],
                "teamB": teams[pair['b']]["name"],
                "flagB": teams[pair['b']]["flag"],
                "date": f"2026-06-{day_str}",
                "time": pair["time"],
                "venue": venue,
                "status": "scheduled",
                "scoreA": None,
                "scoreB": None
            })
            match_id += 1
            
    return matches

def init_database():
    os.makedirs(DB_DIR, exist_ok=True)
    if not os.path.exists(DB_FILE):
        db = {
            "matches": generate_default_matches(),
            "participants": []
        }
        with open(DB_FILE, "w", encoding="utf-8") as f:
            json.dump(db, f, indent=2, ensure_ascii=False)
            
def read_db():
    init_database()
    with open(DB_FILE, "r", encoding="utf-8") as f:
        return json.load(f)

def write_db(db_data):
    with open(DB_FILE, "w", encoding="utf-8") as f:
        json.dump(db_data, f, indent=2, ensure_ascii=False)

class PredictorAPIRequestHandler(http.server.SimpleHTTPRequestHandler):
    
    # Custom MIME Types logic (crucial for ES6 JavaScript modules)
    def end_headers(self):
        self.send_header('Access-Control-Allow-Origin', '*')
        super().end_headers()

    def do_OPTIONS(self):
        self.send_response(200)
        self.send_header('Access-Control-Allow-Origin', '*')
        self.send_header('Access-Control-Allow-Methods', 'GET, POST, OPTIONS')
        self.send_header('Access-Control-Allow-Headers', 'Content-Type')
        self.end_headers()

    def do_GET(self):
        parsed_url = urllib.parse.urlparse(self.path)
        path = parsed_url.path
        
        # 1. API Endpoint: GET /api/matches
        if path == "/api/matches":
            db = read_db()
            self.send_json_response(200, db.get("matches", []))
            return
            
        # 2. API Endpoint: GET /api/participants
        elif path == "/api/participants":
            db = read_db()
            self.send_json_response(200, db.get("participants", []))
            return
            
        # 3. Static File Fallback
        else:
            # Route root to index.html
            if path == "/" or path == "":
                self.path = "/index.html"
            
            # Intercept and correct module MIME type
            if self.path.endswith(".js"):
                super().do_GET() # SimpleHTTPRequestHandler handles it, but we override content-type header
                return
                
            super().do_GET()

    def do_POST(self):
        parsed_url = urllib.parse.urlparse(self.path)
        path = parsed_url.path
        
        # Parse POST request JSON body
        content_length = int(self.headers.get('Content-Length', 0))
        post_data = self.rfile.read(content_length)
        
        try:
            body = json.loads(post_data.decode('utf-8'))
        except Exception as e:
            self.send_json_response(400, {"error": "Invalid JSON: " + str(e)})
            return

        # 1. API Endpoint: POST /api/participants (Submission Portal)
        if path == "/api/participants":
            name = body.get("name", "").strip()
            phone = body.get("phone", "").strip()
            predictions = body.get("predictions", {})

            if not name or not phone:
                self.send_json_response(400, {"error": "Name and Phone number are required."})
                return

            db = read_db()
            participants = db.get("participants", [])

            # Check if participant already exists (by name or phone)
            existing_idx = -1
            for idx, p in enumerate(participants):
                if p["phone"] == phone or p["name"].lower() == name.lower():
                    existing_idx = idx
                    break

            new_participant = {
                "name": name,
                "phone": phone,
                "predictions": predictions,
                "timestamp": int(time.time() * 1000)  # Epoch milliseconds
            }

            if existing_idx != -1:
                participants[existing_idx] = new_participant
                msg = f"Overwrote predictions for {name}"
            else:
                participants.append(new_participant)
                msg = f"Registered participant {name}"

            db["participants"] = participants
            write_db(db)

            self.send_json_response(200, {"success": True, "message": msg, "participant": new_participant})
            return

        # 2. API Endpoint: POST /api/matches (Admin result record)
        elif path == "/api/matches":
            match_id = body.get("matchId")
            score_a = body.get("scoreA")
            score_b = body.get("scoreB")
            status = body.get("status", "completed")

            if not match_id:
                self.send_json_response(400, {"error": "matchId is required."})
                return

            db = read_db()
            matches = db.get("matches", [])

            updated = False
            for match in matches:
                if match["id"] == match_id:
                    match["scoreA"] = score_a if score_a is None else int(score_a)
                    match["scoreB"] = score_b if score_b is None else int(score_b)
                    match["status"] = status
                    updated = True
                    break

            if not updated:
                self.send_json_response(404, {"error": f"Match with ID {match_id} not found."})
                return

            db["matches"] = matches
            write_db(db)

            self.send_json_response(200, {"success": True, "message": f"Updated match {match_id}"})
            return

        # 3. API Endpoint: POST /api/admin/reset (Admin wipe participants)
        elif path == "/api/admin/reset":
            db = read_db()
            db["participants"] = []
            write_db(db)
            self.send_json_response(200, {"success": True, "message": "All participants wiped successfully."})
            return

        # 4. API Endpoint: POST /api/admin/import-db (Restore entire JSON backup)
        elif path == "/api/admin/import-db":
            matches_imported = body.get("matches")
            participants_imported = body.get("participants")

            if not matches_imported or not participants_imported:
                self.send_json_response(400, {"error": "Invalid backup file structure."})
                return

            db = {
                "matches": matches_imported,
                "participants": participants_imported
            }
            write_db(db)
            self.send_json_response(200, {"success": True, "message": "Database restored successfully."})
            return

        else:
            self.send_json_response(404, {"error": "Not Found"})

    def send_json_response(self, status_code, data):
        self.send_response(status_code)
        self.send_header('Content-Type', 'application/json')
        self.end_headers()
        self.wfile.write(json.dumps(data, ensure_ascii=False).encode('utf-8'))

# Overriding SimpleHTTPRequestHandler MIME mapping to ensure exact ES6 javascript modules mapping
PredictorAPIRequestHandler.extensions_map.update({
    '.js': 'application/javascript',
    '.css': 'text/css',
    '.html': 'text/html',
    '.json': 'application/json'
})

if __name__ == "__main__":
    init_database()
    # Simple socket server setup
    with socketserver.TCPServer(("", PORT), PredictorAPIRequestHandler) as httpd:
        print(f"🚀 World Cup 2026 Predictor running on http://localhost:{PORT}")
        try:
            httpd.serve_forever()
        except KeyboardInterrupt:
            print("\nShutting down server...")
