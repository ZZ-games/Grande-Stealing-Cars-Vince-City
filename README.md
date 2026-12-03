# Neon Coast

An original open-world sandbox in your browser — sunset beaches, a neon strip, palm-lined streets, cars, guns and tanks. Built for iPad with a keyboard and for desktop Chrome. Keyboard only: no mouse, no trackpad, no touch.

**Play:** open `index.html` (one self-contained file), or enable GitHub Pages on this repo.

## Controls
| Key | Action |
|---|---|
| W A S D | Move · drive |
| Arrow keys | Camera |
| F | Shoot (locks on automatically) |
| E | Get in / out · carjack · shops |
| Space | Jump · handbrake |
| Shift | Sprint |
| Q | Hold to aim down sights (L toggles) |
| J | Start a job |
| C / X · 1–9 | Switch weapon · Tab weapon wheel |
| V | Reload · G grenade |
| R | Radio · H horn |
| T | Sandbox (cheats, cars, tanks, teleport) |
| M | Map · Esc pause · / controls list |

The game teaches each button the first time you need it. The full list is under **Controls** on the title screen and in the pause menu.

## Around town
- **Coast Guns** — weapons and ammo
- **Sunset Motors** — buy cars, a police interceptor or a battle tank
- **Neon Body Works** — repair, respray (lose the cops), sell clean cars
- **Burger Shack** — $25 for full health
- **Ocean View Apartment** — save

You start with $20,000, a pistol, SMG, carbine, grenades, full armor and a Vortex GT at the curb.

## Build
`npm install && node build.mjs` bundles `src/` and `assets/` into `index.html`.
Models are generated in Blender with the scripts in `tools/`. Character animation: Quaternius Universal Animation Library (CC0).
All city names, brands and characters are fictional.
