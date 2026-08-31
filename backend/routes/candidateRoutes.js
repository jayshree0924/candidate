const express = require('express');
const router = express.Router();
const multer = require('multer');
const mongoose = require('mongoose');
const Candidate = require('../models/Candidate');
const { getGridFSBucket } = require('../config/gridfs');

const upload = multer({ storage: multer.memoryStorage() });

const parseJson = (value, fallback) => {
  if (value === undefined || value === null || value === '') return fallback;
  try { return JSON.parse(value); } catch { return fallback; }
};

const getProfileData = (body) => ({
  firstName: body.firstName,
  lastName: body.lastName,
  email: body.email?.toLowerCase().trim(),
  phone: body.phone?.trim(),
  gender: body.gender || '',
  dateOfBirth: body.dateOfBirth || '',
  currentLocation: body.currentLocation || '',
  hometown: body.hometown || '',
  careerPreferences: parseJson(body.careerPreferences, {}),
  education: parseJson(body.education, []),
  skills: parseJson(body.skills, []),
  languages: parseJson(body.languages, []),
  internships: parseJson(body.internships, []),
  projects: parseJson(body.projects, []),
  profileSummary: body.profileSummary || '',
  accomplishments: parseJson(body.accomplishments, {}),
  competitiveExams: parseJson(body.competitiveExams, []),
  employment: parseJson(body.employment, []),
  academicAchievements: parseJson(body.academicAchievements, []),
});

const uploadFileToGridFS = (file) => new Promise((resolve, reject) => {
  if (!file) return resolve(null);
  const stream = getGridFSBucket().openUploadStream(file.originalname, { contentType: file.mimetype });
  stream.on('finish', () => resolve(stream.id));
  stream.on('error', reject);
  stream.end(file.buffer);
});

const deleteGridFile = async (id) => {
  if (!id) return;
  try { await getGridFSBucket().delete(new mongoose.Types.ObjectId(id)); } catch (error) { console.error('GridFS deletion error:', error.message); }
};

async function attachCertificationImages(data, files, oldCandidate = null) {
  const certifications = Array.isArray(data.accomplishments?.certifications) ? data.accomplishments.certifications : [];
  const fileMap = new Map();
  (files || []).forEach((file) => {
    const match = /^certificateImage_(\d+)$/.exec(file.fieldname);
    if (match) fileMap.set(Number(match[1]), file);
  });
  for (const [index, file] of fileMap.entries()) {
    if (!certifications[index]) continue;
    if (oldCandidate?.accomplishments?.certifications?.[index]?.certificateImage) {
      await deleteGridFile(oldCandidate.accomplishments.certifications[index].certificateImage);
    }
    certifications[index].certificateImage = await uploadFileToGridFS(file);
  }
  data.accomplishments = { ...(data.accomplishments || {}), certifications };
}

router.post('/', upload.any(), async (req, res) => {
  try {
    const { firstName, lastName, email, phone } = req.body;
    if (!firstName?.trim() || !lastName?.trim() || !email?.trim() || !phone?.trim()) {
      return res.status(400).json({ message: 'First name, last name, email and phone are required.' });
    }
    const files = req.files || [];
    const profileImageFile = files.find((f) => f.fieldname === 'profileImage');
    const resumeFile = files.find((f) => f.fieldname === 'resume');
    const profileImage = await uploadFileToGridFS(profileImageFile);
    const resume = await uploadFileToGridFS(resumeFile);
    const data = getProfileData(req.body);
    data.profileImage = profileImage;
    data.resume = resume;
    data.resumeName = req.body.resumeName || resumeFile?.originalname || '';
    await attachCertificationImages(data, files);
    const candidate = await Candidate.create(data);
    res.status(201).json({ message: 'Candidate profile created successfully.', candidate });
  } catch (error) {
    console.error('Candidate save error:', error);
    res.status(error.code === 11000 ? 409 : 500).json({ message: error.code === 11000 ? 'A candidate with this email and phone already exists.' : 'Failed to save candidate profile.', error: error.message });
  }
});

router.get('/', async (req, res) => {
  try { const candidates = await Candidate.find().sort({ createdAt: -1 }); res.status(200).json({ candidates }); }
  catch (error) { res.status(500).json({ message: 'Failed to fetch candidates.', error: error.message }); }
});

router.get('/image/:id', async (req, res) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) return res.status(400).json({ message: 'Invalid image ID.' });
    const id = new mongoose.Types.ObjectId(req.params.id); const files = await getGridFSBucket().find({ _id: id }).toArray();
    if (!files.length) return res.status(404).json({ message: 'Profile image not found.' });
    res.set('Content-Type', files[0].contentType || 'application/octet-stream'); getGridFSBucket().openDownloadStream(id).pipe(res);
  } catch (error) { res.status(500).json({ message: 'Failed to retrieve profile image.', error: error.message }); }
});

router.get('/certificate/:id', async (req, res) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) return res.status(400).json({ message: 'Invalid certificate ID.' });
    const id = new mongoose.Types.ObjectId(req.params.id); const files = await getGridFSBucket().find({ _id: id }).toArray();
    if (!files.length) return res.status(404).json({ message: 'Certificate image not found.' });
    res.set('Content-Type', files[0].contentType || 'application/octet-stream'); getGridFSBucket().openDownloadStream(id).pipe(res);
  } catch (error) { res.status(500).json({ message: 'Failed to retrieve certificate image.', error: error.message }); }
});

router.get('/resume/:id', async (req, res) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) return res.status(400).json({ message: 'Invalid resume ID.' });
    const id = new mongoose.Types.ObjectId(req.params.id); const files = await getGridFSBucket().find({ _id: id }).toArray();
    if (!files.length) return res.status(404).json({ message: 'Resume not found.' });
    res.set('Content-Type', files[0].contentType || 'application/octet-stream'); res.set('Content-Disposition', `inline; filename="${files[0].filename}"`); getGridFSBucket().openDownloadStream(id).pipe(res);
  } catch (error) { res.status(500).json({ message: 'Failed to retrieve resume.', error: error.message }); }
});

router.get('/:id', async (req, res) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) return res.status(400).json({ message: 'Invalid candidate ID.' });
    const candidate = await Candidate.findById(req.params.id); if (!candidate) return res.status(404).json({ message: 'Candidate not found.' });
    res.status(200).json({ candidate });
  } catch (error) { res.status(500).json({ message: 'Failed to fetch candidate.', error: error.message }); }
});

router.put('/:id', upload.any(), async (req, res) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) return res.status(400).json({ message: 'Invalid candidate ID.' });
    const candidate = await Candidate.findById(req.params.id); if (!candidate) return res.status(404).json({ message: 'Candidate not found.' });
    const { firstName, lastName, email, phone } = req.body;
    if (!firstName?.trim() || !lastName?.trim() || !email?.trim() || !phone?.trim()) return res.status(400).json({ message: 'First name, last name, email and phone are required.' });
    const files = req.files || []; const data = getProfileData(req.body);
    const profileImageFile = files.find((f) => f.fieldname === 'profileImage'); const resumeFile = files.find((f) => f.fieldname === 'resume');
    if (profileImageFile) { await deleteGridFile(candidate.profileImage); data.profileImage = await uploadFileToGridFS(profileImageFile); }
    else data.profileImage = candidate.profileImage;
    if (resumeFile) { await deleteGridFile(candidate.resume); data.resume = await uploadFileToGridFS(resumeFile); data.resumeName = resumeFile.originalname; }
    else { data.resume = candidate.resume; data.resumeName = req.body.resumeName || candidate.resumeName || ''; }
    await attachCertificationImages(data, files, candidate);
    const updatedCandidate = await Candidate.findByIdAndUpdate(req.params.id, data, { new: true, runValidators: true });
    res.status(200).json({ message: 'Candidate updated successfully.', candidate: updatedCandidate });
  } catch (error) {
    console.error('Candidate update error:', error);
    res.status(error.code === 11000 ? 409 : 500).json({ message: error.code === 11000 ? 'A candidate with this email and phone already exists.' : 'Failed to update candidate.', error: error.message });
  }
});

router.patch('/:id', async (req, res) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) return res.status(400).json({ message: 'Invalid candidate ID.' });
    const candidate = await Candidate.findById(req.params.id); if (!candidate) return res.status(404).json({ message: 'Candidate not found.' });
    const allowedFields = ['firstName','lastName','email','phone','gender']; const updates = {};
    for (const field of allowedFields) if (Object.prototype.hasOwnProperty.call(req.body, field)) updates[field] = field === 'email' ? String(req.body[field]).toLowerCase().trim() : String(req.body[field]).trim();
    if (!updates.firstName?.trim() || !updates.lastName?.trim() || !updates.email?.trim() || !updates.phone?.trim()) return res.status(400).json({ message: 'First name, last name, email and phone are required.' });
    if (updates.gender && !['Male','Female','Other'].includes(updates.gender)) return res.status(400).json({ message: 'Invalid gender.' });
    const updatedCandidate = await Candidate.findByIdAndUpdate(req.params.id, updates, { new: true, runValidators: true });
    res.status(200).json({ message: 'Candidate updated successfully.', candidate: updatedCandidate });
  } catch (error) { console.error('Candidate row update error:', error); res.status(error.code === 11000 ? 409 : 500).json({ message: error.code === 11000 ? 'A candidate with this email and phone already exists.' : 'Failed to update candidate.', error: error.message }); }
});

router.delete('/:id', async (req, res) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) return res.status(400).json({ message: 'Invalid candidate ID.' });
    const candidate = await Candidate.findById(req.params.id); if (!candidate) return res.status(404).json({ message: 'Candidate not found.' });
    await deleteGridFile(candidate.profileImage); await deleteGridFile(candidate.resume);
    for (const cert of candidate.accomplishments?.certifications || []) await deleteGridFile(cert.certificateImage);
    await Candidate.findByIdAndDelete(req.params.id); res.status(200).json({ message: 'Candidate deleted successfully.' });
  } catch (error) { res.status(500).json({ message: 'Failed to delete candidate.', error: error.message }); }
});

module.exports = router;
