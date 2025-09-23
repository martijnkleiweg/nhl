# Author: Martinus Kleiweg
import requests
import json

BASE_URL = "https://statsapi.web.nhl.com/api/v1"
TEAMS_URL = f"{BASE_URL}/teams"

# Fetch teams
response = requests.get(TEAMS_URL)
team_data = response.json()["teams"]

team_ids_names = {}

for team in team_data:
    team_id = team["id"]
    team_name = team["name"]
    team_ids_names[str(team_id)] = team_name

# Save team_ids_names as JSON
with open("team_ids_names.json", "w") as outfile:
    json.dump(team_ids_names, outfile)
