// ── DOM Elements ──
const dropZone = document.getElementById('drop-zone');
const resumeInput = document.getElementById('resume-input');
const fileInfo = document.getElementById('file-info');
const fileName = document.getElementById('file-name');
const removeFile = document.getElementById('remove-file');
const jobDesc = document.getElementById('job-description');
const charCount = document.getElementById('char-count');
const analyzeBtn = document.getElementById('analyze-btn');
const loading = document.getElementById('loading');
const results = document.getElementById('results');
const errorBox = document.getElementById('error-box');
const errorMsg = document.getElementById('error-msg');
const reanalyzeBtn = document.getElementById('reanalyze-btn');

let selectedFile = null;

// ── File Handling ──
dropZone.addEventListener('click', () => resumeInput.click());

dropZone.addEventListener('dragover', (e) => {
  e.preventDefault();
  dropZone.classList.add('dragover');
});

dropZone.addEventListener('dragleave', () => dropZone.classList.remove('dragover'));

dropZone.addEventListener('drop', (e) => {
  e.preventDefault();
  dropZone.classList.remove('dragover');
  const file = e.dataTransfer.files[0];
  if (file && file.type === 'application/pdf') {
    setFile(file);
  } else {
    showError('Please drop a PDF file.');
  }
});

resumeInput.addEventListener('change', () => {
  if (resumeInput.files[0]) setFile(resumeInput.files[0]);
});

function setFile(file) {
  selectedFile = file;
  fileName.textContent = file.name;
  dropZone.style.display = 'none';
  fileInfo.style.display = 'flex';
  hideError();
}

removeFile.addEventListener('click', () => {
  selectedFile = null;
  resumeInput.value = '';
  fileInfo.style.display = 'none';
  dropZone.style.display = 'block';
});

// ── Char Count ──
jobDesc.addEventListener('input', () => {
  charCount.textContent = jobDesc.value.length;
});

// ── Analyze ──
analyzeBtn.addEventListener('click', handleAnalyze);

async function handleAnalyze() {
  hideError();

  if (!selectedFile) {
    showError('Please upload your resume PDF.');
    return;
  }

  if (!jobDesc.value.trim()) {
    showError('Please paste the job description.');
    return;
  }

  if (jobDesc.value.trim().length < 50) {
    showError('Job description is too short. Please provide more details.');
    return;
  }

  const formData = new FormData();
  formData.append('resume', selectedFile);
  formData.append('job_description', jobDesc.value.trim());

  // Show loading
  analyzeBtn.disabled = true;
  results.style.display = 'none';
  loading.style.display = 'block';
  window.scrollTo({ top: loading.offsetTop - 100, behavior: 'smooth' });

  try {
    const response = await fetch('/analyze', {
      method: 'POST',
      body: formData
    });

    const json = await response.json();

    if (!response.ok || !json.success) {
      throw new Error(json.error || 'Something went wrong. Please try again.');
    }

    renderResults(json.data);

  } catch (err) {
    showError(err.message);
    loading.style.display = 'none';
  } finally {
    analyzeBtn.disabled = false;
  }
}

// ── Render Results ──
function renderResults(data) {
  loading.style.display = 'none';

  // Score ring animation
  const score = Math.min(100, Math.max(0, data.ats_score || 0));
  const circumference = 314;
  const offset = circumference - (score / 100) * circumference;

  setTimeout(() => {
    document.getElementById('ring-fill').style.strokeDashoffset = offset;

    // Color based on score
    const ring = document.getElementById('ring-fill');
    if (score >= 75) ring.style.stroke = '#47ff8a';
    else if (score >= 50) ring.style.stroke = '#e8ff47';
    else ring.style.stroke = '#ff4757';
  }, 100);

  // Animate number
  animateNumber('score-number', 0, score, 1200);

  // Verdict
  const verdictEl = document.getElementById('score-verdict');
  if (score >= 80) { verdictEl.textContent = 'EXCELLENT MATCH'; verdictEl.style.color = '#47ff8a'; }
  else if (score >= 65) { verdictEl.textContent = 'GOOD MATCH'; verdictEl.style.color = '#e8ff47'; }
  else if (score >= 50) { verdictEl.textContent = 'AVERAGE MATCH'; verdictEl.style.color = '#ffa500'; }
  else { verdictEl.textContent = 'WEAK MATCH'; verdictEl.style.color = '#ff4757'; }

  // Breakdown bars
  const breakdown = data.score_breakdown || {};
  setBar('bar-keyword', 'val-keyword', breakdown.keyword_match);
  setBar('bar-skills', 'val-skills', breakdown.skills_match);
  setBar('bar-exp', 'val-exp', breakdown.experience_match);
  setBar('bar-edu', 'val-edu', breakdown.education_match);

  // Summary
  document.getElementById('summary-box').textContent = data.summary || '';

  // Keywords
  renderTags('matched-keywords', data.matched_keywords || [], 'matched');
  renderTags('missing-keywords', data.missing_keywords || [], 'missing');

  // Strengths & Improvements
  renderList('strengths-list', data.strengths || []);
  renderList('improvements-list', data.improvements || []);

  results.style.display = 'block';
  setTimeout(() => {
    window.scrollTo({ top: results.offsetTop - 80, behavior: 'smooth' });
  }, 100);
}

function setBar(barId, valId, value) {
  const val = Math.min(100, Math.max(0, value || 0));
  setTimeout(() => {
    document.getElementById(barId).style.width = val + '%';
    document.getElementById(valId).textContent = val + '%';
  }, 200);
}

function renderTags(containerId, items, type) {
  const container = document.getElementById(containerId);
  container.innerHTML = '';
  (items || []).slice(0, 15).forEach(item => {
    const tag = document.createElement('span');
    tag.className = 'kw-tag';
    tag.textContent = item;
    container.appendChild(tag);
  });
}

function renderList(listId, items) {
  const ul = document.getElementById(listId);
  ul.innerHTML = '';
  (items || []).forEach(item => {
    const li = document.createElement('li');
    li.textContent = item;
    ul.appendChild(li);
  });
}

function animateNumber(id, from, to, duration) {
  const el = document.getElementById(id);
  const start = performance.now();
  function update(now) {
    const progress = Math.min((now - start) / duration, 1);
    const ease = 1 - Math.pow(1 - progress, 3);
    el.textContent = Math.round(from + (to - from) * ease);
    if (progress < 1) requestAnimationFrame(update);
  }
  requestAnimationFrame(update);
}

// ── Reanalyze ──
reanalyzeBtn.addEventListener('click', () => {
  results.style.display = 'none';
  window.scrollTo({ top: 0, behavior: 'smooth' });
});

// ── Error Helpers ──
function showError(msg) {
  errorMsg.textContent = msg;
  errorBox.style.display = 'flex';
}

function hideError() {
  errorBox.style.display = 'none';
}
