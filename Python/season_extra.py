# Author: Martinus Kleiweg
import requests
import json
from datetime import datetime, timedelta
import os

BASE_URL = "https://statsapi.web.nhl.com/api/v1/"

def fetch_game_data(season):
    start_date = f"{season}-10-01"
    end_date = f"{int(season) + 1}-09-30"

    # Convert dates to datetime objects
    start_date = datetime.strptime(start_date, "%Y-%m-%d")
    end_date = datetime.strptime(end_date, "%Y-%m-%d")

    current_date = start_date

    # Create the game_data directory if it doesn't exist
    if not os.path.exists("game_data"):
        os.makedirs("game_data_extra")

    while current_date <= end_date:
        date_str = current_date.strftime("%Y-%m-%d")
        SCHEDULE_ENDPOINT = f"{BASE_URL}schedule?date={date_str}"

        print(f"Fetching schedule for {date_str}...")
        response = requests.get(SCHEDULE_ENDPOINT)
        schedule_data = response.json()

        # Iterate through each game in the schedule
        print(f"Processing games for {date_str}...")
        for date in schedule_data['dates']:
            for game in date['games']:
                game_id = game['gamePk']
                game_endpoint = f"{BASE_URL}game/{game_id}/feed/live"

                # Get game data
                response = requests.get(game_endpoint)
                game_data = response.json()

                print(f"Saving game data to 'game_data/{game_id}.json'...")

                # Save the game data to a JSON file in the game_data directory
                with open(f'game_data/{game_id}.json', 'w') as outfile:
                    json.dump(game_data, outfile)

        # Move to the next day
        current_date += timedelta(days=1)

season = "2019"
fetch_game_data(season)
