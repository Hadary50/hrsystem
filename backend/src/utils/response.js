exports.sendSuccess = (res, data = {}, message = 'تمت العملية بنجاح', statusCode = 200) => {
  return res.status(statusCode).json({
    success: true,
    message,
    ...data,
  });
};

exports.sendError = (res, message = 'حدث خطأ', statusCode = 400, errors = null) => {
  return res.status(statusCode).json({
    success: false,
    message,
    ...(errors && { errors }),
  });
};

exports.sendPaginated = (res, data, total, page, limit, message = 'تم جلب البيانات بنجاح') => {
  return res.status(200).json({
    success: true,
    message,
    data,
    pagination: {
      total,
      page: parseInt(page),
      limit: parseInt(limit),
      pages: Math.ceil(total / limit),
    },
  });
};

exports.getPaginationParams = (query) => {
  const page = Math.max(1, parseInt(query.page) || 1);
  const limit = Math.min(100, Math.max(1, parseInt(query.limit) || 10));
  const skip = (page - 1) * limit;
  return { page, limit, skip };
};

exports.buildSearchQuery = (searchTerm, fields) => {
  if (!searchTerm) return {};
  const regex = new RegExp(searchTerm, 'i');
  return {
    $or: fields.map((field) => ({ [field]: regex })),
  };
};
