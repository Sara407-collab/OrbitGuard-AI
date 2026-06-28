from fastapi import APIRouter
from pydantic import BaseModel, Field
from ml.predictor import SatelliteRiskPredictor

router = APIRouter(prefix="/prediction", tags=["AI Risk Prediction"])

# Initialize ML Predictor
predictor = SatelliteRiskPredictor()

class RiskQuery(BaseModel):
    kp_index: float = Field(..., ge=0.0, le=9.0, description="Geomagnetic KP Index (0 to 9)")
    solar_wind_speed: float = Field(..., ge=100.0, le=2000.0, description="Solar wind speed in km/s")
    solar_wind_density: float = Field(..., ge=0.0, le=100.0, description="Solar wind density in p/cm3")
    flare_class: str = Field(..., description="Flare class intensity (None, B, C, M, X)")
    orbit: str = Field(..., description="Target orbit region (LEO, MEO, GEO)")

@router.post("/analyze")
def analyze_custom_risk(query: RiskQuery):
    """
    Takes arbitrary space weather and orbital features and returns the
    scikit-learn Random Forest model's classified risk assessment.
    """
    prediction = predictor.predict(
        kp_index=query.kp_index,
        solar_wind_speed=query.solar_wind_speed,
        solar_wind_density=query.solar_wind_density,
        flare_class_str=query.flare_class,
        orbit_str=query.orbit
    )
    
    return {
        "inputs": query,
        "analysis": prediction
    }
