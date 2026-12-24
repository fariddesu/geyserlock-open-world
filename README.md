# GEYSERLOCK

[![make.fun · best-open-world-game-20261224-0000](https://make.fun/badge/best-open-world-game-20261224-0000.svg)](https://make.fun/bounty/best-open-world-game-20261224-0000?utm_source=github&utm_medium=readme&utm_campaign=best-open-world-game-20261224-0000)
[![rank](https://make.fun/badge/best-open-world-game-20261224-0000/fariddesu/geyserlock-open-world/rank.svg)](https://make.fun/bounty/best-open-world-game-20261224-0000/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-open-world-game-20261224-0000)
[![reward](https://make.fun/badge/best-open-world-game-20261224-0000/fariddesu/geyserlock-open-world/reward.svg)](https://make.fun/bounty/best-open-world-game-20261224-0000?utm_source=github&utm_medium=readme&utm_campaign=best-open-world-game-20261224-0000)

**GEYSERLOCK — Cap vents on foot to reroute geothermal steam ramps & flood valley roads · 6 relays · 12 landmarks · 5 basin biomes · 6x6 rover + foot**

An original 3D offline open-world geothermal expedition game built for [make.fun — Make the best open world game](https://make.fun/bounty/best-open-world-game-20261224-0000) (`best-open-world-game-20261224-0000`).

## Core Systemic Trade-Off
Drive your canary-yellow 6×6 survey rover across a sunlit volcanic prism caldera, park on solid basalt, and step out **on foot** along wooden ranger boardwalks to cap erupting geothermal brass valves. Every capped vent powers a basin relay tower and energizes an angled basalt **steam-ramp shortcut**—while diverting underground pressure to **flood low valley roads with scalding turquoise runoff**.

## World Scope
- **6 Geothermal Relays & Cappable Vents**: South Prism, Sulfur Bench, Grand Prism, Emerald Walk, Basalt Arch, Obsidian Observatory
- **12 Named Landmarks**: Pine Base Camp, 6 Relay Towers, Ranger Fire Tower, Natural Basalt Arch, Prism Falls Trestle, Sinter Monoliths, Caldera Condenser Mill
- **5 Basin Biomes**: Prism Flats, Pine Rim, Basalt Chasm, Mudpot Bench, Obsidian Caldera
- **2 Traversal Modes**: 6×6 Amphibious Survey Rover + On-Foot Hydro-Geologist

## Controls
- `W A S D` / `Arrow Keys`: Drive rover or walk on foot
- `Mouse Drag` / `Wheel`: Orbit camera & adjust horizon framing
- `E`: Dismount / board rover, or cap nearby geyser valve on foot
- `Space`: Handbrake (rover) / Jump (on foot)
- `Shift`: Sprint (on foot)
- `M`: Toggle procedural WebAudio sound
- `R`: Reset expedition

## Run Locally
```bash
node serve.ts
# Open http://127.0.0.1:8080
# Deterministic screenshots: ?shot=cover | ?shot=start | ?shot=mid | ?shot=end
```

## Build Dossier
```bash
MAKEFUN_OUTPUT_DIR=out node main.ts
```

## License
MIT (see `LICENSE`).
