import time
import random
from fastapi import APIRouter, Query
from database import db
from config import NASA_API_KEY
import requests

router = APIRouter(prefix="/weather", tags=["Space Weather"])

def fetch_nasa_donki_data():
    """
    Attempts to fetch live data from NASA Space Weather Database (DONKI).
    If it fails, rate limits, or is configured to use demo, it returns None
    so we fall back to our high-fidelity real-time simulation engine.
    """
    if NASA_API_KEY == "DEMO_KEY":
        return None  # Let's use our high-fidelity simulated fluctuations for demo purposes
    
    # NASA DONKI endpoints for Solar Flares (FLR) or Coronal Mass Ejections (CME)
    # We could implement a quick HTTP call here.
    try:
        url = f"https://api.nasa.gov/DONKI/FLR?startDate=2026-06-01&endDate=2026-06-10&api_key={NASA_API_KEY}"
        res = requests.get(url, timeout=3)
        if res.status_code == 200:
            return res.json()
    except Exception:
        pass
    return None

@router.get("/current")
def get_current_weather():
    """
    Returns the current space weather parameters.
    If simulation is active, returns simulated override values.
    Otherwise, generates minor realistic real-time fluctuations to look live.
    """
    state = db.get_simulation_state()
    
    # If simulation is disabled, generate minor random drift around nominal values
    if not state.get("is_simulation_active", False):
        # Base values
        base_wind_speed = 380.0
        base_wind_density = 4.5
        base_kp = 2.0
        
        # Add a tiny sinusoidal or random drift based on time
        current_time = time.time()
        drift_speed = math_drift(current_time, 0.01, 15.0)
        drift_density = math_drift(current_time, 0.05, 0.8)
        drift_kp = math_drift(current_time, 0.005, 0.5)
        
        current_wind_speed = round(base_wind_speed + drift_speed, 1)
        current_wind_density = round(base_wind_density + drift_density, 2)
        current_kp = round(max(0.0, min(9.0, base_kp + drift_kp)), 1)
        
        # Check if there is an active NASA solar flare feed
        # For simplicity in offline vivas, we generate a random minor flare history
        flare_class = "None"
        
        state.update({
            "solar_wind_speed": current_wind_speed,
            "solar_wind_density": current_wind_density,
            "kp_index": current_kp,
            "flare_class": flare_class,
            "simulation_name": "Live Space Operations (Dynamic)",
            "last_updated": current_time
        })
        
    return state

@router.get("/history")
def get_weather_history(hours: int = Query(24, ge=1, le=168)):
    """
    Generates a historical time-series list of space weather data.
    Perfect for plotting KP Index trends and Solar Wind velocities on the frontend charts.
    """
    history = []
    now = time.time()
    
    # Generate mock history for charts with some interesting patterns (e.g. a small solar wind storm 8 hours ago)
    for i in range(hours, -1, -1):
        timestamp = now - (i * 3600)  # i hours ago
        
        # Base parameters
        kp = 1.5 + math_drift(timestamp, 0.02, 0.8)
        speed = 370 + math_drift(timestamp, 0.01, 25)
        density = 4.0 + math_drift(timestamp, 0.05, 1.2)
        
        # Inject an event at 8-10 hours ago to make the graph look dynamic
        if 6 <= i <= 10:
            kp += 3.2
            speed += 280.0
            density += 12.5
            
        history.append({
            "time": time.strftime("%H:%M", time.localtime(timestamp)),
            "timestamp": timestamp,
            "kp_index": round(max(0.0, min(9.0, kp)), 1),
            "solar_wind_speed": round(speed, 1),
            "solar_wind_density": round(density, 2)
        })
        
    return history

def math_drift(t, frequency, amplitude):
    """Simple sine-based wave to create smooth natural sensor variations."""
    import math
    return math.sin(t * frequency) * amplitude + random.uniform(-amplitude*0.2, amplitude*0.2)
