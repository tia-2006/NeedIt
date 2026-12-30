import mongoose from 'mongoose';
import User from '../models/User.js';

const privateProfileFields = 'name email phone location profileImage createdAt';
const publicProfileFields = 'name location profileImage createdAt';
const editableFields = new Set(['name', 'phone', 'location', 'profileImage']);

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

const publicProfileResponse = (user) => ({
  id: user._id.toString(),
  name: user.name,
  location: user.location,
  profileImage: user.profileImage,
  createdAt: user.createdAt,
});

const privateProfileResponse = (user) => ({
  ...publicProfileResponse(user),
  email: user.email,
  phone: user.phone,
});

export const getMyProfile = async (req, res, next) => {
  try {
    const user = await User.findById(req.user.id).select(privateProfileFields);
    if (!user) {
      return res.status(404).json({ message: 'User not found.' });
    }

    return res.status(200).json({ user: privateProfileResponse(user) });
  } catch (error) {
    return next(error);
  }
};

export const updateMyProfile = async (req, res, next) => {
  const body = getRequestBody(req.body);
  if (!body) {
    return res.status(400).json({ message: 'Request body must be a JSON object.' });
  }

  const fields = Object.keys(body);
  const invalidField = fields.find((field) => !editableFields.has(field));
  if (invalidField) {
    return res.status(400).json({ message: `Field "${invalidField}" cannot be updated.` });
  }
  if (fields.length === 0) {
    return res.status(400).json({ message: 'Provide at least one profile field to update.' });
  }

  const updates = {};
  for (const field of fields) {
    if (typeof body[field] !== 'string') {
      return res.status(400).json({ message: `${field} must be a string.` });
    }
    updates[field] = body[field].trim();
  }

  if (Object.hasOwn(updates, 'name')) {
    if (!updates.name) {
      return res.status(400).json({ message: 'Name must not be empty.' });
    }
    if (updates.name.length > 100) {
      return res.status(400).json({ message: 'Name must not exceed 100 characters.' });
    }
  }
  if (Object.hasOwn(updates, 'phone') && updates.phone.length > 32) {
    return res.status(400).json({ message: 'Phone must not exceed 32 characters.' });
  }
  if (
    Object.hasOwn(updates, 'phone') &&
    updates.phone &&
    (!/^[+]?[0-9\s().-]+$/.test(updates.phone) ||
      updates.phone.replace(/\D/g, '').length < 7 ||
      updates.phone.replace(/\D/g, '').length > 15)
  ) {
    return res.status(400).json({ message: 'Enter a valid phone number.' });
  }
  if (Object.hasOwn(updates, 'location') && updates.location.length > 120) {
    return res.status(400).json({ message: 'Location must not exceed 120 characters.' });
  }
  if (
    Object.hasOwn(updates, 'profileImage') &&
    updates.profileImage &&
    (updates.profileImage.length > 2048 || !isHttpUrl(updates.profileImage))
  ) {
    return res.status(400).json({
      message: 'Profile image must be a valid HTTP or HTTPS URL.',
    });
  }

  try {
    const user = await User.findByIdAndUpdate(
      req.user.id,
      { $set: updates },
      { new: true, runValidators: true }
    ).select(privateProfileFields);
    if (!user) {
      return res.status(404).json({ message: 'User not found.' });
    }

    return res.status(200).json({
      message: 'Profile updated successfully.',
      user: privateProfileResponse(user),
    });
  } catch (error) {
    if (error.name === 'ValidationError' || error.name === 'CastError') {
      return res.status(400).json({ message: error.message });
    }
    return next(error);
  }
};

export const getPublicProfile = async (req, res, next) => {
  if (!mongoose.isValidObjectId(req.params.id)) {
    return res.status(400).json({ message: 'Invalid user ID.' });
  }

  try {
    const user = await User.findById(req.params.id).select(publicProfileFields);
    if (!user) {
      return res.status(404).json({ message: 'User not found.' });
    }

    return res.status(200).json({
      user: publicProfileResponse(user),
    });
  } catch (error) {
    return next(error);
  }
};
