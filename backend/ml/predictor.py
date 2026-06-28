import os
import pickle
import numpy as np

# Map orbit strings to numerical codes
ORBIT_MAP = {
    'LEO': 0, # Low Earth Orbit
    'MEO': 1, # Medium Earth Orbit
    'GEO': 2  # Geostationary Orbit
}

RISK_LEVEL_MAP = {
    0: 'Nominal',
    1: 'Moderate',
    2: 'High',
    3: 'Critical'
}

class SatelliteRiskPredictor:
    def __init__(self):
        self.model_path = os.path.join(os.path.dirname(os.path.abspath(__file__)), "satellite_risk_model.pkl")
        self.model = None
        self._load_model()
        
    def _load_model(self):
        if os.path.exists(self.model_path):
            try:
                with open(self.model_path, 'rb') as f:
                    self.model = pickle.load(f)
                print("ML Model loaded successfully.")
            except Exception as e:
                print(f"Error loading ML Model: {e}. Falling back to rule-based logic.")
        else:
            print("Model file not found. Run train_model.py first. Running in Rule-Based mode.")

    def predict(self, kp_index: float, solar_wind_speed: float, solar_wind_density: float, flare_class_str: str, orbit_str: str):
        # Convert flare class string to numerical value
        # e.g., 'X2.3' -> 4, 'M4.1' -> 3, 'C1.2' -> 2, 'B9' -> 1, 'None' -> 0
        flare_class = 0
        if flare_class_str and flare_class_str != 'None':
            first_char = flare_class_str[0].upper()
            if first_char == 'X':
                flare_class = 4
            elif first_char == 'M':
                flare_class = 3
            elif first_char == 'C':
                flare_class = 2
            elif first_char == 'B':
                flare_class = 1
                
        orbit_type = ORBIT_MAP.get(orbit_str.upper(), 0)
        
        # If ML model is loaded, predict using Random Forest
        if self.model:
            import pandas as pd
            features_df = pd.DataFrame([{
                'kp_index': kp_index,
                'solar_wind_speed': solar_wind_speed,
                'solar_wind_density': solar_wind_density,
                'flare_class': flare_class,
                'orbit_type': orbit_type
            }])
            risk_class_idx = int(self.model.predict(features_df)[0])
            probabilities = self.model.predict_proba(features_df)[0]
            confidence = float(probabilities[risk_class_idx] * 100)
            
            # Formatting probability breakdown for dashboard details
            probs_dict = {
                'Nominal': float(probabilities[0] * 100),
                'Moderate': float(probabilities[1] * 100),
                'High': float(probabilities[2] * 100),
                'Critical': float(probabilities[3] * 100)
            }
        else:
            # High-fidelity rule-based fallback calculation (for viva explanation and zero-setup startup)
            base_score = (
                (kp_index * 1.5) + 
                ((solar_wind_speed - 300) / 150) + 
                (solar_wind_density / 10) + 
                (flare_class * 2.0) +
                (orbit_type * 1.2)
            )
            # Clip score between 0 and 35
            score = max(0, min(35, base_score))
            
            if score < 10.0:
                risk_class_idx = 0
                confidence = 100 - (score * 5)
            elif score < 17.0:
                risk_class_idx = 1
                confidence = 65 + (score - 10) * 4
            elif score < 24.0:
                risk_class_idx = 2
                confidence = 70 + (score - 17) * 3
            else:
                risk_class_idx = 3
                confidence = 75 + (score - 24) * 2
                
            confidence = max(50.0, min(99.0, confidence))
            
            # Create synthetic breakdown
            probs_dict = {
                'Nominal': 70.0 if risk_class_idx == 0 else 10.0,
                'Moderate': 70.0 if risk_class_idx == 1 else 15.0,
                'High': 70.0 if risk_class_idx == 2 else 10.0,
                'Critical': 70.0 if risk_class_idx == 3 else 5.0
            }
            # Normalize to sum to 100
            sum_probs = sum(probs_dict.values())
            probs_dict = {k: (v / sum_probs) * 100 for k, v in probs_dict.items()}
            
        risk_label = RISK_LEVEL_MAP[risk_class_idx]
        
        # Generate custom action items / recommendations based on threat level and orbit
        recommendations = self._generate_recommendations(risk_label, orbit_str)
        
        return {
            'risk_level': risk_label,
            'confidence': round(confidence, 1),
            'probability_breakdown': {k: round(v, 1) for k, v in probs_dict.items()},
            'recommendations': recommendations
        }

    def _generate_recommendations(self, risk_label: str, orbit_str: str):
        recommendations = []
        if risk_label == 'Nominal':
            recommendations.append("All satellite subsystems operating within normal thermal and voltage limits.")
            recommendations.append("Continue routine orbital telemetry logs.")
        elif risk_label == 'Moderate':
            recommendations.append("Increase telemetry sampling rate to 1 Hz.")
            recommendations.append("Monitor solar panel voltage levels for electrostatic discharge.")
            if orbit_str == 'GEO':
                recommendations.append("GEO Satellites: Verify attitude control reaction wheels for magnetic torque issues.")
        elif risk_label == 'High':
            recommendations.append("ACTION REQUIRED: Switch non-critical payloads to standby mode.")
            recommendations.append("Orient solar panels parallel to particle flow to reduce charging cross-section.")
            recommendations.append("Pre-emptively reroute payload data streams through ground stations with clear line-of-sight.")
            if orbit_str == 'LEO':
                recommendations.append("LEO Satellites: Expect atmospheric drag expansion. Prep thrusters for altitude correction.")
        elif risk_label == 'Critical':
            recommendations.append("IMMEDIATE EMERGENCY: Transition satellite into Safe Hold Mode (SHM).")
            recommendations.append("Power down high-voltage amplifiers and sensitive optical star trackers.")
            recommendations.append("Deploy magnetic torque rods to stabilize attitude anomalies induced by geomagnetic storm.")
            if orbit_str == 'GEO':
                recommendations.append("GEO/MEO Satellites: Extreme radiation exposure risk. Lock memory chips to prevent Single Event Upsets (SEU).")
                
        return recommendations
