# Author: Martinus Kleiweg
import requests
import json

BASE_URL = "https://statsapi.web.nhl.com/api/v1"
TEAMS_URL = f"{BASE_URL}/teams"

# Fetch teams
response = requests.get(TEAMS_URL)
team_data = response.json()["teams"]

team_seasons = {}

for team in team_data:
    team_id = team["id"]
    first_season = team["firstYearOfPlay"]
    current_season = 2022

    seasons = []
    for season in range(int(first_season), current_season + 1):
        if season < 2013:
            continue
        # Format season string: "20132014"
        season_string = f"{season}{season + 1}"
        seasons.append(season_string)

    team_seasons[str(team_id)] = seasons

# Save team_seasons as JSON
with open("team_seasons.json", "w") as outfile:
    json.dump(team_seasons, outfile)
