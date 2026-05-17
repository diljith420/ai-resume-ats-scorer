import os
import re
import json
from flask import Flask, request, jsonify, render_template
from werkzeug.utils import secure_filename
import pdfplumber
import requests
from dotenv import load_dotenv

load_dotenv()

app = Flask(__name__)
app.config['MAX_CONTENT_LENGTH'] = 5 * 1024 * 1024  # 5MB max
app.config['UPLOAD_FOLDER'] = 'uploads'

os.makedirs('uploads', exist_ok=True)

HF_API_KEY = os.getenv("HF_API_KEY")
HF_MODEL = "meta-llama/Llama-3.1-8B-Instruct"
HF_API_URL = "https://router.huggingface.co/v1/chat/completions"

ALLOWED_EXTENSIONS = {'pdf'}

def allowed_file(filename):
    return '.' in filename and filename.rsplit('.', 1)[1].lower() in ALLOWED_EXTENSIONS

def extract_text_from_pdf(filepath):
    text = ""
    with pdfplumber.open(filepath) as pdf:
        for page in pdf.pages:
            page_text = page.extract_text()
            if page_text:
                text += page_text + "\n"
    return text.strip()

def analyze_resume_with_ai(resume_text, job_description):
    prompt = f"""You are an expert ATS (Applicant Tracking System) analyzer and career coach.

Analyze the following resume against the job description and provide a detailed evaluation.

RESUME:
{resume_text[:3000]}

JOB DESCRIPTION:
{job_description[:2000]}

Provide your response in the following EXACT JSON format (no extra text, just JSON):
{{
  "ats_score": <number between 0-100>,
  "score_breakdown": {{
    "keyword_match": <number 0-100>,
    "skills_match": <number 0-100>,
    "experience_match": <number 0-100>,
    "education_match": <number 0-100>
  }},
  "matched_keywords": [<list of keywords found in both resume and JD>],
  "missing_keywords": [<list of important keywords from JD missing in resume>],
  "strengths": [<list of 3-4 strong points>],
  "improvements": [<list of 4-5 specific actionable improvement suggestions>],
  "summary": "<2-3 sentence overall summary>"
}}"""

    headers = {
        "Authorization": f"Bearer {HF_API_KEY}",
        "Content-Type": "application/json"
    }

    payload = {
        "model": HF_MODEL,
        "messages": [
            {"role": "user", "content": prompt}
        ],
        "max_tokens": 1200,
        "temperature": 0.3
    }

    response = requests.post(HF_API_URL, headers=headers, json=payload, timeout=60)
    response.raise_for_status()

    result = response.json()
    content = result["choices"][0]["message"]["content"].strip()

    # Extract JSON from response
    json_match = re.search(r'\{.*\}', content, re.DOTALL)
    if json_match:
        return json.loads(json_match.group())
    else:
        raise ValueError("Could not parse AI response as JSON")

@app.route('/')
def index():
    return render_template('index.html')

@app.route('/analyze', methods=['POST'])
def analyze():
    if 'resume' not in request.files:
        return jsonify({"error": "No resume file uploaded"}), 400

    file = request.files['resume']
    job_description = request.form.get('job_description', '').strip()

    if not file or file.filename == '':
        return jsonify({"error": "No file selected"}), 400

    if not allowed_file(file.filename):
        return jsonify({"error": "Only PDF files are allowed"}), 400

    if not job_description:
        return jsonify({"error": "Job description is required"}), 400

    if len(job_description) < 50:
        return jsonify({"error": "Please provide a more detailed job description"}), 400

    filename = secure_filename(file.filename)
    filepath = os.path.join(app.config['UPLOAD_FOLDER'], filename)
    file.save(filepath)

    try:
        resume_text = extract_text_from_pdf(filepath)
        if not resume_text or len(resume_text) < 100:
            return jsonify({"error": "Could not extract text from PDF. Ensure it's not a scanned image."}), 400

        analysis = analyze_resume_with_ai(resume_text, job_description)
        return jsonify({"success": True, "data": analysis})

    except requests.exceptions.Timeout:
        return jsonify({"error": "AI model timed out. Please try again."}), 504
    except requests.exceptions.RequestException as e:
        return jsonify({"error": f"API error: {str(e)}"}), 502
    except json.JSONDecodeError:
        return jsonify({"error": "Could not parse AI response. Please try again."}), 500
    except Exception as e:
        return jsonify({"error": str(e)}), 500
    finally:
        if os.path.exists(filepath):
            os.remove(filepath)

if __name__ == '__main__':
    app.run(debug=True, port=5000)
