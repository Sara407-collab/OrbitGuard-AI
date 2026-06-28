import os
import uvicorn
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from database import db
from routes import auth, weather, satellites, prediction, simulation, bike_game

# Create FastAPI instance
app = FastAPI(
    title="OrbitGuard AI API",
    description="Futuristic space weather monitoring and satellite risk analytics backend.",
    version="1.0.0"
)

# Enable CORS for frontend requests
# Allows local development on Vite (typically port 5173) and any production builds
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"], # In development, allow all origins
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Include API Routers
app.include_router(auth.router, prefix="/api")
app.include_router(weather.router, prefix="/api")
app.include_router(satellites.router, prefix="/api")
app.include_router(prediction.router, prefix="/api")
app.include_router(simulation.router, prefix="/api")
app.include_router(bike_game.router, prefix="/api")

@app.on_event("startup")
def startup_event():
    """
    Startup tasks:
    1. Seed the default logs.
    2. Check if the ML model is trained. If not, auto-train it.
    """
    print("Executing OrbitGuard AI Startup routines...")
    db.add_log("OrbitGuard AI Mission Control API started.", "INFO")
    
    # Auto-train the machine learning model if it is missing
    model_path = os.path.join(os.path.dirname(os.path.abspath(__file__)), "ml", "satellite_risk_model.pkl")
    if not os.path.exists(model_path):
        print("Model pickle file not found. Auto-training classifier...")
        try:
            from ml.train_model import train_model
            train_model()
            db.add_log("Machine Learning RandomForestClassifier trained successfully.", "INFO")
        except Exception as e:
            print(f"Error training model: {e}")
            db.add_log(f"Failed to auto-train ML model: {e}. Running in Rule-Based mode.", "WARNING")
    else:
        print("Pre-trained Random Forest model found. Ready for inference.")

@app.get("/")
def read_root():
    return {
        "status": "online",
        "system": "OrbitGuard AI Mission Control",
        "description": "Welcome to space intelligence API."
    }

if __name__ == "__main__":
    uvicorn.run("main:app", host="0.0.0.0", port=8000, reload=True)
