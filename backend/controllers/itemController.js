import mongoose from 'mongoose';
import BorrowRequest from '../models/BorrowRequest.js';
import Item from '../models/Item.js';

const conditionOptions = ['New', 'Like New', 'Good', 'Fair'];
const availabilityOptions = ['Available', 'Unavailable'];
const editableFields = new Set([
  'title',
  'description',
  'category',
  'images',
  'condition',
  'location',
  'borrowingFee',
  'availabilityStatus',
]);
const ownerFields = 'name profileImage location';
const searchSortOptions = {
  newest: { createdAt: -1, _id: -1 },
  oldest: { createdAt: 1, _id: 1 },
  fee_asc: { borrowingFee: 1, _id: 1 },
  fee_desc: { borrowingFee: -1, _id: -1 },
};
const maxPageSize = 100;

const getRequestBody = (body) =>
  body && typeof body === 'object' && !Array.isArray(body) ? body : null;

const isHttpUrl = (value) => {
  try {
    const url = new URL(value);
    return url.protocol === 'http:' || url.protocol === 'https:';
  } catch {
    return false;
  }
};

const validateItemFields = (body, isCreate = false) => {
  const data = getRequestBody(body);
  if (!data) {
    return { error: 'Request body must be a JSON object.' };
  }

  const fields = Object.keys(data);
  const invalidField = fields.find((field) => !editableFields.has(field));
  if (invalidField) {
    return { error: `Field "${invalidField}" cannot be set.` };
  }

  if (isCreate) {
    for (const field of ['title', 'description', 'category']) {
      if (typeof data[field] !== 'string' || !data[field].trim()) {
        return { error: `${field} is required.` };
      }
    }
  } else if (fields.length === 0) {
    return { error: 'Provide at least one item field to update.' };
  }

  for (const field of ['title', 'description', 'category']) {
    if (
      Object.hasOwn(data, field) &&
      (typeof data[field] !== 'string' || !data[field].trim())
    ) {
      return { error: `${field} must be a non-empty string.` };
    }
  }

  if (Object.hasOwn(data, 'images')) {
    if (
      !Array.isArray(data.images) ||
      !data.images.every((image) => typeof image === 'string' && isHttpUrl(image))
    ) {
      return { error: 'Images must be an array of valid HTTP or HTTPS URLs.' };
    }
  }

  if (
    Object.hasOwn(data, 'condition') &&
    !conditionOptions.includes(data.condition)
  ) {
    return { error: `Condition must be one of: ${conditionOptions.join(', ')}.` };
  }

  if (
    Object.hasOwn(data, 'availabilityStatus') &&
    !availabilityOptions.includes(data.availabilityStatus)
  ) {
    return {
      error: `Availability status must be one of: ${availabilityOptions.join(', ')}.`,
    };
  }

  if (
    Object.hasOwn(data, 'borrowingFee') &&
    (typeof data.borrowingFee !== 'number' ||
      !Number.isFinite(data.borrowingFee) ||
      data.borrowingFee < 0)
  ) {
    return { error: 'Borrowing fee must be a non-negative number.' };
  }

  if (Object.hasOwn(data, 'location') && typeof data.location !== 'string') {
    return { error: 'Location must be a string.' };
  }

  return { data };
};

const sendItemError = (error, res, next) => {
  if (error.name === 'ValidationError' || error.name === 'CastError') {
    return res.status(400).json({ message: error.message });
  }
  return next(error);
};

const hasValidId = (id) => mongoose.isValidObjectId(id);

const escapeRegex = (value) => value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

const readTextQuery = (query, name, maxLength = 100) => {
  const value = query[name];
  if (value === undefined) {
    return { value: undefined };
  }
  if (typeof value !== 'string' || !value.trim()) {
    return { error: `${name} must be a non-empty string.` };
  }

  const normalizedValue = value.trim();
  if (normalizedValue.length > maxLength) {
    return { error: `${name} must not exceed ${maxLength} characters.` };
  }
  return { value: normalizedValue };
};

const readFeeQuery = (query, name) => {
  const value = query[name];
  if (value === undefined) {
    return { value: undefined };
  }
  if (typeof value !== 'string' || !/^\d+(?:\.\d+)?$/.test(value.trim())) {
    return { error: `${name} must be a non-negative number.` };
  }

  const number = Number(value);
  if (!Number.isFinite(number)) {
    return { error: `${name} must be a non-negative number.` };
  }
  return { value: number };
};

const readPositiveIntegerQuery = (query, name, defaultValue, maximum) => {
  const value = query[name];
  if (value === undefined) {
    return { value: defaultValue };
  }
  if (typeof value !== 'string' || !/^[1-9]\d*$/.test(value)) {
    return { error: `${name} must be a positive whole number.` };
  }

  const number = Number(value);
  if (!Number.isSafeInteger(number) || number > maximum) {
    return { error: `${name} must not exceed ${maximum}.` };
  }
  return { value: number };
};

export const searchItems = async (req, res, next) => {
  const { query } = req;
  const keyword = readTextQuery(query, 'keyword');
  const category = readTextQuery(query, 'category');
  const location = readTextQuery(query, 'location');
  const availabilityStatus = readTextQuery(query, 'availabilityStatus');
  const condition = readTextQuery(query, 'condition');
  const minFee = readFeeQuery(query, 'minFee');
  const maxFee = readFeeQuery(query, 'maxFee');
  const sort = readTextQuery(query, 'sort');
  const page = readPositiveIntegerQuery(query, 'page', 1, Number.MAX_SAFE_INTEGER);
  const limit = readPositiveIntegerQuery(query, 'limit', 10, maxPageSize);

  const parsedParameters = [
    keyword,
    category,
    location,
    availabilityStatus,
    condition,
    minFee,
    maxFee,
    sort,
    page,
    limit,
  ];
  const invalidParameter = parsedParameters.find((parameter) => parameter.error);
  if (invalidParameter) {
    return res.status(400).json({ message: invalidParameter.error });
  }

  if (
    availabilityStatus.value !== undefined &&
    !availabilityOptions.includes(availabilityStatus.value)
  ) {
    return res.status(400).json({
      message: `availabilityStatus must be one of: ${availabilityOptions.join(', ')}.`,
    });
  }
  if (condition.value !== undefined && !conditionOptions.includes(condition.value)) {
    return res.status(400).json({
      message: `condition must be one of: ${conditionOptions.join(', ')}.`,
    });
  }
  if (sort.value !== undefined && !Object.hasOwn(searchSortOptions, sort.value)) {
    return res.status(400).json({
      message: `sort must be one of: ${Object.keys(searchSortOptions).join(', ')}.`,
    });
  }
  if (
    minFee.value !== undefined &&
    maxFee.value !== undefined &&
    minFee.value > maxFee.value
  ) {
    return res.status(400).json({
      message: 'minFee must be less than or equal to maxFee.',
    });
  }

  const filter = {
    availabilityStatus: availabilityStatus.value || 'Available',
  };
  if (keyword.value !== undefined) {
    const keywordPattern = new RegExp(escapeRegex(keyword.value), 'i');
    filter.$or = [
      { title: keywordPattern },
      { description: keywordPattern },
      { category: keywordPattern },
    ];
  }
  if (category.value !== undefined) {
    filter.category = new RegExp(`^${escapeRegex(category.value)}$`, 'i');
  }
  if (location.value !== undefined) {
    filter.location = new RegExp(escapeRegex(location.value), 'i');
  }
  if (condition.value !== undefined) {
    filter.condition = condition.value;
  }
  if (minFee.value !== undefined || maxFee.value !== undefined) {
    filter.borrowingFee = {};
    if (minFee.value !== undefined) {
      filter.borrowingFee.$gte = minFee.value;
    }
    if (maxFee.value !== undefined) {
      filter.borrowingFee.$lte = maxFee.value;
    }
  }

  const sortOrder = searchSortOptions[sort.value || 'newest'];
  const skip = (page.value - 1) * limit.value;
  if (!Number.isSafeInteger(skip)) {
    return res.status(400).json({ message: 'page and limit are too large.' });
  }

  try {
    const [items, totalItems] = await Promise.all([
      Item.find(filter)
        .populate('owner', ownerFields)
        .sort(sortOrder)
        .skip(skip)
        .limit(limit.value),
      Item.countDocuments(filter),
    ]);

    return res.status(200).json({
      items,
      totalItems,
      currentPage: page.value,
      totalPages: Math.ceil(totalItems / limit.value),
    });
  } catch (error) {
    return next(error);
  }
};

export const addItem = async (req, res, next) => {
  const validated = validateItemFields(req.body, true);
  if (validated.error) {
    return res.status(400).json({ message: validated.error });
  }

  try {
    const item = await Item.create({
      ...validated.data,
      owner: req.user.id,
    });

    return res.status(201).json({
      message: 'Item listed successfully.',
      item,
    });
  } catch (error) {
    return sendItemError(error, res, next);
  }
};

export const getAllItems = async (req, res, next) => {
  try {
    const items = await Item.find({ availabilityStatus: 'Available' })
      .populate('owner', ownerFields)
      .sort({ createdAt: -1 });

    return res.status(200).json({ items });
  } catch (error) {
    return next(error);
  }
};

export const getSingleItem = async (req, res, next) => {
  if (!hasValidId(req.params.id)) {
    return res.status(400).json({ message: 'Invalid item ID.' });
  }

  try {
    const item = await Item.findById(req.params.id).populate('owner', ownerFields);
    if (!item) {
      return res.status(404).json({ message: 'Item not found.' });
    }

    return res.status(200).json({ item });
  } catch (error) {
    return sendItemError(error, res, next);
  }
};

export const updateItem = async (req, res, next) => {
  if (!hasValidId(req.params.id)) {
    return res.status(400).json({ message: 'Invalid item ID.' });
  }

  const validated = validateItemFields(req.body);
  if (validated.error) {
    return res.status(400).json({ message: validated.error });
  }

  try {
    const item = await Item.findById(req.params.id);
    if (!item) {
      return res.status(404).json({ message: 'Item not found.' });
    }
    if (item.owner.toString() !== req.user.id) {
      return res.status(403).json({ message: 'You can only update your own items.' });
    }

    if (
      validated.data.availabilityStatus === 'Available' &&
      item.availabilityStatus !== 'Available'
    ) {
      const now = new Date();
      const activeBooking = await BorrowRequest.exists({
        item: item._id,
        status: { $in: ['Accepted', 'Borrowed', 'ReturnRequested'] },
        startDate: { $lte: now },
        endDate: { $gte: now },
      });
      if (activeBooking) {
        return res.status(409).json({
          message: 'Cannot mark the item available while it is currently booked.',
        });
      }
    }

    Object.assign(item, validated.data);
    await item.save();

    return res.status(200).json({
      message: 'Item updated successfully.',
      item,
    });
  } catch (error) {
    return sendItemError(error, res, next);
  }
};

export const deleteItem = async (req, res, next) => {
  if (!hasValidId(req.params.id)) {
    return res.status(400).json({ message: 'Invalid item ID.' });
  }

  try {
    const item = await Item.findById(req.params.id);
    if (!item) {
      return res.status(404).json({ message: 'Item not found.' });
    }
    if (item.owner.toString() !== req.user.id) {
      return res.status(403).json({ message: 'You can only delete your own items.' });
    }

    await item.deleteOne();
    return res.status(200).json({ message: 'Item deleted successfully.' });
  } catch (error) {
    return sendItemError(error, res, next);
  }
};

export const getMyItems = async (req, res, next) => {
  try {
    const items = await Item.find({ owner: req.user.id })
      .populate('owner', ownerFields)
      .sort({ createdAt: -1 });

    return res.status(200).json({ items });
  } catch (error) {
    return next(error);
  }
};
