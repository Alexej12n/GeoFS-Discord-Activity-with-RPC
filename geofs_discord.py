import time
import threading
import subprocess
import os
from http.server import BaseHTTPRequestHandler, HTTPServer
import json
import importlib

try:
    Presence = getattr(importlib.import_module("pypresence"), "Presence")
except (ImportError, AttributeError):
    class Presence:
        def __init__(self, client_id):
            self.client_id = client_id

        def connect(self):
            print("Rich Presence unavailable: install pypresence (`pip install pypresence`).")

        def update(self, **kwargs):
            pass

        def clear(self):
            pass

        def close(self):
            pass

CLIENT_ID = "1585418225053859862"

rpc = Presence(CLIENT_ID)
rpc.connect()
start_time = int(time.time())

has_reached_cruise = False

rpc.update(
    details="In GeoFS Menu",
    state="Preparing flight",
    large_image="geofs_logo",
    large_text="GeoFS Flight Simulator",
    start=start_time
)

def is_chrome_running():
    try:
        output = subprocess.check_output(
            'tasklist /FI "IMAGENAME eq chrome.exe" /NH',
            shell=True,
            creationflags=subprocess.CREATE_NO_WINDOW
        ).decode("utf-8", errors="ignore")
        return "chrome.exe" in output.lower()
    except Exception:
        return True

def auto_shutdown_watcher():
    time.sleep(15)
    while True:
        time.sleep(5)
        if not is_chrome_running():
            try:
                rpc.close()
            except Exception:
                pass
            os._exit(0)

threading.Thread(target=auto_shutdown_watcher, daemon=True).start()

class GeoFSHandler(BaseHTTPRequestHandler):
    def log_message(self, format, *args):
        pass

    def do_POST(self):
        global has_reached_cruise
        try:
            if self.path == "/update":
                content_length = int(self.headers["Content-Length"])
                body = self.rfile.read(content_length)
                data = json.loads(body.decode("utf-8"))

                settings = data.get("settings") or {}
                enabled = settings.get("enabled", True)

                if not enabled:
                    try:
                        rpc.clear()
                    except Exception:
                        pass
                    self.send_response(200)
                    self.end_headers()
                    return

                alt = data.get("altitude", 0)
                agl = data.get("agl", 0)
                speed = data.get("speed", 0)
                vspeed = data.get("vspeed", 0)
                on_ground = data.get("onGround", True)
                on_runway = data.get("onRunway", False)
                rw_name = data.get("runwayName", "")
                icao = data.get("nearestIcao", "")
                target_alt = data.get("targetAltitude", 0)
                show_stats = data.get("showLandingStats", False)
                landing_fpm = data.get("landingFpm", 0)
                landing_score = data.get("landingScore", 0)
                aircraft = data.get("aircraft", "Aircraft")
                dep = data.get("departure", "")
                dst = data.get("destination", "")

                route_pos = settings.get("route", "state")
                info_pos = settings.get("flightInfo", "details")
                plane_pos = settings.get("plane", "state")

                airport_label = icao or dep or dst

                if on_ground and show_stats:
                    has_reached_cruise = False
                    flight_info = f"Landing stats: fpm: {landing_fpm} ranking: {landing_score}/10"
                elif on_ground:
                    has_reached_cruise = False
                    if on_runway:
                        if speed >= 45:
                            flight_info = f"Takeoff ({airport_label} {rw_name})".strip() if airport_label else "Takeoff"
                        else:
                            flight_info = f"On runway ({airport_label} {rw_name})".strip() if airport_label else "On runway"
                    else:
                        if speed < 3:
                            flight_info = f"Parked at {airport_label}" if airport_label else "Parked"
                        else:
                            flight_info = f"Taxiing at {airport_label} ({speed} kts)" if airport_label else f"Taxiing ({speed} kts)"
                else:
                    at_target_alt = (target_alt > 1000 and abs(alt - target_alt) <= 100)

                    if at_target_alt or (target_alt == 0 and abs(vspeed) < 250 and alt >= 10000):
                        has_reached_cruise = True
                        flight_info = f"Cruising at {alt:,} ft ({speed} kts)"
                    elif agl <= 3500 and (has_reached_cruise or vspeed < -200):
                        target_airport = dst or icao
                        flight_info = f"Landing at {target_airport} ({agl:,} ft AGL)" if target_airport else f"Landing ({agl:,} ft AGL)"
                    elif has_reached_cruise and vspeed < -250:
                        flight_info = f"Descent through {alt:,} ft ({vspeed} fpm)"
                    else:
                        if target_alt > alt + 100:
                            flight_info = f"Climbing to {target_alt:,} ft (now {alt:,} ft)"
                        else:
                            flight_info = f"Climbing through {alt:,} ft (+{max(0, vspeed)} fpm)"

                route_text = f"{dep} ➔ {dst}" if (dep and dst) else ""
                plane_text = aircraft if aircraft else ""

                details_parts = []
                state_parts = []

                if route_text:
                    if route_pos == "details":
                        details_parts.append(route_text)
                    elif route_pos == "state":
                        state_parts.append(route_text)

                if flight_info:
                    if info_pos == "details":
                        details_parts.append(flight_info)
                    elif info_pos == "state":
                        state_parts.append(flight_info)

                if plane_text:
                    if plane_pos == "details":
                        details_parts.append(plane_text)
                    elif plane_pos == "state":
                        state_parts.append(plane_text)

                if not details_parts and not state_parts:
                    details_parts.append("Flying in GeoFS")

                rpc_kwargs = {
                    "large_image": "geofs_logo",
                    "large_text": "GeoFS Flight Simulator",
                    "start": start_time
                }
                if details_parts:
                    rpc_kwargs["details"] = " | ".join(details_parts)
                if state_parts:
                    rpc_kwargs["state"] = " | ".join(state_parts)

                rpc.update(**rpc_kwargs)
        except Exception:
            pass

        self.send_response(200)
        self.end_headers()

server = HTTPServer(("127.0.0.1", 8765), GeoFSHandler)

try:
    server.serve_forever()
except KeyboardInterrupt:
    rpc.close()
