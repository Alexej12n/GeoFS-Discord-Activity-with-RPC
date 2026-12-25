# GeoFS-Discord-RPC-Activity-on-Discord

A lightweight Windows mod that connects the browser-based **GeoFS Flight Simulator** to your Discord profile using Rich Presence.

## Features
* **Real-Time Flight Phases:** Automatically detects `Parked`, `Taxiing`, `On runway`, `Takeoff`, `Climbing` (synced with Vanilla ATC / Autopilot target altitude), `Cruising`, `Descent`, and `Landing`.
* **Touchdown Analysis:** Measures your vertical landing speed (FPM) right at touchdown and calculates a `1–10` landing rating.
* **Flight Plan Route & Aircraft:** Displays your departure and arrival ICAO codes (`DEP ➔ ARR`) from the built-in GeoFS Flight Planner alongside your current aircraft.
* **In-Game Discord Menu:** Adds a native-styled **Discord** section to the bottom of the GeoFS Options sidebar to toggle activity on/off and customize whether route, flight info, and aircraft appear in the **Details** or **State** line.
* **Silent Launcher:** Starts invisibly in the background alongside GeoFS and closes automatically when Chrome exits.

## Installation (Windows)

### 1. Prerequisites
* [Discord Desktop App](https://discord.com) (Rich Presence does not work with Discord in the browser)
* [Tampermonkey](https://tampermonkey.net) browser extension (with Developer Mode / User Scripts enabled in `chrome://extensions`)
* [uv](https://astral.sh) or Python 3.10+ (`pip install pypresence (run in a terminal)`)

### 2. Install the Userscript
1. Open the **Tampermonkey** dashboard in your browser and click **Create a new script**.
2. Copy the contents of `geofs_discord_bridge.user.js` from this repository, paste it into the editor, and press `Ctrl + S`.

### 3. Download & Run the Bridge
1. Download `geofs_discord.py` and `Start_GeoFS.vbs` into the same folder on your PC (e.g., `Desktop\GeoFS-Discord`).
2. Double-click **`Start_GeoFS.vbs`** to launch the Discord bridge silently in the background (or run `uv run --with pypresence python geofs_discord.py` in a terminal).
3. Open **GeoFS** in Chrome—your status will update automatically on Discord!
