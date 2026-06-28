import os
from dotenv import load_dotenv

# Load environment variables from .env file
load_dotenv()

# App Settings
PROJECT_NAME = "OrbitGuard AI"
SECRET_KEY = os.environ.get("SECRET_KEY", "orbitguard-super-secret-sci-fi-key-123456789")
ALGORITHM = "HS256"
ACCESS_TOKEN_EXPIRE_MINUTES = 120

# NASA DONKI API settings
# NASA offers a DEMO_KEY for open access but rates are heavily limited.
# Project will fallback gracefully to local simulation generator if API key fails.
NASA_API_KEY = os.environ.get("NASA_API_KEY", "DEMO_KEY")
NASA_DONKI_BASE_URL = "https://api.nasa.gov/DONKI"
