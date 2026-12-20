# Robo Rampage

A browser-based 2D action game built with HTML, CSS, and vanilla JavaScript. Control a jetpack-equipped character, fight incoming enemies, and try to beat your high score.

## Features

- Canvas-based gameplay rendered across multiple layered canvases.
- Player movement, jumping/jetpack flight, and directional character animations.
- Enemies that move and fire at the player.
- Aiming and shooting with a mouse-controlled aim direction.
- Gun ammunition with automatic and manual reloading.
- A limited-use bomb attack with a recharge period.
- Health and jetpack energy indicators.
- Score tracking and a high score saved in the browser using `localStorage`.
- Loading screen, instructions, game-over screen, and replay option.

## Controls

| Input | Action |
|---|---|
| `←` / `→` | Move left / right |
| `↑` | Use the jetpack |
| Mouse movement | Aim |
| Hold left mouse button | Fire the gun |
| Right mouse button | Use the bomb attack |
| `Ctrl` | Reload manually |

The game also includes an in-game **How to Play** screen.

4. Open [http://localhost:8000](http://localhost:8000) in your browser.

You can also use another simple static-file server. Running through a local server is recommended rather than opening `index.html` directly.

## Built with

- HTML5
- CSS3
- JavaScript
- HTML Canvas API
- Browser `localStorage`
- Font Awesome 4.7 (loaded from cdnjs)

## Project structure

```text
RoboRampage/
├── assets/
│   ├── enemy/
│   ├── fly/
│   ├── idle/
│   ├── others/
│   ├── run/
│   └── weapons/
├── index.html
├── script.js
├── style.css
└── README.md
```

## Notes

- The high score is stored in the browser's `localStorage`, so it is specific to the browser and origin being used.
- The game loads its visual assets from the `assets/` directory. Keep that directory structure intact.
- Font Awesome is loaded from an external CDN, so an internet connection is needed for its icons to appear.
- The project has been designed primarily for keyboard-and-mouse play on a desktop browser.