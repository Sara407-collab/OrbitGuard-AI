from fastapi import APIRouter, HTTPException, Depends
from database import db
from ml.predictor import SatelliteRiskPredictor
from routes.weather import get_current_weather
from routes.auth import get_current_user

router = APIRouter(prefix="/satellites", tags=["Satellites"])

# Initialize ML Predictor
predictor = SatelliteRiskPredictor()

@router.get("")
def get_satellites_with_predictions():
    """
    Retrieves all satellites and computes their real-time risk status 
    using the scikit-learn Random Forest model based on current space weather.
    """
    # Get all satellites from database
    satellites = db.get_satellites()
    
    # Get current space weather parameters
    weather = get_current_weather()
    kp_index = weather.get("kp_index", 2.0)
    solar_wind_speed = weather.get("solar_wind_speed", 400.0)
    solar_wind_density = weather.get("solar_wind_density", 5.0)
    flare_class = weather.get("flare_class", "None")
    
    analyzed_satellites = []
    
    for sat in satellites:
        # Run ML model on each satellite depending on its orbit type
        prediction = predictor.predict(
            kp_index=kp_index,
            solar_wind_speed=solar_wind_speed,
            solar_wind_density=solar_wind_density,
            flare_class_str=flare_class,
            orbit_str=sat.get("orbit", "LEO")
        )
        
        # Merge satellite details with AI analysis
        analyzed_sat = sat.copy()
        
        # Override status if it was manually set to Degraded/Critical, otherwise use prediction
        # (Allows operators to simulate manual hardware overrides)
        predicted_risk = prediction["risk_level"]
        
        # If satellite status is normal, match it with the prediction
        # If predicted risk is High/Critical, the satellite status degrades
        status_map = {
            'Nominal': 'Active',
            'Moderate': 'Active',
            'High': 'Degraded',
            'Critical': 'Critical'
        }
        
        if sat.get("status") == "Active":
            analyzed_sat["status"] = status_map.get(predicted_risk, "Active")
        
        analyzed_sat["risk_analysis"] = {
            "risk_level": predicted_risk,
            "confidence": prediction["confidence"],
            "probability_breakdown": prediction["probability_breakdown"],
            "recommendations": prediction["recommendations"]
        }
        
        analyzed_satellites.append(analyzed_sat)
        
    return analyzed_satellites

@router.post("/{sat_id}/status")
def update_satellite_status(sat_id: str, payload: dict, current_user: dict = Depends(get_current_user)):
    """
    Enables an operator to override a satellite status (e.g., transition to Safe Mode).
    Requires active user session.
    """
    status = payload.get("status")
    if status not in ["Active", "Safe Mode", "Degraded", "Critical"]:
        raise HTTPException(status_code=400, detail="Invalid satellite status")
        
    satellites = db.get_satellites()
    found = False
    for sat in satellites:
        if sat["satellite_id"] == sat_id:
            found = True
            break
            
    if not found:
        raise HTTPException(status_code=404, detail="Satellite not found")
        
    db.update_satellite_status(sat_id, status)
    db.add_log(f"Satellite {sat_id} status manually changed to '{status}' by {current_user['username']}", "WARNING")
    
    return {"message": f"Satellite {sat_id} status updated to {status}"}

@router.post("/reset")
def reset_all_satellites(current_user: dict = Depends(get_current_user)):
    """
    Resets all satellite statuses back to Active.
    """
    db.reset_satellites()
    db.add_log(f"All satellites reset to default Active status by {current_user['username']}", "INFO")
    return {"message": "All satellites reset successfully"}
