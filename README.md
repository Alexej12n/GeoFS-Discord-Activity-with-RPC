# GeoFS Discord Rich Presence

A lightweight Windows mod that connects the browser-based **GeoFS Flight Simulator** directly to your Discord profile using Rich Presence. Instead of only showing a web browser, it displays live flight phases, touchdown stats, your active aircraft, and your flight plan route.

---

## Features

* **Real-Time Flight Phases:** Automatically detects `Parked`, `Taxiing`, `On runway`, `Takeoff`, `Climbing` (synced with Vanilla ATC / Autopilot target altitude), `Cruising`, `Descent`, and `Landing`.
* **Touchdown Analysis:** Measures your vertical landing speed in feet per minute (`FPM`) right at touchdown and calculates a `1–10` landing score before switching back to taxiing.
* **Flight Plan Route & Aircraft:** Reads your departure and arrival ICAO codes (`DEP ➔ ARR`) directly from the built-in GeoFS Flight Planner and displays them alongside your active aircraft.
* **In-Game Discord Menu:** Adds a native-styled **Discord** section to the bottom of the GeoFS Options sidebar where you can toggle Rich Presence on/off and customize whether **Route**, **Flight infos**, and **Current plane** appear in the **Details** line, **State** line, or stay hidden.
* **Zero-Setup Background Launcher:** Automatically downloads `uv` and all required Python dependencies on first launch, runs silently without cluttering your taskbar, detects your installed GeoFS Chrome App (`*GeoFS*.lnk`), and clears your Discord status automatically when closing GeoFS.

---

## How It Works (The 3 Scripts)

1. **`geofs_discord_bridge.user.js` (Tampermonkey Userscript)**  
   Runs inside your browser on the GeoFS page. It reads live telemetry, runway coordinates, ATC instructions, and flight plan waypoints from the simulator, injects the custom **Discord** settings menu into the options sidebar, and sends all data locally to your PC (including an instant shutdown signal when the GeoFS window closes).
2. **`geofs_discord.py` (Python RPC Server)**  
   Runs silently in the background on Windows. It receives the flight data from the browser, formats the status lines based on your in-game settings, pushes updates with the official GeoFS logo to the Discord desktop app, and disconnects cleanly when toggled off or when GeoFS is closed.
3. **`Start_GeoFS.bat` (Silent Batch Launcher)**  
   Automatically sets up `uv` and `pypresence` on first run (no manual Python or `pip` installation needed), starts the Python bridge invisibly in the background, and launches your installed GeoFS Chrome App (or opens GeoFS in your browser).

---

## Installation (Windows)

### 1. Prerequisites
* **Discord Desktop App** *(Rich Presence does not work when using Discord in a web browser)*
* **Tampermonkey** browser extension *(make sure **Developer Mode** / **Allow User Scripts** is enabled in `chrome://extensions`)*
* **Google Chrome**
* *(No manual Python or `pip` installation required—`Start_GeoFS.bat` handles everything automatically!)*

### 2. Install the Userscript
1. Open the **Tampermonkey** dashboard in your browser and click **Create a new script**.
2. Copy the raw code from [`geofs_discord_bridge.user.js`](https://github.com) in this repository, paste it into the editor, and press `Ctrl + S` to save.

### 3. Download & Launch
1. Download [`geofs_discord.py`](https://github.com), [`Start_GeoFS.bat`](https://github.com), and [`GeoFS logo.ico`](https://github.com/Alexej12n/GeoFS-Discord-Activity-with-RPC/releases/download/v.1.0.0/GeoFS.logo.ico) from the release in the **Releases** sidebar of this repository.
2. Create a folder (for example `GeoFS-Discord`) and place **`geofs_discord.py`**, **`Start_GeoFS.bat`**, and **`GeoFS logo.ico`** inside it.
3. Double-click **`Start_GeoFS.bat`**. On first launch, it will automatically fetch `uv` and `pypresence`, start the Discord bridge invisibly in the background, and launch GeoFS.
4. If Windows shows a security warning when opening `Start_GeoFS.bat`, uncheck **Always ask before opening this file** and click **Run** (or right-click the file → **Properties** → check **Unblock**).
5. Open **OPTIONS → Discord** inside GeoFS to toggle your status or customize the layout anytime.

---

## Optional: Pin to Taskbar with the GeoFS Logo (Windows 11)

Windows does not allow pinning `.bat` files directly to the taskbar, but you can create a custom taskbar shortcut using **`GeoFS logo.ico`** from the release:

1. Right-click **`Start_GeoFS.bat`** → **Show more options** → **Send to** → **Desktop (create shortcut)**.
2. Right-click the new shortcut on your Desktop and select **Properties**.
3. In the **Target** field, add `cmd.exe /c ` (with a space) right in front of the existing path:

       cmd.exe /c "C:\Path\To\Your\GeoFS-Discord\Start_GeoFS.bat"

4. Click **Change Icon...** → **Browse...**, select **`GeoFS logo.ico`** from your folder, and click **OK** twice.
5. Right-click the shortcut on your Desktop → **Show more options** → **Pin to taskbar** *(you can delete the Desktop shortcut afterward if you only want it on your taskbar)*.

---

## Personal Suggestions

### Install GeoFS as a Chrome App and use another browser (like Firefox) for browsing
I personally use Firefox as my main browser and Chrome's **Install page as app** feature (`⋮` → *Cast, save, and share* → *Install page as app...*) to have a dedicated GeoFS window that gets launched and monitored automatically by `Start_GeoFS.bat`.

### Manually toggle activity off anytime
You can also open **OPTIONS → Discord** inside GeoFS and set **Show activity on Discord** to **Off** at any time—your Discord status will clear immediately without closing the simulator.

