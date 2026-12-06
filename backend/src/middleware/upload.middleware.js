const multer = require('multer');
const path = require('path');
const fs = require('fs');
const { AppError } = require('./error.middleware');
const { UPLOAD } = require('../config/constants');

const ensureDir = (dir) => {
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
  }
};

const createStorage = (folder) =>
  multer.diskStorage({
    destination: (req, file, cb) => {
      const baseDir = process.env.VERCEL ? '/tmp' : path.join(__dirname, '..', '..');
      const uploadPath = path.join(baseDir, 'uploads', folder);
      ensureDir(uploadPath);
      cb(null, uploadPath);
    },
    filename: (req, file, cb) => {
      const uniqueSuffix = `${Date.now()}-${Math.round(Math.random() * 1e9)}`;
      const ext = path.extname(file.originalname);
      cb(null, `${uniqueSuffix}${ext}`);
    },
  });

const imageFilter = (req, file, cb) => {
  if (UPLOAD.ALLOWED_IMAGE_TYPES.includes(file.mimetype)) {
    cb(null, true);
  } else {
    cb(new AppError('يُسمح فقط بملفات الصور (JPEG, PNG, WebP)', 400), false);
  }
};

const excelFilter = (req, file, cb) => {
  if (UPLOAD.ALLOWED_EXCEL_TYPES.includes(file.mimetype) || file.originalname.match(/\.(xlsx|xls)$/)) {
    cb(null, true);
  } else {
    cb(new AppError('يُسمح فقط بملفات Excel (.xlsx, .xls)', 400), false);
  }
};

const docFilter = (req, file, cb) => {
  const allowed = [...UPLOAD.ALLOWED_DOC_TYPES, ...UPLOAD.ALLOWED_IMAGE_TYPES];
  if (allowed.includes(file.mimetype)) {
    cb(null, true);
  } else {
    cb(new AppError('نوع الملف غير مدعوم', 400), false);
  }
};

exports.uploadPhoto = multer({
  storage: createStorage('photos'),
  fileFilter: imageFilter,
  limits: { fileSize: UPLOAD.MAX_FILE_SIZE },
}).single('photo');

exports.uploadDocument = multer({
  storage: createStorage('documents'),
  fileFilter: docFilter,
  limits: { fileSize: UPLOAD.MAX_FILE_SIZE },
}).single('document');

exports.uploadExcel = multer({
  storage: createStorage('excel'),
  fileFilter: excelFilter,
  limits: { fileSize: 10 * 1024 * 1024 }, // 10MB for Excel
}).single('file');

const mdbFilter = (req, file, cb) => {
  if (file.originalname.match(/\.(mdb)$/i)) {
    cb(null, true);
  } else {
    cb(new AppError('يُسمح فقط بملفات MDB (.mdb)', 400), false);
  }
};

exports.uploadMdb = multer({
  storage: createStorage('mdb'),
  fileFilter: mdbFilter,
  limits: { fileSize: 50 * 1024 * 1024 }, // 50MB for MDB
}).single('file');
