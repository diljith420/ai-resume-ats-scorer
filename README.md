# 📄 Resume ATS Scorer

AI-powered resume analyzer that scores your resume against any job description using Llama 3.1 via HuggingFace.

## Features
- Upload resume PDF → extract text automatically
- Paste any job description
- Get ATS score (0–100) with animated score ring
- Score breakdown: Keywords, Skills, Experience, Education
- Matched & Missing keywords
- Strengths and Improvement suggestions
- Clean dark UI, deployable on Render

---

## Local Setup

### 1. Clone & enter project
```bash
cd resume-ats-scorer
```

### 2. Create virtual environment
```bash
python -m venv venv
venv\Scripts\activate        # Windows
# source venv/bin/activate   # Mac/Linux
```

### 3. Install dependencies
```bash
pip install -r requirements.txt
```

### 4. Set up environment variables
```bash
copy .env.example .env      # Windows
# cp .env.example .env      # Mac/Linux
```
Edit `.env` and add your HuggingFace API key:
```
HF_API_KEY=hf_your_key_here
```

### 5. Run the app
```bash
python app.py
```

Visit: http://localhost:5000

---

## Deploy on Render

1. Push project to GitHub
2. Go to [render.com](https://render.com) → New Web Service
3. Connect your repo
4. Set:
   - **Build Command**: `pip install -r requirements.txt`
   - **Start Command**: `gunicorn --bind 0.0.0.0:$PORT --timeout 120 app:app`
5. Add Environment Variable: `HF_API_KEY = your_key`
6. Deploy!

---

## Tech Stack
- **Backend**: Python Flask
- **AI**: Llama 3.1 8B via HuggingFace Inference API
- **PDF Parsing**: pdfplumber
- **Frontend**: Vanilla HTML/CSS/JS
- **Deployment**: Render / Docker
