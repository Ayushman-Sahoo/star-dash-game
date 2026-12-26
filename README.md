# Star Dash

**Star Dash** is a small, responsive space survival game for desktop and mobile browsers. Pilot through an asteroid field, collect stars for points, and pick up shield cells to restore a life.

## Play

Open the game in your browser: **[Play Star Dash](https://ayushman-sahoo.github.io/star-dash-game/)**

The game is published with GitHub Pages from this repository's `main` branch.

## Screenshot

![Star Dash title screen](star-dash-screenshot.png)

## How to play

- **Move:** use the left and right arrow keys or **A** and **D**.
- **Phone or tablet:** drag across the play area to steer.
- **Pause or resume:** press **P**, **Esc**, or the pause button.
- **Collect gold stars:** each one adds 75 points.
- **Collect blue shield cells:** restore a shield, up to three.
- **Avoid asteroids:** losing all three shields ends the run.

Your score increases over time. Every 500 points advances the sector and makes the asteroid field more challenging. The best score is saved in the current browser on the current device.

## Run it locally

1. Download or clone this repository.
2. Keep `index.html`, `style.css`, and `game.js` together in the same folder.
3. Open `index.html` in a browser. You can also use the **Live Server** extension in VS Code.

No install, build step, or package manager is required. The game uses HTML Canvas and plain JavaScript. Google Fonts are optional; system fonts are used if they cannot load.

## Project files

| File | Purpose |
| --- | --- |
| `index.html` | Game page structure and on-screen interface |
| `style.css` | Visual design and responsive layout |
| `game.js` | Gameplay, input, scoring, sound, and saved best score |
| `screenshot.png` | Screenshot of the title screen |

## Controls at a glance

| Action | Keyboard | Touch |
| --- | --- | --- |
| Steer | `←` / `→` or `A` / `D` | Drag in the game area |
| Pause / resume | `P` or `Esc` | Pause button |

