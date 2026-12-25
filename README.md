# GeoFS Discord Rich Presence

A lightweight Windows mod that connects the browser-based **GeoFS Flight Simulator** directly to your Discord profile using Rich Presence. Instead of only showing a web browser, it displays live flight phases, touchdown stats, your active aircraft, and your flight plan route.

---

## Features

* **Real-Time Flight Phases:** Automatically detects `Parked`, `Taxiing`, `On runway`, `Takeoff`, `Climbing` (synced with Vanilla ATC / Autopilot target altitude), `Cruising`, `Descent`, and `Landing`.
* **Touchdown Analysis:** Measures your vertical landing speed in feet per minute (`FPM`) right at touchdown and calculates a `1–10` landing score before switching back to taxiing.
* **Flight Plan Route & Aircraft:** Reads your departure and arrival ICAO codes (`DEP ➔ ARR`) directly from the built-in GeoFS Flight Planner and displays them alongside your active aircraft.
* **In-Game Discord Menu:** Adds a native-styled **Discord** section to the bottom of the GeoFS Options sidebar where you can toggle Rich Presence on/off and customize whether **Route**, **Flight infos**, and **Current plane** appear in the **Details** line, **State** line, or stay hidden.
* **Silent Background Launcher & Desktop Icon:** Automatically downloads the official GeoFS icon, creates a desktop shortcut with the logo on first launch, runs invisibly without cluttering your taskbar, and exits automatically when Chrome closes.

---

## How It Works (The 3 Scripts)

1. **`geofs_discord_bridge.user.js` (Tampermonkey Userscript)**  
   Runs inside your browser on the GeoFS page. It reads live telemetry, runway coordinates, ATC instructions, and flight plan waypoints from the simulator, injects the custom **Discord** settings menu into the options sidebar, and sends all data locally to your PC.
2. **`geofs_discord.py` (Python RPC Server)**  
   Runs silently in the background on Windows. It receives the flight data from the browser, formats the status lines based on your in-game settings, pushes updates with the official GeoFS logo to the Discord desktop app, and shuts down automatically once you close Chrome.
3. **`Start_GeoFS.vbs` (Silent VBScript Launcher)**  
   Automatically fetches the GeoFS icon, creates a ready-to-pin **GeoFS** shortcut on your Desktop, starts the Python bridge invisibly without a console window, and opens GeoFS with a single click.

---

## Installation (Windows)

### 1. Prerequisites
* **Discord Desktop App** *(Rich Presence does not work when using Discord in a web browser)*
* **Tampermonkey** browser extension *(make sure **Developer Mode** / **Allow User Scripts** is enabled in `chrome://extensions`)*
* **uv** or **Python 3.10+** *(with `pypresence` installed via `pip install pypresence`)*

### 2. Install the Userscript
1. Open the **Tampermonkey** dashboard in your browser and click **Create a new script**.
2. Copy the code from `geofs_discord_bridge.user.js` in this repository, paste it into the editor, and press `Ctrl + S` to save.

### 3. Download & Launch
1. Download `geofs_discord.py` and `Start_GeoFS.vbs` into the same folder on your PC (for example `Desktop\GeoFS-Discord`).
2. Double-click **`Start_GeoFS.vbs`**. On first launch, it will automatically create a **GeoFS** shortcut with the official logo on your Desktop (which you can pin to your Taskbar), start the Discord bridge invisibly in the background, and launch GeoFS.
3. Open **OPTIONS → Discord** inside GeoFS to customize your status layout anytime.

# Personal suggestions

## Install GeoFS as Chrome-App and run Firefox as Browser

I personally use Firefox as my browser and the `install a chrome-app` feature to have a dedicated GeoFS "app", which gets monitored.

I had problems with activity in discord just continuing, even tho GeoFS was closed. That was caused by the chrome browser being open in the background. 

## The good thing is, that you can manually turn off your activity before closing GeoFS, so you dont have GeoFS as activity, if you dont have geofs opened
