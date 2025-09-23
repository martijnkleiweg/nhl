#Author: Martinus Kleiweg
import os
import json
import requests
from datetime import datetime

def download_shot_data(seasons, output_folder):
    if not os.path.exists(output_folder):
        os.makedirs(output_folder)

    base_url = 'https://statsapi.web.nhl.com/api/v1'
    teams_url = f'{base_url}/teams'

    print("Fetching the list of teams...")
    teams_response = requests.get(teams_url)
    teams_data = teams_response.json()
    team_ids = [team['id'] for team in teams_data['teams']]
    print(f"Found {len(team_ids)} teams.")

    total_requests = len(seasons) * len(team_ids)
    current_request = 0

    # Iterate through seasons and teams
    for season in seasons:
        print(f"Processing season {season}...")
        for team_id in team_ids:
            current_request += 1
            print(f"Processing team {team_id} ({current_request}/{total_requests})...")

            # Get shot data for each team in the given season
            shots_url = f'{base_url}/teams/{team_id}/stats?season={season}'
            shots_response = requests.get(shots_url)
            shots_data = shots_response.json()

            # Save the shot data to a JSON file
            output_filename = f"{output_folder}/shots_data_{team_id}_{season}.json"
            with open(output_filename, 'w') as outfile:
                json.dump(shots_data, outfile, indent=4)

            print(f"Downloaded shot data for team {team_id} in {season}")

# Generate a list of the last ten seasons
current_year = datetime.now().year
seasons = [f"{year}{year + 1}" for year in range(current_year - 10, current_year)]

output_folder = 'shots'

download_shot_data(seasons, output_folder)
