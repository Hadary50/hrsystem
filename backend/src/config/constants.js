module.exports = {
  ROLES: {
    SUPER_ADMIN: 'super_admin',
    ADMIN: 'admin',
    HR: 'hr',
    ACCOUNTANT: 'accountant',
    SALES: 'sales',
    WAREHOUSE: 'warehouse',
    MANAGER: 'manager',
    EMPLOYEE: 'employee',
  },

  LEAVE_TYPES: ['annual', 'sick', 'emergency', 'unpaid'],

  ATTENDANCE_STATUS: {
    PRESENT: 'present',
    ABSENT: 'absent',
    LATE: 'late',
    HALF_DAY: 'half_day',
    ON_LEAVE: 'on_leave',
    HOLIDAY: 'holiday',
  },

  CURRENCIES: {
    EGP: { symbol: 'ج.م', name: 'Egyptian Pound' },
    USD: { symbol: '$', name: 'US Dollar' },
    SAR: { symbol: 'ر.س', name: 'Saudi Riyal' },
    AED: { symbol: 'د.إ', name: 'UAE Dirham' },
  },

  PAGINATION: {
    DEFAULT_PAGE: 1,
    DEFAULT_LIMIT: 10,
    MAX_LIMIT: 100,
  },

  JWT: {
    ACCESS_EXPIRES: '15m',
    REFRESH_EXPIRES: '7d',
  },

  UPLOAD: {
    MAX_FILE_SIZE: 5 * 1024 * 1024, // 5MB
    ALLOWED_IMAGE_TYPES: ['image/jpeg', 'image/png', 'image/webp'],
    ALLOWED_DOC_TYPES: ['application/pdf', 'application/msword', 'application/vnd.openxmlformats-officedocument.wordprocessingml.document'],
    ALLOWED_EXCEL_TYPES: ['application/vnd.ms-excel', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'],
  },

  WORKING_HOURS: {
    START: '09:00',
    END: '17:00',
    GRACE_PERIOD: 15, // minutes
  },
};
