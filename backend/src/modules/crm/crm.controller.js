const { Customer, Lead } = require('./crm.model');
const { sendSuccess, sendError, getPaginationParams, sendPaginated } = require('../../utils/response');

// Customers
exports.getCustomers = async (req, res) => {
  try {
    const { page, limit, skip } = getPaginationParams(req.query);
    const { search } = req.query;
    
    const query = {};
    if (search) {
      query.$or = [
        { name: new RegExp(search, 'i') },
        { email: new RegExp(search, 'i') },
        { company: new RegExp(search, 'i') }
      ];
    }
    // If not admin/sales_manager, only show assigned customers
    if (!['super_admin', 'admin', 'sales_manager'].includes(req.user.role)) {
      query.assignedTo = req.user._id;
    }

    const [customers, total] = await Promise.all([
      Customer.find(query).populate('assignedTo', 'name').skip(skip).limit(limit).sort({ createdAt: -1 }),
      Customer.countDocuments(query),
    ]);

    return sendPaginated(res, customers, total, page, limit, 'تم جلب العملاء');
  } catch (error) {
    return sendError(res, error.message, 500);
  }
};

exports.createCustomer = async (req, res) => {
  try {
    const customer = await Customer.create({ ...req.body, assignedTo: req.body.assignedTo || req.user._id });
    return sendSuccess(res, { customer }, 'تمت إضافة العميل بنجاح', 201);
  } catch (error) {
    return sendError(res, error.message);
  }
};

// Leads
exports.getLeads = async (req, res) => {
  try {
    const query = {};
    if (!['super_admin', 'admin', 'sales_manager'].includes(req.user.role)) {
      query.assignedTo = req.user._id;
    }

    const leads = await Lead.find(query)
      .populate('customer', 'name company')
      .populate('assignedTo', 'name')
      .sort({ createdAt: -1 });
    
    return sendSuccess(res, { leads });
  } catch (error) {
    return sendError(res, error.message, 500);
  }
};

exports.createLead = async (req, res) => {
  try {
    const lead = await Lead.create({ ...req.body, assignedTo: req.body.assignedTo || req.user._id });
    return sendSuccess(res, { lead }, 'تم إضافة الفرصة بنجاح', 201);
  } catch (error) {
    return sendError(res, error.message);
  }
};

exports.updateLeadStatus = async (req, res) => {
  try {
    const lead = await Lead.findByIdAndUpdate(req.params.id, { status: req.body.status }, { new: true });
    if(!lead) return sendError(res, 'الفرصة غير موجودة', 404);
    return sendSuccess(res, { lead }, 'تم تحديث حالة الفرصة');
  } catch (error) {
    return sendError(res, error.message);
  }
};
