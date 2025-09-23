# Author: Martinus Kleiweg
import requests
import json

# NHL API endpoints
BASE_URL = "https://statsapi.web.nhl.com/api/v1/"

def fetch_shot_data(team_id, season):
    TEAMS_ENDPOINT = f"{BASE_URL}teams/{team_id}"
    SCHEDULE_ENDPOINT = f"{BASE_URL}schedule?teamId={team_id}&season={season}"

    print(f"Fetching team information for team {team_id}...")
    response = requests.get(TEAMS_ENDPOINT)
    team_data = response.json()

    print(f"Fetching schedule for the {season} season...")
    response = requests.get(SCHEDULE_ENDPOINT)
    schedule_data = response.json()

    # Initialize shot data list
    shot_data = []

    # Iterate through each game in the schedule
    print(f"Processing games for shot data for team {team_id} in {season} season...")
    for game in schedule_data['dates']:
        game_id = game['games'][0]['gamePk']
        game_endpoint = f"{BASE_URL}game/{game_id}/feed/live"

        # Get game data
        response = requests.get(game_endpoint)
        game_data = response.json()

        # Extract and process all shot data for the current game
        for play in game_data['liveData']['plays']['allPlays']:
            if play['result']['event'] == "Shot" and play['team']['id'] == team_id:
                play['game_id'] = game_id
                shot_data.append(play)

    print(f"Saving {len(shot_data)} shot records to '{team_id}_{season}_shotdata.json'...")

    # Save the shot data to a JSON file
    with open(f'{team_id}_{season}_shotdata.json', 'w') as outfile:
        json.dump(shot_data, outfile)

# Fetch all team IDs
print("Fetching all team IDs...")
response = requests.get(f"{BASE_URL}teams")
all_teams = response.json()['teams']
team_ids = [team['id'] for team in all_teams]

# Specify range of seasons
seasons = [f"{year}{year+1}" for year in range(2013, 2023)]

# Fetch and save shot data for each team and season
for team_id in team_ids:
    for season in seasons:
        fetch_shot_data(team_id, season)
