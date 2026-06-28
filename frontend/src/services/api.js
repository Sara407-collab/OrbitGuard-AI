const API_BASE_URL = "http://localhost:8000/api";

// Helper to get authorization headers
const getAuthHeaders = () => {
  const token = localStorage.getItem("orbitguard_token");
  return token ? { "Authorization": `Bearer ${token}` } : {};
};

// Generic fetch wrapper with timeout
async function request(endpoint, options = {}) {
  const url = `${API_BASE_URL}${endpoint}`;
  const headers = {
    "Content-Type": "application/json",
    ...getAuthHeaders(),
    ...options.headers,
  };

  const config = {
    ...options,
    headers,
  };

  try {
    const response = await fetch(url, config);
    
    // Handle unauthorized sessions
    if (response.status === 401) {
      localStorage.removeItem("orbitguard_token");
      localStorage.removeItem("orbitguard_user");
      // Optional: dispatch event or redirect in UI
    }

    if (!response.ok) {
      const errData = await response.json().catch(() => ({}));
      throw new Error(errData.detail || `HTTP error! status: ${response.status}`);
    }

    return await response.json();
  } catch (error) {
    console.error(`API Request failed for ${endpoint}:`, error);
    throw error;
  }
}

export const api = {
  // --- AUTHENTICATION ---
  auth: {
    async login(username, password) {
      // OAuth2PasswordRequestForm expects URLSearchParams
      const params = new URLSearchParams();
      params.append("username", username);
      params.append("password", password);

      const response = await fetch(`${API_BASE_URL}/auth/login`, {
        method: "POST",
        headers: {
          "Content-Type": "application/x-www-form-urlencoded",
        },
        body: params,
      });

      if (!response.ok) {
        const errData = await response.json().catch(() => ({}));
        throw new Error(errData.detail || "Authentication failed");
      }

      const data = await response.json();
      localStorage.setItem("orbitguard_token", data.access_token);
      localStorage.setItem("orbitguard_user", JSON.stringify({
        username: data.username,
        role: data.role
      }));
      return data;
    },

    register(username, password, role = "Operator") {
      return request("/auth/register", {
        method: "POST",
        body: JSON.stringify({ username, password, role }),
      });
    },

    logout() {
      localStorage.removeItem("orbitguard_token");
      localStorage.removeItem("orbitguard_user");
    },

    getCurrentUser() {
      return localStorage.getItem("orbitguard_token") ? {
        username: JSON.parse(localStorage.getItem("orbitguard_user"))?.username,
        role: JSON.parse(localStorage.getItem("orbitguard_user"))?.role,
      } : null;
    }
  },

  // --- SPACE WEATHER ---
  weather: {
    getCurrent() {
      return request("/weather/current");
    },
    getHistory(hours = 24) {
      return request(`/weather/history?hours=${hours}`);
    }
  },

  // --- SATELLITES ---
  satellites: {
    getAll() {
      return request("/satellites");
    },
    overrideStatus(satId, status) {
      return request(`/satellites/${satId}/status`, {
        method: "POST",
        body: JSON.stringify({ status }),
      });
    },
    resetAll() {
      return request("/satellites/reset", {
        method: "POST",
      });
    }
  },

  // --- CUSTOM PREDICTION SIMULATOR ---
  prediction: {
    analyze(kp_index, solar_wind_speed, solar_wind_density, flare_class, orbit) {
      return request("/prediction/analyze", {
        method: "POST",
        body: JSON.stringify({
          kp_index: parseFloat(kp_index),
          solar_wind_speed: parseFloat(solar_wind_speed),
          solar_wind_density: parseFloat(solar_wind_density),
          flare_class,
          orbit,
        }),
      });
    }
  },

  // --- SIMULATION & AUDIT CONTROL ---
  simulation: {
    getState() {
      return request("/simulation/state");
    },
    updateState(config) {
      return request("/simulation/update", {
        method: "POST",
        body: JSON.stringify(config),
      });
    },
    reset() {
      return request("/simulation/reset", {
        method: "POST",
      });
    },
    getLogs(limit = 40) {
      return request(`/simulation/logs?limit=${limit}`);
    },
    clearLogs() {
      return request("/simulation/logs/clear", {
        method: "POST",
      });
    },
    getEvents(limit = 20) {
      return request(`/simulation/events?limit=${limit}`);
    },
    clearEvents() {
      return request("/simulation/events/clear", {
        method: "POST",
      });
    }
  }
};
