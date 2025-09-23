#Author: Martinus Kleiweg

import json
import requests
from datetime import datetime, timedelta

def fetch_games(season):
    start_date = datetime(season, 10, 1)
    end_date = datetime(season + 1, 9, 30)
    current_date = start_date
    delta = timedelta(days=30)

    game_data = {}

    while current_date <= end_date:
        next_date = min(current_date + delta, end_date)
        start_str = current_date.strftime("%Y-%m-%d")
        end_str = next_date.strftime("%Y-%m-%d")
        url = f"https://statsapi.web.nhl.com/api/v1/schedule?startDate={start_str}&endDate={end_str}&expand=schedule.teams,schedule.linescore,schedule.broadcasts,schedule.ticket,schedule.game.content.media.epg&site=en_nhl&platform=playstation"

        response = requests.get(url)
        data = response.json()
        games = data["dates"]

        print(f"Fetching games between {start_str} and {end_str}")
        for game_info in games:
            for game in game_info['games']:
                game_id = game['gamePk']
                game_date = datetime.strptime(game['gameDate'], "%Y-%m-%dT%H:%M:%SZ")
                home_team = game['teams']['home']['team']['name']
                away_team = game['teams']['away']['team']['name']
                game_data[game_id] = {
                    "date": game_date.strftime("%Y-%m-%d"),
                    "home_team": home_team,
                    "away_team": away_team
                }

        current_date = next_date + timedelta(days=1)

    return game_data

def main():
    start_season = 2013
    end_season = 2022
    all_game_data = {}

    for season in range(start_season, end_season):
        print(f"Fetching games for the {season}-{season+1} season")
        game_data = fetch_games(season)
        all_game_data.update(game_data)

    print("Writing game data to file")
    with open("game_id_to_game_data.json", "w") as outfile:
        json.dump(all_game_data, outfile)
    print("Finished writing game data to file")

if __name__ == "__main__":
    main()
