# OrbitGuard AI 🛰️

An AI-powered dashboard that monitors space weather and predicts risk to satellites in Earth's orbit.

It reads solar activity (like solar storms and solar wind) and uses a machine learning model to warn whether satellites are Safe, at Moderate risk, High risk, or in Critical danger — then suggests what action to take.

## What it does

- Predicts satellite risk (Nominal / Moderate / High / Critical) using a scikit-learn model
- Shows a live 3D view of Earth and satellite orbits
- Displays real-time space weather on charts and a radar screen
- Suggests safety actions for each risk level
- Lets an admin simulate solar storms and watch the system react

## Built with

**Backend:** Python, FastAPI, scikit-learn (Random Forest), MongoDB
**Frontend:** React, Vite, Three.js, Tailwind CSS

## The AI model

A Random Forest classifier trained on 1,500 space-weather samples. It takes 5 inputs — Kp index, solar wind speed, solar wind density, solar flare class, and orbit type — and predicts the risk level.

**Accuracy: 76%**, with 93% precision on Critical alerts (so a "Critical" warning is rarely wrong).

## How to run it

**1. Backend**
```bash
cd backend
python -m venv venv
# Windows: .\venv\Scripts\activate
# Mac/Linux: source venv/bin/activate
pip install -r requirements.txt
python -m uvicorn main:app --reload --port 8000
```
Runs at http://localhost:8000

**2. Frontend**
```bash
cd frontend
npm install
npm run dev
```
Open the link it shows (usually http://localhost:5173)

## Author

Built by Sara — Computer Science student, Institute of Space Technology (IST).
