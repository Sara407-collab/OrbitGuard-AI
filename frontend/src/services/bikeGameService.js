const BASE_URL = 'http://localhost:8000/api';

const DEFAULT_PROFILE = {
  username: 'LocalRider',
  coins: 2500,
  xp: 0,
  selected_bike: 'sportbike',
  unlocked_bikes: ['sportbike'],
  upgrades: {
    engine: 1,
    brakes: 1,
    suspension: 1,
    nitro: 1
  },
  customization: {
    body_color: '#ff0055',
    paint_style: 'metallic',
    rims_color: '#ffffff',
    underglow_color: '#00ffff',
    underglow_enabled: true,
    outfit: 'racing',
    exhaust: 'stock'
  }
};

const UPGRADE_COSTS = {
  2: 500,
  3: 1000,
  4: 1800,
  5: 3000
};

const BIKE_COSTS = {
  sportbike: 0,
  dirtbike: 1500,
  cruiser: 2500,
  chopper: 4000,
  hoverbike: 7500
};

// Local storage key constants
const STORAGE_KEYS = {
  PROFILE: 'extreme_bike_profile',
  LEADERBOARD: 'extreme_bike_leaderboard'
};

// Helper for HTTP headers
function getHeaders() {
  const token = localStorage.getItem('token') || '';
  return {
    'Content-Type': 'application/json',
    'Authorization': token ? `Bearer ${token}` : ''
  };
}

export const bikeGameService = {
  // Load profile
  async getProfile() {
    try {
      const res = await fetch(`${BASE_URL}/bike-game/profile`, {
        headers: getHeaders()
      });
      if (res.ok) {
        const data = await res.json();
        // Sync local storage as cache
        localStorage.setItem(STORAGE_KEYS.PROFILE, JSON.stringify(data));
        return data;
      }
    } catch (e) {
      console.warn("Backend API not reachable. Using localStorage fallback for profile.");
    }
    
    // Fallback to local storage
    const cached = localStorage.getItem(STORAGE_KEYS.PROFILE);
    if (cached) {
      return JSON.parse(cached);
    }
    
    // Initialize default if nothing exists
    localStorage.setItem(STORAGE_KEYS.PROFILE, JSON.stringify(DEFAULT_PROFILE));
    return DEFAULT_PROFILE;
  },

  // Perform Upgrade
  async upgradeBike(upgradeType) {
    try {
      const res = await fetch(`${BASE_URL}/bike-game/profile/upgrade`, {
        method: 'POST',
        headers: getHeaders(),
        body: JSON.stringify({ upgrade_type: upgradeType })
      });
      if (res.ok) {
        const data = await res.json();
        localStorage.setItem(STORAGE_KEYS.PROFILE, JSON.stringify(data));
        return data;
      } else {
        const err = await res.json();
        throw new Error(err.detail || "Failed to upgrade.");
      }
    } catch (e) {
      if (e.message && e.message.includes("coins")) throw e; // Pass user-facing errors
      console.warn("Using offline fallback for upgrade.");
      
      const profile = await this.getProfile();
      const currentLevel = profile.upgrades[upgradeType] || 1;
      if (currentLevel >= 5) {
        throw new Error("Upgrade already at max level (5).");
      }
      const nextLevel = currentLevel + 1;
      const cost = UPGRADE_COSTS[nextLevel];
      
      if (profile.coins < cost) {
        throw new Error(`Not enough coins. Need ${cost} coins.`);
      }
      
      profile.coins -= cost;
      profile.upgrades[upgradeType] = nextLevel;
      profile.xp += 50;
      
      localStorage.setItem(STORAGE_KEYS.PROFILE, JSON.stringify(profile));
      return profile;
    }
  },

  // Save Customization
  async saveCustomization(customData) {
    try {
      const res = await fetch(`${BASE_URL}/bike-game/profile/customize`, {
        method: 'POST',
        headers: getHeaders(),
        body: JSON.stringify(customData)
      });
      if (res.ok) {
        const data = await res.json();
        localStorage.setItem(STORAGE_KEYS.PROFILE, JSON.stringify(data));
        return data;
      }
    } catch (e) {
      console.warn("Using offline fallback for customization.");
    }
    
    const profile = await this.getProfile();
    profile.customization = { ...profile.customization, ...customData };
    localStorage.setItem(STORAGE_KEYS.PROFILE, JSON.stringify(profile));
    return profile;
  },

  // Unlock new bike
  async unlockBike(bikeId) {
    try {
      const res = await fetch(`${BASE_URL}/bike-game/profile/unlock`, {
        method: 'POST',
        headers: getHeaders(),
        body: JSON.stringify({ bike_id: bikeId })
      });
      if (res.ok) {
        const data = await res.json();
        localStorage.setItem(STORAGE_KEYS.PROFILE, JSON.stringify(data));
        return data;
      } else {
        const err = await res.json();
        throw new Error(err.detail || "Failed to unlock bike.");
      }
    } catch (e) {
      if (e.message && e.message.includes("coins")) throw e;
      console.warn("Using offline fallback for unlock.");
      
      const profile = await this.getProfile();
      if (profile.unlocked_bikes.includes(bikeId)) {
        throw new Error("Bike is already unlocked.");
      }
      
      const cost = BIKE_COSTS[bikeId];
      if (profile.coins < cost) {
        throw new Error(`Not enough coins. Need ${cost} coins.`);
      }
      
      profile.coins -= cost;
      profile.unlocked_bikes.push(bikeId);
      profile.xp += 150;
      
      localStorage.setItem(STORAGE_KEYS.PROFILE, JSON.stringify(profile));
      return profile;
    }
  },

  // Select active bike
  async selectBike(bikeId) {
    try {
      const res = await fetch(`${BASE_URL}/bike-game/profile/select`, {
        method: 'POST',
        headers: getHeaders(),
        body: JSON.stringify({ bike_id: bikeId })
      });
      if (res.ok) {
        const data = await res.json();
        localStorage.setItem(STORAGE_KEYS.PROFILE, JSON.stringify(data));
        return data;
      }
    } catch (e) {
      console.warn("Using offline fallback for bike selection.");
    }
    
    const profile = await this.getProfile();
    if (!profile.unlocked_bikes.includes(bikeId)) {
      throw new Error("Bike is locked.");
    }
    profile.selected_bike = bikeId;
    localStorage.setItem(STORAGE_KEYS.PROFILE, JSON.stringify(profile));
    return profile;
  },

  // Get leaderboard
  async getLeaderboard(mode, track) {
    try {
      const res = await fetch(`${BASE_URL}/bike-game/leaderboard?mode=${mode}&track=${track}`);
      if (res.ok) {
        return await res.json();
      }
    } catch (e) {
      console.warn("Using offline fallback for leaderboard query.");
    }
    
    // Offline leaderboard logic
    const scores = JSON.parse(localStorage.getItem(STORAGE_KEYS.LEADERBOARD) || '[]');
    const filtered = scores.filter(s => s.mode === mode && s.track === track);
    const isReverse = (mode !== 'time_trial'); // Lower is better for time_trial
    filtered.sort((a, b) => isReverse ? b.score - a.score : a.score - b.score);
    return filtered.slice(0, 10);
  },

  // Submit Score
  async submitScore(mode, track, score) {
    let username = 'LocalRider';
    const cachedProfile = localStorage.getItem(STORAGE_KEYS.PROFILE);
    if (cachedProfile) {
      try {
        username = JSON.parse(cachedProfile).username || 'LocalRider';
      } catch(err){}
    }
    
    try {
      const res = await fetch(`${BASE_URL}/bike-game/leaderboard/submit`, {
        method: 'POST',
        headers: getHeaders(),
        body: JSON.stringify({ mode, track, score })
      });
      if (res.ok) {
        const data = await res.json();
        // Update cached profile values (coins/xp)
        const profile = await this.getProfile();
        profile.coins = data.updated_profile.coins;
        profile.xp = data.updated_profile.xp;
        localStorage.setItem(STORAGE_KEYS.PROFILE, JSON.stringify(profile));
        return {
          rewards: data.rewards,
          profile
        };
      }
    } catch (e) {
      console.warn("Using offline fallback for score submission.");
    }
    
    // Offline submission
    const profile = await this.getProfile();
    let coinsEarned = 0;
    let xpEarned = 0;
    
    if (mode === 'time_trial') {
      coinsEarned = Math.max(100, Math.floor(6000 / Math.max(1, score)));
      xpEarned = 200;
    } else {
      coinsEarned = Math.max(50, Math.floor(score / 5));
      xpEarned = Math.max(50, Math.floor(score / 2.5));
    }
    
    profile.coins += coinsEarned;
    profile.xp += xpEarned;
    localStorage.setItem(STORAGE_KEYS.PROFILE, JSON.stringify(profile));
    
    // Save to local leaderboard array
    const scores = JSON.parse(localStorage.getItem(STORAGE_KEYS.LEADERBOARD) || '[]');
    const existingIndex = scores.findIndex(s => s.username === username && s.mode === mode && s.track === track);
    
    const entry = {
      username,
      mode,
      track,
      score,
      timestamp: Date.now() / 1000
    };
    
    let isBetter = false;
    if (existingIndex === -1) {
      scores.push(entry);
      isBetter = true;
    } else {
      const existingScore = scores[existingIndex].score;
      if (mode === 'time_trial') {
        if (score < existingScore) {
          scores[existingIndex] = entry;
          isBetter = true;
        }
      } else {
        if (score > existingScore) {
          scores[existingIndex] = entry;
          isBetter = true;
        }
      }
    }
    
    if (isBetter) {
      localStorage.setItem(STORAGE_KEYS.LEADERBOARD, JSON.stringify(scores));
    }
    
    return {
      rewards: { coins: coinsEarned, xp: xpEarned },
      profile
    };
  }
};
