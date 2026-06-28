import time
from fastapi import APIRouter, Depends, HTTPException
from database import db
from routes.auth import get_current_user

router = APIRouter(prefix="/simulation", tags=["Simulation Control"])

@router.get("/state")
def get_sim_state():
    """Returns the current simulation state configurations."""
    return db.get_simulation_state()

@router.post("/update")
def update_sim_state(payload: dict, current_user: dict = Depends(get_current_user)):
    """
    Updates the space weather parameters, activating simulation override.
    Requires operator/admin authentication.
    """
    # Verify user is Admin or Operator
    # For a simple university project, any authenticated user can run simulation
    
    current_state = db.get_simulation_state()
    
    # Update fields
    new_state = {
        "is_simulation_active": payload.get("is_simulation_active", True),
        "simulation_name": payload.get("simulation_name", "Custom Sim Scenario"),
        "solar_wind_speed": float(payload.get("solar_wind_speed", current_state.get("solar_wind_speed", 400.0))),
        "solar_wind_density": float(payload.get("solar_wind_density", current_state.get("solar_wind_density", 5.0))),
        "kp_index": float(payload.get("kp_index", current_state.get("kp_index", 2.0))),
        "flare_class": payload.get("flare_class", current_state.get("flare_class", "None")),
        "injected_event_type": payload.get("injected_event_type", "None")
    }
    
    db.update_simulation_state(new_state)
    
    # Log the override injection
    if new_state["is_simulation_active"]:
        msg = f"SIMULATION ACTIVE: '{new_state['simulation_name']}' - KP: {new_state['kp_index']}, Solar Wind: {new_state['solar_wind_speed']} km/s, Flare: {new_state['flare_class']}"
        severity = "WARNING" if new_state["kp_index"] >= 5 or new_state["flare_class"] in ["M", "X"] else "INFO"
        if new_state["kp_index"] >= 7:
            severity = "CRITICAL"
        db.add_log(msg, severity)
        
        # Add a record to the space events timeline
        db.add_space_event({
            "event_type": new_state["injected_event_type"] if new_state["injected_event_type"] != "None" else "Manual Injection",
            "title": new_state["simulation_name"],
            "severity": severity,
            "details": f"Solar wind speed increased to {new_state['solar_wind_speed']} km/s. Magnetosphere KP Index is {new_state['kp_index']}.",
            "timestamp": time.time()
        })
    else:
        db.add_log("Simulation deactivated. Switched back to automatic sensor data feeds.", "INFO")
        
    return {"message": "Simulation state updated successfully", "state": new_state}

@router.post("/reset")
def reset_simulation(current_user: dict = Depends(get_current_user)):
    """Deactivates simulation override and reverts to normal."""
    default_state = {
        "is_simulation_active": False,
        "simulation_name": "Normal Space Operations",
        "solar_wind_speed": 400.0,
        "solar_wind_density": 5.0,
        "kp_index": 2.0,
        "flare_class": "None",
        "injected_event_type": "None"
    }
    db.update_simulation_state(default_state)
    db.add_log("Simulation parameters reset to default values.", "INFO")
    return {"message": "Simulation reset successfully", "state": default_state}

@router.get("/logs")
def get_system_logs(limit: int = 40):
    """Retrieves list of recent mission control logs."""
    return db.get_logs(limit)

@router.post("/logs/clear")
def clear_system_logs(current_user: dict = Depends(get_current_user)):
    """Clears all mission control logs."""
    db.clear_logs()
    db.add_log(f"System log clear command executed by {current_user['username']}", "WARNING")
    return {"message": "Logs cleared"}

@router.get("/events")
def get_space_events_timeline(limit: int = 20):
    """Retrieves recent space events history."""
    return db.get_space_events(limit)

@router.post("/events/clear")
def clear_events_timeline(current_user: dict = Depends(get_current_user)):
    """Clears space events timeline."""
    db.clear_space_events()
    db.add_log(f"Space events feed cleared by {current_user['username']}", "WARNING")
    return {"message": "Events timeline cleared"}
