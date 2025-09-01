const sqlite3 = require('sqlite3').verbose();
const fs = require('node:fs');
const path = require('node:path');

class StatsDatabase {
	constructor() {
		this.dbPath = path.join(__dirname, 'stats.db');
		this.currentGames = new Map();
		this.init();
	}

	init() {
		// Check if database already exists
		const dbExists = fs.existsSync(this.dbPath);

		this.db = new sqlite3.Database(this.dbPath, (err) => {
			if (err) {
				console.error('Database error:', err);
			}
			else {
				console.log('Connected with statistics database');
			}
		});

		// create tables, if not already existing
		this.createTables().then(() => {
			if (!dbExists) {
				console.log('new database with tables created');
			}
		});
	}

	async createTables() {
		return new Promise((resolve, reject) => {
			this.db.serialize(() => {
				// player table
				this.db.run(`CREATE TABLE IF NOT EXISTS players (
					player_id INTEGER PRIMARY KEY AUTOINCREMENT,
					name TEXT NOT NULL UNIQUE
					)`);
				// games table
				this.db.run(`CREATE TABLE IF NOT EXISTS games (
					game_id INTEGER PRIMARY KEY AUTOINCREMENT,
					start_time TEXT NOT NULL,
					end_time TEXT, -- NULL, solange das Spiel läuft
					location TEXT,
					winning_score INTEGER NOT NULL,
					winner_player_id INTEGER, -- NULL, aslong the game runs (winner is who ends the game)
					FOREIGN KEY (winner_player_id) REFERENCES players(player_id)
					)`);
				// player_games
				this.db.run(`CREATE TABLE IF NOT EXISTS player_games (
					player_id INTEGER,
					game_id INTEGER,
					final_score INTEGER, -- final score player in that game
					has_won INTEGER DEFAULT 0, -- 0 for false, 1 for true
					PRIMARY KEY (player_id, game_id), -- combined primary key
					FOREIGN KEY (player_id) REFERENCES players(player_id),
					FOREIGN KEY (game_id) REFERENCES games(game_id)
					)`);
				// rounds table
				this.db.run(`CREATE TABLE IF NOT EXISTS rounds (
					round_id INTEGER PRIMARY KEY AUTOINCREMENT,
					game_id INTEGER NOT NULL,
					round_number INTEGER NOT NULL,
					round_ender_player_id INTEGER, -- who ended the round
					FOREIGN KEY (game_id) REFERENCES games(game_id),
					FOREIGN KEY (round_ender_player_id) REFERENCES players(player_id),
					UNIQUE (game_id, round_number) -- secures that every round in a game has a unique number
					)`);
				// round_player_data
				this.db.run(`CREATE TABLE IF NOT EXISTS round_player_data (
					round_id INTEGER,
					player_id INTEGER,
					score_in_round INTEGER NOT NULL,
					play_style TEXT, -- e.g. 'double', 'normal', 'unrevealed'
					errors_in_round INTEGER DEFAULT 0,
					PRIMARY KEY (round_id, player_id), -- combined primary key
					FOREIGN KEY (round_id) REFERENCES rounds(round_id),
					FOREIGN KEY (player_id) REFERENCES players(player_id)
					)`);
			}, (err) => {
				if (err) reject(err);
				else resolve();
			});
		});
	}

	async query(sql, params = []) {
		return new Promise((resolve, reject) => {
			this.db.all(sql, params, (err, rows) => {
				if (err) reject(err);
				else resolve(rows);
			});
		});
	}

	async run(sql, params = []) {
        return new Promise((resolve, reject) => {
            this.db.run(sql, params, function(err) {
                if (err) reject(err);
                else resolve(this); 
            });
        });
    }

	close() {
		return new Promise((resolve, reject) => {
			this.db.close((err) => {
				if (err) reject(err);
				else resolve();
			});
		});
	}

	// create new player (name)
	async createPlayer(name) {
		const result = await this.run(
			`INSERT INTO players (name) VALUES (?)`,
			[name]
		);
		return result.lastID;
	}

	// create new game (players, location, needed winning score)
	async newGame(players, channelId, location="Discord", win_score=1000) {
		const now = new Date().toISOString();
		const result = await this.run(
			`INSERT INTO games (start_time, location, winning_score) VALUES (?, ?, ?)`, [now, location, win_score]
		);
		const game_id = result.lastID;

		for (const player_id of players) {
			await this.run(
				`INSERT INTO player_games (player_id, game_id) VALUES (?, ?, ?)`,
				[player_id, game_id]
			);
		}

		this.currentGames.set(channelId, game_id);
		return game_id;
	}

	getCurrentGameId(channelId) {
		return this.currentGames.get(channelId) || null;
	}

	// add round ()
	async addRound(channelId, playerData, round_ender_pl) {

	}
	
	async endGame(channelId) {
		const game_id = this.getCurrentGameId();
		if (!game_id) return

		const now = new Date().toISOString();
		await this.run(
			`UPDATE games SET end_time = ? WHERE game_id = ?`,
			[now, game_id]
		);

		this.currentGames.delete(channelId);
	}

	// show current game statistics
	async showGameStatistics(channelId) {
		const game_id = this.getCurrentGameId(channelId);

		const stats = await this.query(
			
		);

		return stats;
	}

	// show list of all games
	async listGames() {

	}

	// show stastistics of a player (player_id or player_name)
	async showPlayerStatistics(player_id) {

	}

	// delete game out of db (game_id)
	async deleteGame(game_id=null) {

	}
}