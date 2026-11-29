# ChurnAI - Customer Churn Prediction Dashboard

An AI-powered customer intelligence dashboard built with Next.js, React, TypeScript and FastAPI.

## Features
- AI-based customer churn prediction
- Model performance dashboard
- Customer analytics
- Retention strategy
- Reports Center
- Data Cleaning
- Prediction history

## Technology Stack
- Frontend: Next.js, React, TypeScript, Tailwind CSS
- Backend: Python, FastAPI, Pandas, NumPy, Scikit-learn
- Database: SQLite

## Local Setup
1. Install frontend dependencies using npm install.
2. Create .env.local with NEXT_PUBLIC_API_URL=http://127.0.0.1:8002
3. Install backend dependencies using pip install -r backend-requirements.txt from the backend folder.
4. Start backend using python -m uvicorn main:app --reload --port 8002
5. Start frontend using npm run dev.
6. Open http://localhost:3000

## API Documentation
Backend API documentation: http://127.0.0.1:8002/docs

## Team
- Akash Chaudhary
- Shubhi Singh
- Aditya Tiwari
- Kaartikay Singh
- Aditya Yadav

## Deployment
Frontend and FastAPI backend require separate hosting. Configure production API URL, CORS and persistent database storage before deployment.
