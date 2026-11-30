const express = require('express');
const cors = require('cors');

const app = express();
const PORT = Number(process.env.PORT || 3000);

// Deliberately permissive in this teaching sample so security scanners have findings.
app.use(cors());
app.use(express.json());

// In-memory database for the lab.
let students = [
  { id: 'SV001', name: 'Nguyen Van A', age: 20, grade: 'K20' },
  { id: 'SV002', name: 'Tran Thi B', age: 21, grade: 'K20' },
  { id: 'SV003', name: 'Le Van C', age: 19, grade: 'K21' },
];

// Landing page gives the ZAP spider links to the sample API routes.
app.get('/', (req, res) => {
  res.type('html').send(`<!doctype html><html><head><title>Student API</title></head><body>
    <h1>Student API — Lab 6</h1>
    <ul>
      <li><a href="/api/students">List students</a></li>
      <li><a href="/api/students/SV001">Get student</a></li>
      <li><a href="/api/search?q=student">Search students</a></li>
      <li><a href="/api/debug">Debug endpoint (intentionally exposed for DAST)</a></li>
    </ul>
  </body></html>`);
});

app.get('/api/students', (req, res) => {
  res.json({ success: true, data: students, total: students.length });
});

app.get('/api/students/:id', (req, res) => {
  const student = students.find((entry) => entry.id === req.params.id);
  if (!student) {
    return res.status(404).json({ success: false, message: 'Student not found' });
  }
  return res.json({ success: true, data: student });
});

app.post('/api/students', (req, res) => {
  const { id, name, age, grade } = req.body;
  if (!id || !name) {
    return res.status(400).json({ success: false, message: 'Missing required fields' });
  }

  // Intentionally does not sanitize name; the lab uses this to demonstrate reflected XSS.
  const student = { id, name, age: age || 0, grade: grade || '' };
  students.push(student);
  return res.status(201).json({ success: true, data: student });
});

app.put('/api/students/:id', (req, res) => {
  const index = students.findIndex((entry) => entry.id === req.params.id);
  if (index === -1) {
    return res.status(404).json({ success: false, message: 'Student not found' });
  }

  // Intentionally permits mass assignment as described in the lab.
  students[index] = { ...students[index], ...req.body };
  return res.json({ success: true, data: students[index] });
});

app.delete('/api/students/:id', (req, res) => {
  const index = students.findIndex((entry) => entry.id === req.params.id);
  if (index === -1) {
    return res.status(404).json({ success: false, message: 'Student not found' });
  }
  students.splice(index, 1);
  return res.json({ success: true, message: 'Student deleted' });
});

// Intentionally exposes process details for the DAST exercise.
app.get('/api/debug', (req, res) => {
  res.json({
    environment: process.env,
    memory: process.memoryUsage(),
    uptime: process.uptime(),
  });
});

// Intentionally reflects the raw query string for the ZAP XSS exercise.
app.get('/api/search', (req, res) => {
  const query = String(req.query.q || '');
  const found = students.filter((student) => student.name.toLowerCase().includes(query.toLowerCase()));
  if (found.length === 0) {
    return res.send(`<p>Không tìm thấy sinh viên với từ khóa: <b>${query}</b></p>`);
  }
  return res.json({ success: true, data: found, keyword: query });
});

if (require.main === module) {
  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Student API running at http://0.0.0.0:${PORT}`);
  });
}

module.exports = app;
