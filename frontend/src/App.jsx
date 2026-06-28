import React, { useState, useEffect, useCallback } from 'react';
import Sidebar from './components/Sidebar';
import Login from './pages/Login';
import Dashboard from './pages/Dashboard';
import SatelliteThreatCenter from './pages/SatelliteThreatCenter';
import WeatherRadar from './pages/WeatherRadar';
import AIModelSimulator from './pages/AIModelSimulator';
import AdminConsole from './pages/AdminConsole';
import { api } from './services/api';

export default function App() {
  const [user, setUser] = useState(null);
  const [activeTab, setActiveTab] = useState('dashboard');
  
  // App States
  const [weatherState, setWeatherState] = useState({
    is_simulation_active: false,
    simulation_name: 'Normal Operations',
    solar_wind_speed: 400,
    solar_wind_density: 5.0,
    kp_index: 2.0,
    flare_class: 'None'
  });
  
  const [weatherHistory, setWeatherHistory] = useState([]);
  const [satellites, setSatellites] = useState([]);
  const [events, setEvents] = useState([]);
  const [loading, setLoading] = useState(true);

  // Check login session on mount
  useEffect(() => {
    const currentUser = api.auth.getCurrentUser();
    if (currentUser) {
      setUser(currentUser);
    }
    setLoading(false);
  }, []);

  const handleLoginSuccess = (authData) => {
    setUser({
      username: authData.username,
      role: authData.role
    });
  };

  const handleLogout = () => {
    api.auth.logout();
    setUser(null);
  };

  // Centralized Data Fetcher
  const fetchTelemetryData = useCallback(async () => {
    if (!user) return;
    try {
      // Parallel fetches for speed
      const [currentWeather, history, sList, evs] = await Promise.all([
        api.weather.getCurrent(),
        api.weather.getHistory(24),
        api.satellites.getAll(),
        api.simulation.getEvents(20)
      ]);

      setWeatherState(currentWeather);
      setWeatherHistory(history);
      setSatellites(sList);
      setEvents(evs);
    } catch (e) {
      console.error("Error fetching telemetry data:", e);
    }
  }, [user]);

  // Set up polling
  useEffect(() => {
    if (user) {
      fetchTelemetryData();
      // Poll every 4 seconds to reflect dynamic space weather fluctuations & simulation injections
      const interval = setInterval(fetchTelemetryData, 4000);
      return () => clearInterval(interval);
    }
  }, [user, fetchTelemetryData]);

  if (loading) {
    return (
      <div className="w-screen h-screen bg-space-black flex items-center justify-center font-mono text-xs text-neon-cyan">
        INITIALIZING_SECURE_OPERATIONS_MAINFRAME...
      </div>
    );
  }

  if (!user) {
    return <Login onLoginSuccess={handleLoginSuccess} />;
  }

  return (
    <div className="flex w-screen h-screen bg-space-black overflow-hidden relative select-none">
      {/* Sci-fi scanner overlay effect */}
      <div className="absolute inset-0 grid-overlay scanline opacity-20 pointer-events-none z-0"></div>

      {/* Sidebar Navigation */}
      <Sidebar 
        activeTab={activeTab} 
        setActiveTab={setActiveTab} 
        user={user} 
        onLogout={handleLogout} 
      />

      {/* Main Content Workspace */}
      <main className="flex-1 h-full p-6 bg-transparent overflow-hidden relative z-10 flex flex-col">
        {activeTab === 'dashboard' && (
          <Dashboard 
            weatherState={weatherState} 
            weatherHistory={weatherHistory} 
            satellites={satellites}
            events={events}
            onRefresh={fetchTelemetryData}
          />
        )}
        
        {activeTab === 'threats' && (
          <SatelliteThreatCenter 
            satellites={satellites} 
            onRefresh={fetchTelemetryData}
            user={user}
          />
        )}

        {activeTab === 'radar' && (
          <WeatherRadar 
            weatherState={weatherState} 
            weatherHistory={weatherHistory} 
            satellites={satellites}
          />
        )}

        {activeTab === 'predictor' && (
          <AIModelSimulator />
        )}

        {activeTab === 'admin' && (
          <AdminConsole 
            weatherState={weatherState} 
            onRefresh={fetchTelemetryData}
          />
        )}
      </main>
    </div>
  );
}
