//Author: Martinus Kleiweg (mkleiweg@arizona.edu)

const width = 1000;
const height = 500;
const border = 10;

// Create scales for x and y coordinates
const xScale = d3.scaleLinear().domain([-100, 100]).range([0+border, width-border]);
const yScale = d3.scaleLinear().domain([-42.5, 42.5]).range([border+height, 0-border]);

let scales = { xScale, yScale };


let shotData;
let filteredShots;
let currentSelection;
//let selectedTeamId;
//let svg;


const svg = d3.select('#shotMap')
    .append('svg')
    .attr('width', width)
    .attr('height', height)
    .style("background", "url('rink.png') 0px 0px/1000px 500px no-repeat");

    // Fetch game data from local JSON files and boxscore data from the JSON file
    const fetchGameData = () => {
        const gameDataUrl = `game_data/${selectedGameId}.json`;

        fetch(gameDataUrl)
            .then(response => response.json())
            .then(gameData => {
                const boxscoreUrl = `boxscores/${selectedTeamId}_${selectedSeason}_boxscores.json`;
                fetch(boxscoreUrl)
                    .then(response => response.json())
                    .then(boxscoreData => {
                        const gameBoxscoreData = boxscoreData[selectedGameId];
                        if (!gameBoxscoreData) {
                            console.error(`Boxscore data not found for selectedGameId: ${selectedGameId}`);
                            return;
                        }
                        shotData = preprocessShotData(gameData, selectedTeamId);
                        //globalShotData = shotData;
                        scales = createShotMap(shotData, selectedTeamId, svg); // Store the returned object
                        createHeatmap(shotData, selectedTeamId, svg, scales);
                        hideHeatmap();
                        showScatterplot();
                        displayCompleteBoxScore(gameBoxscoreData, shotData, scales);
                    });
            })
            .catch(error => console.error('Error fetching game data', error));
    };


    //fetchGameData();

    // Fetch game data from NHL API when the selectedGameId changes
    d3.select('#selectedGameId')
        .on('change', function () {
            selectedGameId = this.value;
            d3.select('#boxScore').html('');
            d3.select('#shotMap').select('svg').selectAll('circle').remove();
            fetchGameData();
        });




//Toggle scatter plot and heat map on and off

function hideHeatmap() {
    const svg = d3.select('#shotMap').select('svg');
    svg.select(".heatmap").attr("opacity", 0);
    document.getElementById("heatmapToggle").checked = false;

}

function showHeatmap() {
    const svg = d3.select('#shotMap').select('svg');
    svg.select(".heatmap").attr("opacity", 1);
    document.getElementById("heatmapToggle").checked = true;
}

document.getElementById('heatmapToggle').addEventListener('change', function() {
    if (this.checked) {
        showHeatmap();
    } else {
        hideHeatmap();
    }
});


function showScatterplot() {
    d3.select('#shotMap').selectAll('circle').style('opacity', 0.8);

    document.getElementById("scatterplotToggle").checked = true;
}

function hideScatterplot() {
  d3.select('#shotMap').selectAll('circle').style('opacity', 0);

  // Uncheck the scatterplotToggle checkbox
  document.getElementById("scatterplotToggle").checked = false;
}

document.getElementById('scatterplotToggle').addEventListener('change', function() {
    if (this.checked) {
        showScatterplot();
    } else {
        hideScatterplot();
    }
});



function preprocessShotData(data, selectedTeamId) {
    const allPlays = data.liveData.plays.allPlays;
    const shots = allPlays.filter(play => play.result.eventTypeId === "SHOT" || play.result.eventTypeId === "GOAL");

    return shots.map(shot => {
        const isSelectedTeam = parseInt(shot.team.id) === parseInt(selectedTeamId);

        // If the shot is by the selected team, place it on the right side; otherwise, place it on the left side.
        const x = isSelectedTeam ? Math.abs(shot.coordinates.x) : -Math.abs(shot.coordinates.x);

        return {
            x: x,
            y: shot.coordinates.y,
            type: shot.result.eventTypeId,
            playerId: shot.players[0].player.id,
            teamId: shot.team.id
        };
    });
}

function filterGoals(shotData) {
    return shotData.filter(d => d.type === 'GOAL');
}




// Create the shot map visualization using D3
function createShotMap(shotData, selectedTeamId, svg) {
    const width = 1000;
    const height = 500;
    const border = 10;

    // Create scales for x and y coordinates
    const xScale = d3.scaleLinear().domain([-100, 100]).range([0+border, width-border]);
    const yScale = d3.scaleLinear().domain([-42.5, 42.5]).range([border+height, 0-border]);

    // Create the rink clipping path
    const clipPath = svg.append("defs")
      .append("clipPath")
      .attr("id", "clip-path-rink");

    clipPath.append("path")
      .attr("d", createRinkPathDefinition());

    // Filter out NaN values before creating shot circles
    const filteredShotData = shotData.filter(d => !isNaN(xScale(d.x)) && !isNaN(yScale(d.y)));

    // Create shot circles
    svg.selectAll('circle')
        .data(filteredShotData)
        .join('circle')
        .attr('cx', d => Math.round(xScale(d.x)))
        .attr('cy', d => Math.round(yScale(d.y)))
        .attr('r', 5)
        .attr('opacity', 0.7)
        .attr('fill', d => {
            if (parseInt(d.teamId) === parseInt(selectedTeamId)) {
                return d.type === 'SHOT' ? 'purple' : 'green';
            } else {
                return d.type === 'SHOT' ? 'blue' : 'red';
            }
        });

    return { xScale, yScale };
}




function getNestedProperty(obj, path) {
    return path.split('.').reduce((accumulator, current) => {
        return accumulator && accumulator[current];
    }, obj);
}

function displayCompleteBoxScore(boxscoreData, shotData, scales) {
    const teamsData = boxscoreData.teams;

    // Remove existing box score tables
    d3.selectAll('.box-score-table').remove();

    const createTable = (teamData, teamName) => {
        const players = Object.values(teamData.players)
                        // Filter out players that were not at the game and have no statistics
                        .filter(player => player.position.type !== "N/A" && player.stats && player.stats.skaterStats)
                        // Sort all the players by 'time on ice'
                        .sort((a, b) => {
                            const aTimeOnIce = a.stats.skaterStats.timeOnIce ? a.stats.skaterStats.timeOnIce.split(':').map(Number) : [0, 0];
                            const bTimeOnIce = b.stats.skaterStats.timeOnIce ? b.stats.skaterStats.timeOnIce.split(':').map(Number) : [0, 0];
                            const aTotalSeconds = aTimeOnIce[0] * 60 + aTimeOnIce[1];
                            const bTotalSeconds = bTimeOnIce[0] * 60 + bTimeOnIce[1];
                            return bTotalSeconds - aTotalSeconds;
                        });

        // Calculate the total number of goals for the team
        const totalGoals = players.reduce((sum, player) => sum + (player.stats.skaterStats.goals || 0), 0);

        const columns = [
            { key: 'Name', path: 'person.fullName' },
            { key: 'Position', path: 'position.code' },
            { key: 'Time On Ice', path: 'stats.skaterStats.timeOnIce' },
            { key: 'Assists', path: 'stats.skaterStats.assists' },
            { key: 'Goals', path: 'stats.skaterStats.goals' },
            { key: 'Shots', path: 'stats.skaterStats.shots' },
            { key: 'Hits', path: 'stats.skaterStats.hits' },
            { key: 'Power Play Goals', path: 'stats.skaterStats.powerPlayGoals' },
            { key: 'Penalty Minutes', path: 'stats.skaterStats.penaltyMinutes' }
        ];

        const table = d3.select('#boxScore')
            .append('table')
            .attr('class', 'box-score-table');

        table.append('caption')
            .attr('id', `team-${teamData.team.id}`); // Id attribute

        const thead = table.append('thead');
        const tbody = table.append('tbody');

        thead.append('tr')
            .selectAll('th')
            .data(columns)
            .join('th')
            .text(d => d.key);

        const rows = tbody.selectAll('tr')
            .data(players)
            .join('tr');

        rows.selectAll('td')
            .data(player => columns.map(column => getNestedProperty(player, column.path)))
            .join('td')
            .text(d => d);

        // Add click event listener to table rows
        rows.on('click', function (event, d) {
            // Highlight the selected row
            d3.select(this.parentNode).selectAll('tr').classed('selected', false);
            d3.select(this).classed('selected', true);

            // Update the shot map for the selected player
            const playerId = d.person.id;
            updateShotMap(shotData, playerId, selectedTeamId, scales);
            updateHeatmapByPlayer(shotData, playerId, selectedTeamId, scales);
            hideHeatmap();
            resetShowGoalsOnly();
        });

        table.append('caption')
            .attr('id', `team-${teamData.team.id}`)
            .text(`${teamName} (${totalGoals})`)
            .on('click', function (event, d) {
                // Update the shot map for the selected team
                const teamId = teamData.team.id;
                updateShotMapByTeam(shotData, teamId, selectedTeamId, scales);
                updateHeatmapByTeam(shotData, teamId, selectedTeamId, scales);
                hideHeatmap();
                resetShowGoalsOnly();
            });
  };

    // Call the createTable function for both away and home teams
    createTable(teamsData.away, teamsData.away.team.name);
    createTable(teamsData.home, teamsData.home.team.name);
}





function displaySeasonBoxScore(boxscoreDataList, shotDataList, scales, selectedTeamId) {
    // Remove existing box score tables
    d3.selectAll('.box-score-table').remove();

    const playersStats = {};

    boxscoreDataList.forEach((boxscoreData, gameIdx) => {
        const teamsData = boxscoreData.teams;
        const teamData = (teamsData.away.team.id === parseInt(selectedTeamId)) ? teamsData.away : teamsData.home;

        const players = Object.values(teamData.players)
            .filter(player => player.position.type !== "N/A" && player.stats && player.stats.skaterStats);

        players.forEach(player => {
            const playerId = player.person.id;
            if (!playersStats[playerId]) {
                playersStats[playerId] = {
                    ...player,
                    stats: {
                        skaterStats: {}
                    }
                };
            }

            for (const [key, value] of Object.entries(player.stats.skaterStats)) {
                if (key === 'timeOnIce') {
                    const timeOnIce = value.split(':').map(Number);
                    const totalSeconds = timeOnIce[0] * 60 + timeOnIce[1];
                    if (playersStats[playerId].stats.skaterStats.timeOnIce) {
                        const existingTimeOnIce = playersStats[playerId].stats.skaterStats.timeOnIce.split(':').map(Number);
                        const existingTotalSeconds = existingTimeOnIce[0] * 60 + existingTimeOnIce[1];
                        const newTotalSeconds = existingTotalSeconds + totalSeconds;
                        const newTimeOnIce = `${Math.floor(newTotalSeconds / 60)}:${newTotalSeconds % 60}`;
                        playersStats[playerId].stats.skaterStats.timeOnIce = newTimeOnIce;
                    } else {
                        playersStats[playerId].stats.skaterStats.timeOnIce = value;
                    }
                } else {
                    playersStats[playerId].stats.skaterStats[key] = (playersStats[playerId].stats.skaterStats[key] || 0) + value;
                }
            }
        });
    });

    const filteredPlayersStats = Object.values(playersStats);

    const shotData = shotDataList.reduce((accumulator, current) => accumulator.concat(current), []);
    const teamName = getTeamNameById(selectedTeamId);


    // Updated createTable function
    const createTable = (players, teamName, selectedTeamId, shotData, scales) => {
        players.sort((a, b) => {
            const aTimeOnIce = a.stats.skaterStats.timeOnIce ? a.stats.skaterStats.timeOnIce.split(':').map(Number) : [0, 0];
            const bTimeOnIce = b.stats.skaterStats.timeOnIce ? b.stats.skaterStats.timeOnIce.split(':').map(Number) : [0, 0];
            const aTotalSeconds = aTimeOnIce[0] * 60 + aTimeOnIce[1];
            const bTotalSeconds = bTimeOnIce[0] * 60 + bTimeOnIce[1];
            return bTotalSeconds - aTotalSeconds;
        });

        const totalGoals = players.reduce((sum, player) => sum + (player.stats.skaterStats.goals || 0), 0);

        const columns = [
            { key: 'Name', path: 'person.fullName' },
            { key: 'Position', path: 'position.code' },
            { key: 'Time On Ice', path: 'stats.skaterStats.timeOnIce' },
            { key: 'Assists', path: 'stats.skaterStats.assists' },
            { key: 'Goals', path: 'stats.skaterStats.goals' },
            { key: 'Shots', path: 'stats.skaterStats.shots' },
            { key: 'Hits', path: 'stats.skaterStats.hits' },
            { key: 'Power Play Goals', path: 'stats.skaterStats.powerPlayGoals' },
            { key: 'Penalty Minutes', path: 'stats.skaterStats.penaltyMinutes' }
        ];

        const table = d3.select('#boxScore')
            .append('table')
            .attr('class', 'box-score-table');

        table.append('caption')
            .attr('id', `team-${selectedTeamId}`); // Id attribute

        const thead = table.append('thead');
        const tbody = table.append('tbody');

        thead.append('tr')
            .selectAll('th')
            .data(columns)
            .join('th')
            .text(d => d.key);

        const rows = tbody.selectAll('tr')
            .data(players)
            .join('tr');

        rows.selectAll('td')
            .data(player => columns.map(column => getNestedProperty(player, column.path)))
            .join('td')
            .text(d => d);

        rows.on('click', function (event, d) {
            d3.select(this.parentNode).selectAll('tr').classed('selected', false);
            d3.select(this).classed('selected', true);

            const playerId = d.person.id;
            updateShotMap(shotData, playerId, selectedTeamId, scales);
            updateHeatmapByPlayer(shotData, playerId, selectedTeamId, scales);
            hideScatterplot();
            resetShowGoalsOnly();
            heatMapTrue();
        });

        table.append('caption')
            .attr('id', `team-${selectedTeamId}`)
            .text(`${teamName}`)
            .on('click', function (event, d) {
                const teamId = selectedTeamId;
                updateShotMapByTeam(shotData, teamId, selectedTeamId, scales);
                updateHeatmapByTeam(shotData, teamId, selectedTeamId, scales);
                hideScatterplot();
                resetShowGoalsOnly();
                heatMapTrue();
            });
    };

    createTable(Object.values(playersStats), teamName, selectedTeamId, shotData, scales);
}



async function fetchSeasonBoxScores(teamId, season) {
    const filename = `${teamId}_${season}_boxscores.json`;

    try {
        const response = await fetch(`boxscores/${filename}`);
        if (!response.ok) {
            throw new Error(`Error fetching data: ${response.statusText}`);
        }
        const data = await response.json();
        return data;
    } catch (error) {
        console.error(`Error fetching season box scores: ${error}`);
        return [];
    }
}

async function displayTeamSeasonBoxScore(teamId, season, scales) {
    const boxscoreDataObj = await fetchSeasonBoxScores(teamId, season);

    // Convert the boxscoreDataObj into an array of box score data objects
    const boxscoreDataList = Object.values(boxscoreDataObj);

    const shotDataList = shotData;

    displaySeasonBoxScore(boxscoreDataList, shotDataList, scales, teamId);
}



function createHeatmap(shotData, selectedTeamId, svg, scales) {
  //console.log("Shot data:", shotData);

  const width = 1000;
  const height = 500;
  const border = 20;

  // Retrieve scales for x and y coordinates from the argument
  const { xScale, yScale } = scales;

  // Separate shot data by team
  const selectedTeamShots = shotData.filter(shot => parseInt(shot.teamId) === parseInt(selectedTeamId));
  const opponentTeamShots = shotData.filter(shot => parseInt(shot.teamId) !== parseInt(selectedTeamId));

  ////console.log("selectedTeamShots:", selectedTeamShots);
  ////console.log("opponentTeamShots:", opponentTeamShots);

  // Perform kernel density estimation for each team
  const kde = d3.contourDensity()
    .x(d => xScale(d.x))
    .y(d => yScale(d.y))
    .size([width, height])
    .bandwidth(20); // Adjust the bandwidth for smoother results

  const densityDataSelectedTeam = kde(selectedTeamShots);
  const densityDataOpponentTeam = kde(opponentTeamShots);

  // Remove the old heatmap
  svg.select(".heatmap").remove();

  // Create the rink clipping path
  const clipPath = svg.append("defs")
    .append("clipPath")
    .attr("id", "clip-path-rink");

  clipPath.append("path")
    .attr("d", createRinkPathDefinition());

  // Render the heatmap
  const maxDensitySelectedTeam = d3.max(densityDataSelectedTeam, d => d.value);
  const maxDensityOpponentTeam = d3.max(densityDataOpponentTeam, d => d.value);

  const colorScaleSelectedTeam = d3.scaleSequential(d3.interpolateViridis).domain([0, maxDensitySelectedTeam]);
  const colorScaleOpponentTeam = d3.scaleSequential(d3.interpolateCividis).domain([0, maxDensityOpponentTeam]);

  const heatmap = svg.append("g")
    .attr("class", "heatmap")
    .attr("clip-path", "url(#clip-path-rink)");

  // Render the selected team's heatmap
  heatmap.selectAll("path.selected-team")
    .data(densityDataSelectedTeam)
    .join("path")
    .attr("class", "selected-team")
    .attr("d", d3.geoPath())
    .attr("fill", d => colorScaleSelectedTeam(d.value))
    .attr("opacity", 0.3);

  // Render the opponent team's heatmap
  heatmap.selectAll("path.opponent-team")
    .data(densityDataOpponentTeam)
    .join("path")
    .attr("class", "opponent-team")
    .attr("d", d3.geoPath())
    .attr("fill", d => colorScaleOpponentTeam(d.value))
    .attr("opacity", 0.3);
}





function updateShotMapByTeam(shotData, teamId, selectedTeamId, scales) {
    // Filter shot data by team
    const { xScale, yScale } = scales;
    filteredShots = shotData.filter(shot => parseInt(shot.teamId) === parseInt(teamId));

    // Update the shot circles
    const shotCircles = d3.select('#shotMap').select('svg').selectAll('circle')
        .data(filteredShots);

    shotCircles.join(
        enter => enter.append('circle')
            .attr('cx', d => Math.round(xScale(d.x)))
            .attr('cy', d => Math.round(yScale(d.y)))
            .attr('r', 5)
            .attr('fill', d => parseInt(d.teamId) === parseInt(selectedTeamId) ? (d.type === 'SHOT' ? 'purple' : 'green') : (d.type === 'SHOT' ? 'blue' : 'yellow')),
        update => update
            .attr('cx', d => Math.round(xScale(d.x)))
            .attr('cy', d => Math.round(yScale(d.y)))
            .attr('r', 5)
            .attr('fill', d => parseInt(d.teamId) === parseInt(selectedTeamId) ? (d.type === 'SHOT' ? 'purple' : 'green') : (d.type === 'SHOT' ? 'blue' : 'yellow')),
        exit => exit.remove()
    );
}



//Update shots for every player

function updateShotMap(shotData, playerId, selectedTeamId, scales) {
    const { xScale, yScale } = scales;
    filteredShots = shotData.filter(shot => shot.playerId === playerId);

    const circles = d3.select('#shotMap').select('svg').selectAll('circle')
        .data(filteredShots);

    circles.enter()
        .append('circle')
        .attr('cx', d => Math.round(xScale(d.x)))
        .attr('cy', d => Math.round(yScale(d.y)))
        .attr('r', 5)
        .attr('fill', d => {
            if (parseInt(d.teamId) === parseInt(selectedTeamId)) {
                return d.type === 'SHOT' ? 'purple' : 'green';
            } else {
                return d.type === 'SHOT' ? 'blue' : 'red';
            }
        });

    circles
        .attr('cx', d => Math.round(xScale(d.x)))
        .attr('cy', d => Math.round(yScale(d.y)))
        .attr('r', 5)
        .attr('fill', d => {
            if (parseInt(d.teamId) === parseInt(selectedTeamId)) {
                return d.type === 'SHOT' ? 'purple' : 'green';
            } else {
                return d.type === 'SHOT' ? 'blue' : 'red';
            }
        });

    circles.exit().remove();
}



function updateHeatmapByTeam(shotData, teamId, selectedTeamId, scales) {
    // Filter shot data by team
    filteredShots = shotData.filter(shot => parseInt(shot.teamId) === parseInt(teamId));

    const svg = d3.select('#shotMap').select('svg');
    svg.select(".heatmap").remove(); // Remove the existing heatmap
    createHeatmap(filteredShots, selectedTeamId, svg, scales); // Recreate the heatmap with the updated shot data
}

function updateHeatmapByTeamAndGoals(shotData, teamId, selectedTeamId, scales) {
    // Filter shot data by team and goals
    filteredShots = shotData.filter(shot => parseInt(shot.teamId) === parseInt(teamId) && shot.type === 'GOAL');

    const svg = d3.select('#shotMap').select('svg');
    svg.select(".heatmap").remove(); // Remove the existing heatmap
    createHeatmap(filteredShots, selectedTeamId, svg, scales); // Recreate the heatmap with the updated shot data
}

function updateHeatmapByPlayer(shotData, playerId, selectedTeamId, scales) {
    // Filter shot data by player
    filteredShots = shotData.filter(shot => shot.playerId === playerId);

    const svg = d3.select('#shotMap').select('svg');
    svg.select(".heatmap").remove(); // Remove the existing heatmap
    createHeatmap(filteredShots, selectedTeamId, svg, scales); // Recreate the heatmap with the updated shot data
}

function updateHeatmapByPlayerAndGoals(shotData, playerId, selectedTeamId, scales) {
    // Filter shot data by player and goals
    filteredShots = shotData.filter(shot => shot.playerId === playerId && shot.type === 'GOAL');

    const svg = d3.select('#shotMap').select('svg');
    svg.select(".heatmap").remove(); // Remove the existing heatmap
    createHeatmap(filteredShots, selectedTeamId, svg, scales); // Recreate the heatmap with the updated shot data
}


// Rink path
function createRinkPathDefinition() {
  const width = 1000;
  const height = 500;
  const cornerRadius = 175;

  return `M ${cornerRadius},0
          L ${width - cornerRadius},0
          Q ${width},0 ${width},${cornerRadius}
          L ${width},${height - cornerRadius}
          Q ${width},${height} ${width - cornerRadius},${height}
          L ${cornerRadius},${height}
          Q 0,${height} 0,${height - cornerRadius}
          L 0,${cornerRadius}
          Q 0,0 ${cornerRadius},0
          Z`;
}




function preprocessSeasonShotData(data, selectedTeamId) {
  const shots = data.flatMap(game => {
    //console.log('Game:', game);
    //console.log('Home Team Id:', game.gameData.teams.home.id, 'Away Team Id:', game.gameData.teams.away.id);

    return game.liveData.plays.allPlays
      .filter(
        play =>
          play.result.eventTypeId === "SHOT" || play.result.eventTypeId === "GOAL"
      )
      .map(shot => {
        //console.log('shot.team.id:', shot.team.id, 'selectedTeamId:', selectedTeamId);
        const isShotBySelectedTeam = parseInt(shot.team.id, 10) === parseInt(selectedTeamId, 10);

        // If the shot is by the selected team, place it on the right side; otherwise, place it on the left side.
        const x = isShotBySelectedTeam ? Math.abs(shot.coordinates.x) : -Math.abs(shot.coordinates.x);

        //console.log('Shot:', shot, 'isShotBySelectedTeam:', isShotBySelectedTeam, 'newX:', x);

        return {
          x: x,
          y: shot.coordinates.y,
          type: shot.result.eventTypeId,
          playerId: shot.players[0].player.id,
          teamId: shot.team.id,
        };
      });
  });

  return shots;
}

function createGoalsHeatmap(shotData, selectedTeamId, svg, scales) {
  // Filter shot data to include only goals
  const goalData = shotData.filter(shot => shot.type === 'GOAL');
  createHeatmap(goalData, selectedTeamId, svg, scales);
}




// Get the data of the whole season
const fetchSeasonData = async (selectedTeamId, selectedSeason) => {
  const gameIdToGameDataUrl = 'boxscores/game_id_to_game_data.json';

  try {
    const gameDataResponse = await fetch(gameIdToGameDataUrl);
    const gameData = await gameDataResponse.json();

    const teamIdsNamesResponse = await fetch('boxscores/team_ids_names.json');
    const teamIdsNames = await teamIdsNamesResponse.json();

    const teamName = teamIdsNames[selectedTeamId];

    if (!teamName) {
      console.error('Invalid teamId, no matching team name found.');
      return;
    }

    const seasonStart = selectedSeason.slice(0, 4);

    const teamGames = Object.entries(gameData)
      .filter(
        ([, gameInfo]) =>
          gameInfo.home_team === teamName || gameInfo.away_team === teamName
      )
      .filter(([gameId]) => gameId.startsWith(seasonStart));

    const gameFiles = teamGames.map(([gameId]) => `game_data/${gameId}.json`);

    const allGameData = await Promise.all(
      gameFiles.map(async (gameFile) => {
        const gameResponse = await fetch(gameFile);
        const gameJson = await gameResponse.json();
        return gameJson;
      })
    );
    // Make sure everything is displayed correctly
    shotData = preprocessSeasonShotData(allGameData, selectedTeamId);
    const scales = createShotMap(shotData, selectedTeamId, svg);
    hideScatterplot();
    createHeatmap(shotData, selectedTeamId, svg, scales);
    showHeatmap();
    displayTeamSeasonBoxScore(selectedTeamId, selectedSeason, scales);
    displayTeamLogo(svg, selectedTeamId, width, height);
  } catch (error) {
    console.error('Error fetching season data', error);
  }
};

let teamIdNameMap;

fetch('boxscores/team_ids_names.json')
    .then(response => response.json())
    .then(data => {
        teamIdNameMap = data;
    });

function getTeamNameById(teamId) {
    return teamIdNameMap[teamId] || 'Unknown Team';
}

function getTeamLogoUrl(teamId) {
    return `logos/${teamId}.svg`;
}

function displayTeamLogo(svg, teamId, width, height) {
    const logoUrl = getTeamLogoUrl(teamId);
    const logoWidth = 100;
    const logoHeight = 100;
    const logoX = (width - logoWidth) / 2;
    const logoY = (height - logoHeight) / 2;

    // Remove the old logo
    svg.selectAll("image.team-logo").remove();

    svg.append('image')
        .attr('class', 'team-logo') // Add a class to the image element
        .attr('xlink:href', logoUrl)
        .attr('x', logoX)
        .attr('y', logoY)
        .attr('width', logoWidth)
        .attr('height', logoHeight)
        .attr('opacity', 0.7); // Set the opacity to 0.7
}

// Event listener for the 'Only goals' checkbox
document.getElementById('showGoalsOnly').addEventListener('change', (event) => {
    // Clear the SVG
    svg.selectAll('circle').remove();



    if (event.target.checked) {

      let data;

      if (typeof filteredShots !== 'undefined') {
          data = filteredShots;
      } else {
          data = shotData;
      }

        // If the checkbox is checked, show only goals
        const goalData = filterGoals(data);
        currentSelection = goalData;
        createShotMap(goalData, selectedTeamId, svg);
        createGoalsHeatmap(goalData, selectedTeamId, svg, scales);

        if (document.getElementById("scatterplotToggle").checked === true && document.getElementById("heatmapToggle").checked === true){
          showScatterplot();
          showHeatmap();
        }

        if (document.getElementById("scatterplotToggle").checked === true && document.getElementById("heatmapToggle").checked === false){
          showScatterplot();
          hideHeatmap();
        }

        if (document.getElementById("scatterplotToggle").checked === false && document.getElementById("heatmapToggle").checked === true){
          hideScatterplot();
          showHeatmap();
        }

        if (document.getElementById("scatterplotToggle").checked === false && document.getElementById("heatmapToggle").checked === false){
          hideScatterplot();
          hideHeatmap();
        }

    }
    else {

      let data2;

      if (typeof filteredShots !== 'undefined') {
          data2 = filteredShots;
      } else {
          data2 = shotData;
      }

      createShotMap(data2, selectedTeamId, svg);
      createHeatmap(data2, selectedTeamId, svg, scales);

      if (document.getElementById("scatterplotToggle").checked === true && document.getElementById("heatmapToggle").checked === true){
        showScatterplot();
        showHeatmap();
      }

      if (document.getElementById("scatterplotToggle").checked === true && document.getElementById("heatmapToggle").checked === false){
        showScatterplot();
        hideHeatmap();
      }

      if (document.getElementById("scatterplotToggle").checked === false && document.getElementById("heatmapToggle").checked === true){
        hideScatterplot();
        showHeatmap();
      }

      if (document.getElementById("scatterplotToggle").checked === false && document.getElementById("heatmapToggle").checked === false){
        hideScatterplot();
        hideHeatmap();
      }

    }
});

function resetShowGoalsOnly() {
    document.getElementById('showGoalsOnly').checked = false;
}

function heatMapTrue() {
    document.getElementById('heatmapToggle').checked = true;
}

function resetSelection() {
  filteredShots = undefined;
  //createHeatmap(shotData, selectedTeamId, svg, scales);
  //createShotMap(shotData, selectedTeamId, svg);
}

//Event listener for button to reset selection
document.getElementById('resetButton').addEventListener('click', resetButton);

function resetButton() {

  // Remove the .selected class from any row in the table
  d3.selectAll('.box-score-table tbody tr').classed('selected', false);

  filteredShots = undefined;
  createHeatmap(shotData, selectedTeamId, svg, scales);
  createShotMap(shotData, selectedTeamId, svg);
  hideHeatmap();
  hideScatterplot();
}
