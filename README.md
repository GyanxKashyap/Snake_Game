# NEON SNAKE 🐍

**Classic Snake with a neon arcade pulse.**

NEON SNAKE brings the familiar grow-and-survive loop to a glowing 24 × 24 grid. Collect pixel food, dodge your own tail, and chase a new high score with selectable difficulty, optional obstacles, and temporary powerups.

Built with HTML, CSS, and vanilla JavaScript. Canvas 2D handles rendering, the Web Audio API generates sounds, and `localStorage` saves your high score and player name.

## Features

- **Three difficulty levels:** Easy, Medium, and Hard change starting speed, acceleration, maximum speed, and obstacle count.
- **Optional obstacles:** enable extra hazards before starting a run.
- **Three powerups:** slow motion, double score, and a temporary shield.
- **Four food types:** cherries, coins, gems, and tapes with different point values.
- **Four snake skins:** Pixel Viper, Neon Dragon, Plasma Worm, and Synth Snake.
- **Three visual themes:** Space, Arcade Room, and Cyber City.
- **Arcade feedback:** a start countdown, level notifications, particles, mood indicators, and sound effects.
- **Local player profile:** enter a name and keep your high score between visits.
- **Desktop and mobile input:** keyboard movement, swipe gestures, and an on-screen directional pad.

## Play locally

With Git and Python 3 installed:

```bash
git clone https://github.com/GyanxKashyap/Snake_Game.git
cd Snake_Game
python3 -m http.server 8000 --bind 127.0.0.1
```

Open [localhost:8000](http://localhost:8000). Enter a player name, choose difficulty, skin, theme, and obstacle mode, then select **Start Game**. Stop the server with `Ctrl+C`.

No package installation, API keys, or build step is needed. Python only serves the static files.

## Controls

| Action | Control |
| --- | --- |
| Move | Arrow keys or `W`, `A`, `S`, `D` |
| Move on touch devices | Swipe across the board or use the directional pad |
| Pause / resume | `Space` or the pause button |
| Start another run | **Play Again** on the game-over screen |
| Change settings | **Back to Home** after a run |

The snake cannot reverse directly into itself. Avoid walls, your tail, and enabled obstacles; collect food to grow and increase your score.

## Powerups

| Powerup | Duration | Effect |
| --- | --- | --- |
| SLOW-MO | 5.5 seconds | Reduces movement speed |
| 2X SCORE | 6.5 seconds | Doubles food points |
| SHIELD | Up to 8 seconds | Provides temporary collision protection |

Powerups can appear after eating food. Collect one to activate it and watch the HUD for its status.

## Saved data

The high score is stored under `neonSnakeHighScore`, and the player name under `neonSnakePlayerProfile`. Both are local to the current browser and origin. Clearing site data removes them; there is no online leaderboard or account sync.

## Project structure

```text
Snake_Game/
├── index.html     # Screens, settings, HUD, and touch controls
├── style.css      # Neon themes, layout, and interface effects
├── script.js      # Movement, collisions, powerups, rendering, and audio
└── README.md
```

## Development

Edit the source files and refresh the browser. Difficulty, skins, food, and powerup definitions are near the top of `script.js`.

There is no automated test suite. Manual checks should cover movement, reverse-direction prevention, pause/resume, collisions with and without a shield, touch input, and high-score persistence.

---

Created by [Gyan Kashyap](https://github.com/GyanxKashyap).
