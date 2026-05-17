import { Request, Response, NextFunction } from 'express';
import mongoose from 'mongoose';
import Lead from '../models/Lead';
import User, { UserRole } from '../models/User';
import ErrorResponse from '../utils/errorResponse';
import { Parser } from 'json2csv';

export const getLeads = async (req: Request, res: Response, next: NextFunction) => {
  try {
    let query;
    // 1. Initialize filters
    const finalFilters: any = {};

    // 2. Role based access - ALWAYS apply this if not admin
    if (req.user.role !== UserRole.ADMIN) {
      finalFilters.createdBy = req.user._id;
    }

    res.setHeader('Cache-Control', 'no-cache, no-store, must-revalidate');
    res.setHeader('Pragma', 'no-cache');
    res.setHeader('Expires', '0');

    // 3. Add other filters from query params (status, source)
    const queryObj = { ...req.query };
    const excludeFields = ['select', 'sort', 'page', 'limit', 'search'];
    excludeFields.forEach(el => delete queryObj[el]);
    
    // Merge status/source into finalFilters
    Object.assign(finalFilters, JSON.parse(JSON.stringify(queryObj).replace(/\b(gt|gte|lt|lte|in)\b/g, match => `$${match}`)));

    // 4. Handle search
    if (req.query.search) {
      const search = req.query.search as string;
      finalFilters.$or = [
        { name: { $regex: search, $options: 'i' } },
        { email: { $regex: search, $options: 'i' } }
      ];
    }

    // 5. Build and execute query
    query = Lead.find(finalFilters).populate('createdBy', 'name');

    // Select Fields
    if (req.query.select) {
      const fields = (req.query.select as string).split(',').join(' ');
      query = query.select(fields);
    }

    // Sort
    if (req.query.sort) {
      const sortBy = (req.query.sort as string).split(',').join(' ');
      query = query.sort(sortBy);
    } else {
      query = query.sort('-createdAt');
    }

    // Pagination
    const page = parseInt(req.query.page as string, 10) || 1;
    const limit = parseInt(req.query.limit as string, 10) || 10;
    const startIndex = (page - 1) * limit;
    const endIndex = page * limit;
    const total = await Lead.countDocuments(finalFilters);

    query = query.skip(startIndex).limit(limit);

    // Executing query
    const leads = await query;

    // Pagination result
    const pagination: any = {};

    if (endIndex < total) {
      pagination.next = {
        page: page + 1,
        limit,
      };
    }

    if (startIndex > 0) {
      pagination.prev = {
        page: page - 1,
        limit,
      };
    }

    res.status(200).json({
      success: true,
      count: leads.length,
      total,
      pagination,
      debug: {
        role: req.user.role,
        id: req.user._id,
        filters: finalFilters
      },
      data: leads,
    });
  } catch (err) {
    next(err);
  }
};

export const getLead = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const lead = await Lead.findById(req.params.id);

    if (!lead) {
      return next(new ErrorResponse(`Lead not found with id of ${req.params.id}`, 404));
    }

    // Make sure user is lead owner
    if (lead.createdBy.toString() !== req.user.id && req.user.role !== 'ADMIN') {
      return next(new ErrorResponse(`User ${req.user.id} is not authorized to access this lead`, 401));
    }

    res.status(200).json({ success: true, data: lead });
  } catch (err) {
    next(err);
  }
};
export const createLead = async (req: Request, res: Response, next: NextFunction) => {
  try {
    // Add user to req.body
    req.body.createdBy = req.user.id;

    const lead = await Lead.create(req.body);

    res.status(201).json({ success: true, data: lead });
  } catch (err) {
    next(err);
  }
};

export const updateLead = async (req: Request, res: Response, next: NextFunction) => {
  try {
    let lead = await Lead.findById(req.params.id);

    if (!lead) {
      return next(new ErrorResponse(`Lead not found with id of ${req.params.id}`, 404));
    }

    if (lead.createdBy.toString() !== req.user.id && req.user.role !== 'ADMIN') {
      return next(new ErrorResponse(`User ${req.user.id} is not authorized to update this lead`, 401));
    }

    lead = await Lead.findByIdAndUpdate(req.params.id, req.body, {
      new: true,
      runValidators: true,
    });

    res.status(200).json({ success: true, data: lead });
  } catch (err) {
    next(err);
  }
};

export const deleteLead = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const lead = await Lead.findById(req.params.id);

    if (!lead) {
      return next(new ErrorResponse(`Lead not found with id of ${req.params.id}`, 404));
    }

    if (lead.createdBy.toString() !== req.user.id && req.user.role !== 'ADMIN') {
      return next(new ErrorResponse(`User ${req.user.id} is not authorized to delete this lead`, 401));
    }

    await lead.deleteOne();

    res.status(200).json({ success: true, data: {} });
  } catch (err) {
    next(err);
  }
};

export const exportLeads = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const reqQuery = { ...req.query };
    const removeFields = ['select', 'sort', 'page', 'limit', 'search'];
    removeFields.forEach((param) => delete reqQuery[param]);
    
    // Role based access
    if (req.user.role !== 'ADMIN') {
      reqQuery.createdBy = req.user._id;
    }

    // Handle search in export too
    let finalFilters = { ...reqQuery };
    if (req.query.search) {
      const search = req.query.search as string;
      finalFilters = {
        ...finalFilters,
        $or: [
          { name: { $regex: search, $options: 'i' } },
          { email: { $regex: search, $options: 'i' } }
        ]
      } as any;
    }

    let query = Lead.find(finalFilters);

    const leads = await query.lean();
    
    const formattedLeads = leads.map((lead: any) => ({
      ...lead,
      createdAt: new Date(lead.createdAt).toLocaleString('en-IN', {
        timeZone: 'Asia/Kolkata',
        dateStyle: 'medium',
        timeStyle: 'medium',
      }),
    }));

    const fields = ['name', 'email', 'status', 'source', 'createdAt'];
    const json2csvParser = new Parser({ fields });
    const csv = json2csvParser.parse(formattedLeads);

    res.header('Content-Type', 'text/csv');
    res.attachment('leads.csv');
    return res.send(csv);
  } catch (err) {
    next(err);
  }
};

export const deleteLeads = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { ids } = req.body;
    if (!ids || !Array.isArray(ids)) {
      return next(new ErrorResponse('Please provide an array of lead IDs', 400));
    }

    const filter: any = { _id: { $in: ids } };

    // Role based protection
    if (req.user.role !== 'ADMIN') {
      filter.createdBy = req.user._id;
    }

    const result = await Lead.deleteMany(filter);

    res.status(200).json({ success: true, count: result.deletedCount, data: {} });
  } catch (err) {
    next(err);
  }
};
