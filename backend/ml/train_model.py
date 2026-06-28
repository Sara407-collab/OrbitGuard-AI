import os
import pickle
import numpy as np
import pandas as pd
from sklearn.model_selection import train_test_split
from sklearn.ensemble import RandomForestClassifier
from sklearn.metrics import classification_report

def generate_synthetic_data(num_samples=1500):
    """
    Generates a synthetic dataset for training the satellite risk model.
    Features:
    - kp_index: 0.0 to 9.0 (Geomagnetic activity scale)
    - solar_wind_speed: 300 to 1200 km/s (Speed of solar particles)
    - solar_wind_density: 1.0 to 50.0 p/cm3 (Density of solar wind)
    - flare_class: 0 to 4 (0=None, 1=B, 2=C, 3=M, 4=X)
    - orbit_type: 0 to 2 (0=LEO, 1=MEO, 2=GEO)
    
    Target:
    - risk_level: 0=Nominal, 1=Moderate, 2=High, 3=Critical
    """
    np.random.seed(42)
    
    kp_index = np.random.uniform(0.0, 9.0, num_samples)
    solar_wind_speed = np.random.uniform(300, 1200, num_samples)
    solar_wind_density = np.random.uniform(1.0, 50.0, num_samples)
    flare_class = np.random.randint(0, 5, num_samples) # 0 to 4
    orbit_type = np.random.randint(0, 3, num_samples) # LEO, MEO, GEO
    
    # Calculate synthetic risk score based on physical relations
    # Higher KP index, higher wind speed, X-class flares, and higher orbits (less atmosphere shielding)
    base_score = (
        (kp_index * 1.5) + 
        ((solar_wind_speed - 300) / 150) + 
        (solar_wind_density / 10) + 
        (flare_class * 2.0) +
        (orbit_type * 1.2)
    )
    
    # Add some random noise
    noise = np.random.normal(0, 1.5, num_samples)
    total_score = base_score + noise
    
    # Map to risk classes
    # Min possible score is ~0, max is around 9*1.5 + 6 + 5 + 8 + 2.4 = ~35
    risk_level = []
    for score in total_score:
        if score < 10.0:
            risk_level.append(0)  # Nominal
        elif score < 17.0:
            risk_level.append(1)  # Moderate
        elif score < 24.0:
            risk_level.append(2)  # High
        else:
            risk_level.append(3)  # Critical
            
    df = pd.DataFrame({
        'kp_index': kp_index,
        'solar_wind_speed': solar_wind_speed,
        'solar_wind_density': solar_wind_density,
        'flare_class': flare_class,
        'orbit_type': orbit_type,
        'risk_level': risk_level
    })
    
    return df

def train_model():
    print("Generating synthetic satellite risk dataset...")
    df = generate_synthetic_data()
    
    X = df[['kp_index', 'solar_wind_speed', 'solar_wind_density', 'flare_class', 'orbit_type']]
    y = df['risk_level']
    
    X_train, X_test, y_train, y_test = train_test_split(X, y, test_size=0.2, random_state=42, stratify=y)
    
    print("Training Random Forest Classifier model...")
    # Clean, simple Random Forest hyperparams, perfect for viva demonstration
    model = RandomForestClassifier(n_estimators=100, max_depth=6, random_state=42)
    model.fit(X_train, y_train)
    
    # Evaluate
    y_pred = model.predict(X_test)
    print("\nModel Evaluation Results:")
    print(classification_report(y_test, y_pred, target_names=['Nominal', 'Moderate', 'High', 'Critical']))
    
    # Ensure save directory exists
    os.makedirs(os.path.dirname(os.path.abspath(__file__)), exist_ok=True)
    model_path = os.path.join(os.path.dirname(os.path.abspath(__file__)), "satellite_risk_model.pkl")
    
    with open(model_path, 'wb') as f:
        pickle.dump(model, f)
        
    print(f"Model saved successfully to: {model_path}\n")

if __name__ == "__main__":
    train_model()
