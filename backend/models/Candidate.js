const mongoose = require("mongoose");

const profileItemSchema = new mongoose.Schema(
  {
    title: { type: String, trim: true, default: "" },
    subtitle: { type: String, trim: true, default: "" },
    description: { type: String, trim: true, default: "" },
    startDate: { type: String, trim: true, default: "" },
    endDate: { type: String, trim: true, default: "" },
  },
  { _id: false },
);

const candidateSchema = new mongoose.Schema(
  {
    firstName: { type: String, required: true, trim: true },
    lastName: { type: String, required: true, trim: true },
    email: { type: String, required: true, lowercase: true, trim: true },
    phone: { type: String, required: true, trim: true },
    gender: { type: String, enum: ["Male", "Female", "Other", ""], default: "" },
    dateOfBirth: { type: String, default: "", trim: true },
    currentLocation: { type: String, default: "", trim: true },
    hometown: { type: String, default: "", trim: true },

    careerPreferences: {
      preferredJobType: { type: String, default: "" },
      preferredLocation: { type: String, default: "" },
      availability: { type: String, default: "" },
    },

    education: { type: [profileItemSchema], default: [] },
    skills: { type: [String], default: [] },
    languages: { type: [profileItemSchema], default: [] },
    internships: { type: [profileItemSchema], default: [] },
    projects: { type: [profileItemSchema], default: [] },
    profileSummary: { type: String, default: "" },

    accomplishments: {
      certifications: { type: [profileItemSchema], default: [] },
      awards: { type: [profileItemSchema], default: [] },
      clubsCommittees: { type: [profileItemSchema], default: [] },
    },

    competitiveExams: { type: [profileItemSchema], default: [] },
    employment: { type: [profileItemSchema], default: [] },
    academicAchievements: { type: [profileItemSchema], default: [] },

    profileImage: { type: mongoose.Schema.Types.ObjectId, default: null },
    resume: { type: mongoose.Schema.Types.ObjectId, default: null },
    resumeName: { type: String, default: "" },
  },
  { timestamps: true },
);

candidateSchema.index({ email: 1, phone: 1 }, { unique: true });

module.exports = mongoose.model("Candidate", candidateSchema);
