from fastapi import APIRouter, HTTPException, Depends, status
from pydantic import BaseModel
from typing import List, Dict, Optional
from database import db
from routes.auth import get_current_user

router = APIRouter(prefix="/bike-game", tags=["Bike Game"])

# Upgrade prices based on target level (2, 3, 4, 5)
UPGRADE_COSTS = {
    2: 500,
    3: 1000,
    4: 1800,
    5: 3000
}

# Bike purchase costs
BIKE_COSTS = {
    "sportbike": 0,
    "dirtbike": 1500,
    "cruiser": 2500,
    "chopper": 4000,
    "hoverbike": 7500
}

class UpgradeRequest(BaseModel):
    upgrade_type: str # "engine", "brakes", "suspension", "nitro"

class CustomizeRequest(BaseModel):
    body_color: str
    paint_style: str # "metallic", "matte", "chrome", "glow"
    rims_color: str
    underglow_color: str
    underglow_enabled: bool
    outfit: str # "racing", "cyber", "dirt"
    exhaust: str # "stock", "racing"

class UnlockRequest(BaseModel):
    bike_id: str

class SelectRequest(BaseModel):
    bike_id: str

class ScoreSubmitRequest(BaseModel):
    mode: str # "time_trial" or "stunt_championship"
    track: str # "city", "forest", "desert", "snow", "cyberpunk", "space"
    score: float # seconds for time trial, points for stunts

@router.get("/profile")
def get_profile(current_user: dict = Depends(get_current_user)):
    username = current_user["username"]
    profile = db.get_bike_profile(username)
    return profile

@router.post("/profile/upgrade")
def upgrade_bike(req: UpgradeRequest, current_user: dict = Depends(get_current_user)):
    username = current_user["username"]
    profile = db.get_bike_profile(username)
    
    upgrade_type = req.upgrade_type.lower()
    if upgrade_type not in ["engine", "brakes", "suspension", "nitro"]:
        raise HTTPException(status_code=400, detail="Invalid upgrade type. Choose engine, brakes, suspension, or nitro.")
        
    current_level = profile["upgrades"].get(upgrade_type, 1)
    if current_level >= 5:
        raise HTTPException(status_code=400, detail="Upgrade already at maximum level (5).")
        
    next_level = current_level + 1
    cost = UPGRADE_COSTS[next_level]
    
    if profile["coins"] < cost:
        raise HTTPException(
            status_code=400, 
            detail=f"Not enough coins. Need {cost} coins, but you only have {profile['coins']}."
        )
        
    # Deduct coins and apply upgrade
    profile["coins"] -= cost
    profile["upgrades"][upgrade_type] = next_level
    
    # Add small XP reward for upgrading
    profile["xp"] += 50
    
    updated_profile = db.update_bike_profile(username, profile)
    db.add_log(f"User {username} upgraded {upgrade_type} to level {next_level}.", "INFO")
    
    return updated_profile

@router.post("/profile/customize")
def customize_bike(req: CustomizeRequest, current_user: dict = Depends(get_current_user)):
    username = current_user["username"]
    profile = db.get_bike_profile(username)
    
    profile["customization"] = {
        "body_color": req.body_color,
        "paint_style": req.paint_style,
        "rims_color": req.rims_color,
        "underglow_color": req.underglow_color,
        "underglow_enabled": req.underglow_enabled,
        "outfit": req.outfit,
        "exhaust": req.exhaust
    }
    
    updated_profile = db.update_bike_profile(username, profile)
    return updated_profile

@router.post("/profile/unlock")
def unlock_bike(req: UnlockRequest, current_user: dict = Depends(get_current_user)):
    username = current_user["username"]
    profile = db.get_bike_profile(username)
    
    bike_id = req.bike_id.lower()
    if bike_id not in BIKE_COSTS:
        raise HTTPException(status_code=400, detail="Invalid bike ID.")
        
    if bike_id in profile["unlocked_bikes"]:
        raise HTTPException(status_code=400, detail="Bike is already unlocked.")
        
    cost = BIKE_COSTS[bike_id]
    if profile["coins"] < cost:
        raise HTTPException(
            status_code=400, 
            detail=f"Not enough coins to unlock {bike_id}. Need {cost} coins, you have {profile['coins']}."
        )
        
    # Deduct coins and unlock
    profile["coins"] -= cost
    profile["unlocked_bikes"].append(bike_id)
    profile["xp"] += 150 # XP boost for collecting bikes
    
    updated_profile = db.update_bike_profile(username, profile)
    db.add_log(f"User {username} unlocked bike: {bike_id}.", "INFO")
    
    return updated_profile

@router.post("/profile/select")
def select_bike(req: SelectRequest, current_user: dict = Depends(get_current_user)):
    username = current_user["username"]
    profile = db.get_bike_profile(username)
    
    bike_id = req.bike_id.lower()
    if bike_id not in profile["unlocked_bikes"]:
        raise HTTPException(status_code=400, detail="Bike is locked. Unlock it first.")
        
    profile["selected_bike"] = bike_id
    updated_profile = db.update_bike_profile(username, profile)
    return updated_profile

@router.get("/leaderboard")
def get_leaderboard(mode: str, track: str):
    if mode not in ["time_trial", "stunt_championship"]:
        raise HTTPException(status_code=400, detail="Invalid leaderboard mode.")
    return db.get_leaderboard(mode, track)

@router.post("/leaderboard/submit")
def submit_score(req: ScoreSubmitRequest, current_user: dict = Depends(get_current_user)):
    username = current_user["username"]
    
    # 1. Submit the score to leaderboard database
    entry = db.submit_score(username, req.mode, req.track, req.score)
    
    # 2. Reward user with coins and XP based on performance
    profile = db.get_bike_profile(username)
    
    coins_earned = 0
    xp_earned = 0
    
    if req.mode == "time_trial":
        # Under 60s gets massive rewards, scales inversely
        coins_earned = max(100, int(6000 / max(1.0, req.score)))
        xp_earned = 200
    elif req.mode == "stunt_championship":
        # Stunt points directly map to currency/xp scales
        coins_earned = max(50, int(req.score / 5))
        xp_earned = max(50, int(req.score / 2.5))
        
    # Scale rewards slightly with their current upgrade levels or just add directly
    profile["coins"] += coins_earned
    profile["xp"] += xp_earned
    
    db.update_bike_profile(username, profile)
    db.add_log(f"User {username} completed {req.track} in {req.mode}. Earned {coins_earned} coins and {xp_earned} XP.", "INFO")
    
    return {
        "leaderboard_entry": entry,
        "rewards": {
            "coins": coins_earned,
            "xp": xp_earned
        },
        "updated_profile": {
            "coins": profile["coins"],
            "xp": profile["xp"]
        }
    }
