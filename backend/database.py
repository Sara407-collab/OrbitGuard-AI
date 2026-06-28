import os
import json
import time
from pymongo import MongoClient
from pymongo.errors import ConnectionFailure, ServerSelectionTimeoutError

# Path to local JSON fallback database files
DATA_DIR = os.path.join(os.path.dirname(os.path.abspath(__file__)), "data")
os.makedirs(DATA_DIR, exist_ok=True)

LOCAL_USERS_FILE = os.path.join(DATA_DIR, "local_users.json")
LOCAL_SATELLITES_FILE = os.path.join(DATA_DIR, "local_satellites.json")
LOCAL_EVENTS_FILE = os.path.join(DATA_DIR, "local_events.json")
LOCAL_SIMULATION_FILE = os.path.join(DATA_DIR, "local_simulation.json")
LOCAL_LOGS_FILE = os.path.join(DATA_DIR, "local_logs.json")
LOCAL_BIKE_PROFILES_FILE = os.path.join(DATA_DIR, "local_bike_profiles.json")
LOCAL_LEADERBOARDS_FILE = os.path.join(DATA_DIR, "local_leaderboards.json")

class Database:
    def __init__(self):
        # Read Mongo URI from env or default
        mongo_uri = os.environ.get("MONGODB_URI", "mongodb://localhost:27017")
        self.use_mongo = False
        self.mongo_client = None
        self.db = None
        
        # Seed values
        self.default_satellites_path = os.path.join(DATA_DIR, "default_satellites.json")
        
        # Attempt connection to MongoDB
        try:
            print(f"Attempting to connect to MongoDB at {mongo_uri}...")
            # Set a low timeout (3 seconds) so it doesn't freeze the backend startup
            self.mongo_client = MongoClient(mongo_uri, serverSelectionTimeoutMS=3000)
            # Trigger connection call to check if MongoDB is alive
            self.mongo_client.admin.command('ping')
            self.db = self.mongo_client['orbitguard']
            self.use_mongo = True
            print("Successfully connected to MongoDB!")
            self._seed_if_empty()
        except (ConnectionFailure, ServerSelectionTimeoutError, Exception) as e:
            print(f"MongoDB connection failed: {e}")
            print("ALERT: MongoDB is offline. Falling back to local JSON database storage.")
            self.use_mongo = False
            self._init_local_json_files()

    # Seed Database if empty
    def _seed_if_empty(self):
        if self.use_mongo:
            if self.db['satellites'].count_documents({}) == 0:
                print("Seeding MongoDB with default satellites...")
                try:
                    with open(self.default_satellites_path, 'r') as f:
                        sats = json.load(f)
                    self.db['satellites'].insert_many(sats)
                except Exception as e:
                    print(f"Error seeding MongoDB: {e}")
            
            # Seed default simulation state if not present
            if self.db['simulation_state'].count_documents({}) == 0:
                self.db['simulation_state'].insert_one(self._get_default_simulation_state())
        else:
            # Check local json
            if not os.path.exists(LOCAL_SATELLITES_FILE) or os.path.getsize(LOCAL_SATELLITES_FILE) == 0:
                print("Seeding local JSON database with default satellites...")
                try:
                    with open(self.default_satellites_path, 'r') as f:
                        sats = json.load(f)
                    self._write_json(LOCAL_SATELLITES_FILE, sats)
                except Exception as e:
                    print(f"Error seeding local JSON database: {e}")

    def _init_local_json_files(self):
        """Initializes empty JSON files if they do not exist."""
        for file_path, default_val in [
            (LOCAL_USERS_FILE, []),
            (LOCAL_SATELLITES_FILE, []),
            (LOCAL_EVENTS_FILE, []),
            (LOCAL_LOGS_FILE, []),
            (LOCAL_SIMULATION_FILE, self._get_default_simulation_state()),
            (LOCAL_BIKE_PROFILES_FILE, []),
            (LOCAL_LEADERBOARDS_FILE, [])
        ]:
            if not os.path.exists(file_path) or os.path.getsize(file_path) == 0:
                self._write_json(file_path, default_val)
        self._seed_if_empty()

    def _get_default_simulation_state(self):
        return {
            "is_simulation_active": False,
            "simulation_name": "Normal Space Operations",
            "solar_wind_speed": 400.0,
            "solar_wind_density": 5.0,
            "kp_index": 2.0,
            "flare_class": "None",
            "injected_event_type": "None",
            "last_updated": time.time()
        }

    # JSON Helper Methods
    def _read_json(self, file_path):
        try:
            with open(file_path, 'r') as f:
                return json.load(f)
        except Exception:
            return []

    def _write_json(self, file_path, data):
        try:
            with open(file_path, 'w') as f:
                json.dump(data, f, indent=2)
        except Exception as e:
            print(f"Error writing to JSON file {file_path}: {e}")

    # ==================== DATA LAYER METHODS ====================

    # --- USERS ---
    def get_user_by_username(self, username: str):
        if self.use_mongo:
            return self.db['users'].find_one({"username": username})
        else:
            users = self._read_json(LOCAL_USERS_FILE)
            for u in users:
                if u['username'] == username:
                    return u
            return None

    def create_user(self, user_dict: dict):
        if self.use_mongo:
            self.db['users'].insert_one(user_dict)
            return user_dict
        else:
            users = self._read_json(LOCAL_USERS_FILE)
            users.append(user_dict)
            self._write_json(LOCAL_USERS_FILE, users)
            return user_dict

    # --- SATELLITES ---
    def get_satellites(self):
        if self.use_mongo:
            sats = list(self.db['satellites'].find({}, {"_id": 0}))
            return sats
        else:
            return self._read_json(LOCAL_SATELLITES_FILE)

    def update_satellite_status(self, sat_id: str, status: str):
        if self.use_mongo:
            self.db['satellites'].update_one({"satellite_id": sat_id}, {"$set": {"status": status}})
        else:
            sats = self._read_json(LOCAL_SATELLITES_FILE)
            for sat in sats:
                if sat['satellite_id'] == sat_id:
                    sat['status'] = status
                    break
            self._write_json(LOCAL_SATELLITES_FILE, sats)

    def reset_satellites(self):
        """Resets all satellites to 'Active' status."""
        if self.use_mongo:
            self.db['satellites'].update_many({}, {"$set": {"status": "Active"}})
        else:
            sats = self._read_json(LOCAL_SATELLITES_FILE)
            for sat in sats:
                sat['status'] = 'Active'
            self._write_json(LOCAL_SATELLITES_FILE, sats)

    # --- SPACE EVENTS ---
    def get_space_events(self, limit=30):
        if self.use_mongo:
            events = list(self.db['space_events'].find({}, {"_id": 0}).sort("timestamp", -1).limit(limit))
            return events
        else:
            events = self._read_json(LOCAL_EVENTS_FILE)
            # Sort by timestamp descending
            events.sort(key=lambda x: x.get('timestamp', 0), reverse=True)
            return events[:limit]

    def add_space_event(self, event_dict: dict):
        if 'timestamp' not in event_dict:
            event_dict['timestamp'] = time.time()
        
        if self.use_mongo:
            self.db['space_events'].insert_one(event_dict)
            # Remove _id from dict if present to return safely
            if '_id' in event_dict:
                del event_dict['_id']
            return event_dict
        else:
            events = self._read_json(LOCAL_EVENTS_FILE)
            events.append(event_dict)
            self._write_json(LOCAL_EVENTS_FILE, events)
            return event_dict

    def clear_space_events(self):
        if self.use_mongo:
            self.db['space_events'].delete_many({})
        else:
            self._write_json(LOCAL_EVENTS_FILE, [])

    # --- SIMULATION STATE ---
    def get_simulation_state(self):
        if self.use_mongo:
            state = self.db['simulation_state'].find_one({}, {"_id": 0})
            if not state:
                # Fallback if somehow deleted
                state = self._get_default_simulation_state()
                self.db['simulation_state'].insert_one(state)
            return state
        else:
            return self._read_json(LOCAL_SIMULATION_FILE)

    def update_simulation_state(self, state_dict: dict):
        state_dict['last_updated'] = time.time()
        if self.use_mongo:
            self.db['simulation_state'].update_one({}, {"$set": state_dict}, upsert=True)
        else:
            self._write_json(LOCAL_SIMULATION_FILE, state_dict)
        return state_dict

    # --- MISSION LOGS ---
    def get_logs(self, limit=50):
        if self.use_mongo:
            logs = list(self.db['logs'].find({}, {"_id": 0}).sort("timestamp", -1).limit(limit))
            return logs
        else:
            logs = self._read_json(LOCAL_LOGS_FILE)
            logs.sort(key=lambda x: x.get('timestamp', 0), reverse=True)
            return logs[:limit]

    def add_log(self, message: str, severity: str = "INFO"):
        log_entry = {
            "timestamp": time.time(),
            "message": message,
            "severity": severity
        }
        if self.use_mongo:
            self.db['logs'].insert_one(log_entry)
        else:
            logs = self._read_json(LOCAL_LOGS_FILE)
            logs.append(log_entry)
            self._write_json(LOCAL_LOGS_FILE, logs)
        return log_entry

    def clear_logs(self):
        if self.use_mongo:
            self.db['logs'].delete_many({})
        else:
            self._write_json(LOCAL_LOGS_FILE, [])

    # --- BIKE GAME PROGRESS & CUSTOMIZATION ---
    def _get_default_bike_profile(self, username: str):
        return {
            "username": username,
            "coins": 2500,  # Startup bonus to buy their first upgrade/bike
            "xp": 0,
            "selected_bike": "sportbike",
            "unlocked_bikes": ["sportbike"],
            "upgrades": {
                "engine": 1,
                "brakes": 1,
                "suspension": 1,
                "nitro": 1
            },
            "customization": {
                "body_color": "#ff0055",
                "paint_style": "metallic",
                "rims_color": "#ffffff",
                "underglow_color": "#00ffff",
                "underglow_enabled": True,
                "outfit": "racing",
                "exhaust": "stock"
            }
        }

    def get_bike_profile(self, username: str) -> dict:
        if self.use_mongo:
            prof = self.db['bike_profiles'].find_one({"username": username}, {"_id": 0})
            if not prof:
                prof = self._get_default_bike_profile(username)
                self.db['bike_profiles'].insert_one(prof.copy())
            return prof
        else:
            profiles = self._read_json(LOCAL_BIKE_PROFILES_FILE)
            for p in profiles:
                if p["username"] == username:
                    return p
            # Generate default and save
            new_prof = self._get_default_bike_profile(username)
            profiles.append(new_prof)
            self._write_json(LOCAL_BIKE_PROFILES_FILE, profiles)
            return new_prof

    def update_bike_profile(self, username: str, profile_data: dict) -> dict:
        # Strip mongo ID if present
        profile_data.pop("_id", None)
        profile_data["username"] = username  # Ensure username consistency
        if self.use_mongo:
            self.db['bike_profiles'].update_one({"username": username}, {"$set": profile_data}, upsert=True)
            return profile_data
        else:
            profiles = self._read_json(LOCAL_BIKE_PROFILES_FILE)
            updated = False
            for i, p in enumerate(profiles):
                if p["username"] == username:
                    profiles[i] = profile_data
                    updated = True
                    break
            if not updated:
                profiles.append(profile_data)
            self._write_json(LOCAL_BIKE_PROFILES_FILE, profiles)
            return profile_data

    # --- BIKE GAME LEADERBOARD ---
    def get_leaderboard(self, mode: str, track: str, limit: int = 10) -> list:
        if self.use_mongo:
            # Sort ascending for time_trial (lower is better), descending for stunt_championship (higher is better)
            sort_order = 1 if mode == "time_trial" else -1
            cursor = self.db['leaderboards'].find({"mode": mode, "track": track}, {"_id": 0}).sort("score", sort_order).limit(limit)
            return list(cursor)
        else:
            scores = self._read_json(LOCAL_LEADERBOARDS_FILE)
            filtered = [s for s in scores if s.get("mode") == mode and s.get("track") == track]
            is_reverse = (mode != "time_trial") # Reverse (descending) for stunt points
            filtered.sort(key=lambda x: x.get("score", 0), reverse=is_reverse)
            return filtered[:limit]

    def submit_score(self, username: str, mode: str, track: str, score: float) -> dict:
        entry = {
            "username": username,
            "mode": mode,
            "track": track,
            "score": score,
            "timestamp": time.time()
        }
        if self.use_mongo:
            # For time trial, only update if the new time is better (lower)
            if mode == "time_trial":
                existing = self.db['leaderboards'].find_one({"username": username, "mode": mode, "track": track})
                if not existing or score < existing["score"]:
                    self.db['leaderboards'].update_one(
                        {"username": username, "mode": mode, "track": track},
                        {"$set": entry},
                        upsert=True
                    )
            else:
                # For stunts, only update if the new score is better (higher)
                existing = self.db['leaderboards'].find_one({"username": username, "mode": mode, "track": track})
                if not existing or score > existing["score"]:
                    self.db['leaderboards'].update_one(
                        {"username": username, "mode": mode, "track": track},
                        {"$set": entry},
                        upsert=True
                    )
            return entry
        else:
            scores = self._read_json(LOCAL_LEADERBOARDS_FILE)
            # Find if there is an existing entry for this user, track, and mode
            found_idx = -1
            for i, s in enumerate(scores):
                if s.get("username") == username and s.get("mode") == mode and s.get("track") == track:
                    found_idx = i
                    break
            
            should_save = False
            if found_idx == -1:
                scores.append(entry)
                should_save = True
            else:
                existing_score = scores[found_idx]["score"]
                if mode == "time_trial":
                    if score < existing_score:
                        scores[found_idx] = entry
                        should_save = True
                else:
                    if score > existing_score:
                        scores[found_idx] = entry
                        should_save = True
            
            if should_save:
                self._write_json(LOCAL_LEADERBOARDS_FILE, scores)
            
            return entry

# Instantiate single global database manager
db = Database()
