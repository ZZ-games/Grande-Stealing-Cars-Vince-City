# Neon Coast

An original low-poly open-world crime sandbox for the browser — neon signs, palm trees, sunset beaches, cars, guns and tanks. Built for iPad with a keyboard and for desktop Chrome. Keyboard only.

**Play:** open `index.html` (one self-contained file), or turn on GitHub Pages for this repo.

## Controls
| Key | Action |
|---|---|
| W A S D | Move · drive |
| Arrow keys | Camera |
| F | Shoot (auto lock-on) · tank cannon |
| Q | Hold to aim down sights (L toggles) |
| E | Get in / out · shops · respray |
| Space | Jump · handbrake drift |
| Shift | Sprint |
| C / X · 1–8 · Tab | Switch weapon |
| V | Reload · G grenade |
| J | Start a job |
| R | Radio · H horn |
| T | Sandbox menu |
| Esc / P | Pause · / controls |

The game teaches each key the first time you need it.

## Things to do
- **Jobs** (J) — chain them back to back for up to 3× pay
- **Drift, near misses and big air** — build a combo multiplier, then cash it out
- **30 hidden packages** — glowing green boxes in parks, alleys and on the beach
- **Stunt ramps** — first jump on each one pays a unique stunt bonus
- **Rampages** — touch a red skull: wreck 10 cars or take out 8 cops in 60 seconds
- **Challenges** — three rotating goals with cash rewards
- **Rank up** with XP to unlock the shotgun, sniper, rocket launcher, minigun, tank and the Golden Vortex
- **Shops** — Coast Guns, Sunset Motors (cars and tanks), Neon Body Works (repair and lose the cops), Burger Shack, Ocean View Apts (save)

## Wanted level
Crimes add heat, but one crime can only add one star, so 5 stars takes a long fight. Up to 12 cop cars, officers on foot from 2 stars, cops shooting from 3 stars, a helicopter from 4 stars.

## Build
`npm install three@0.160 && node build.mjs` joins `parts/*.js` into `game.js` and inlines everything into `index.html`.
All city names, brands and characters are fictional.
