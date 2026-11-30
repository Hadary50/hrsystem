const { JobPost, Applicant } = require('./recruitment.model');
const { sendSuccess, sendError, getPaginationParams, sendPaginated } = require('../../utils/response');

// Job Posts
exports.getJobs = async (req, res) => {
  try {
    const { status, department } = req.query;
    const query = {};
    if (status) query.status = status;
    if (department) query.department = department;

    const jobs = await JobPost.find(query).populate('department', 'name color').sort({ createdAt: -1 });
    
    // Aggregate applicant counts per job
    const jobsWithCounts = await Promise.all(jobs.map(async (job) => {
      const applicantCount = await Applicant.countDocuments({ job: job._id });
      return { ...job.toObject(), applicantCount };
    }));

    return sendSuccess(res, { jobs: jobsWithCounts });
  } catch (error) {
    return sendError(res, error.message, 500);
  }
};

exports.createJob = async (req, res) => {
  try {
    const job = await JobPost.create(req.body);
    return sendSuccess(res, { job }, 'تم نشر الوظيفة بنجاح', 201);
  } catch (error) {
    return sendError(res, error.message);
  }
};

exports.updateJobStatus = async (req, res) => {
  try {
    const job = await JobPost.findByIdAndUpdate(req.params.id, { status: req.body.status }, { new: true });
    if(!job) return sendError(res, 'الوظيفة غير موجودة', 404);
    return sendSuccess(res, { job }, 'تم تحديث حالة الوظيفة');
  } catch (error) {
    return sendError(res, error.message);
  }
};

// Applicants
exports.getApplicants = async (req, res) => {
  try {
    const { jobId, status } = req.query;
    const query = {};
    if (jobId) query.job = jobId;
    if (status) query.status = status;

    const applicants = await Applicant.find(query).populate('job', 'title').sort({ appliedAt: -1 });
    return sendSuccess(res, { applicants });
  } catch (error) {
    return sendError(res, error.message, 500);
  }
};

exports.apply = async (req, res) => {
  try {
    if (!req.file) return sendError(res, 'يرجى إرفاق السيرة الذاتية (CV)', 400);
    const applicant = await Applicant.create({
      ...req.body,
      cvUrl: `/uploads/documents/${req.file.filename}`,
    });
    return sendSuccess(res, { applicant }, 'تم تقديم الطلب بنجاح', 201);
  } catch (error) {
    return sendError(res, error.message);
  }
};

exports.updateApplicantStatus = async (req, res) => {
  try {
    const { status, rating, interviewerNotes } = req.body;
    const applicant = await Applicant.findByIdAndUpdate(
      req.params.id,
      { status, rating, interviewerNotes },
      { new: true }
    );
    if (!applicant) return sendError(res, 'المتقدم غير موجود', 404);
    return sendSuccess(res, { applicant }, 'تم تحديث حالة المتقدم (الكانبان)');
  } catch (error) {
    return sendError(res, error.message);
  }
};
