import requests
import csv
import os

def get_schedule_data(season):
    url = f"https://statsapi.web.nhl.com/api/v1/schedule?season={season}"
    response = requests.get(url)
    data = response.json()
    return data

def download_game_csv(game_id, output_folder):
    url = f"https://statsapi.web.nhl.com/api/v1/game/{game_id}/feed/live"
    response = requests.get(url)
    data = response.json()

    if not os.path.exists(output_folder):
        os.makedirs(output_folder)

    file_path = os.path.join(output_folder, f"{game_id}.csv")
    with open(file_path, mode='w', newline='') as csvfile:
        fieldnames = ['game_id', 'event', 'player_name', 'team_name']
        writer = csv.DictWriter(csvfile, fieldnames=fieldnames)
        writer.writeheader()

        all_plays = data['liveData']['plays']['allPlays']
        for play in all_plays:
            event = play['result']['event']
            players_involved = play.get('players', [])
            for player in players_involved:
                writer.writerow({
                    'game_id': game_id,
                    'event': event,
                    'player_name': player['player']['fullName'],
                    'team_name': play['team']['name']
                })

def main():
    season = "20222023"
    output_folder = "nhl_game_data"

    schedule_data = get_schedule_data(season)
    for date in schedule_data['dates']:
        for game in date['games']:
            game_id = game['gamePk']
            print(f"Downloading game data for game {game_id}")
            download_game_csv(game_id, output_folder)

if __name__ == "__main__":
    main()
