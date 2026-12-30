import mongoose from 'mongoose';
import BorrowRequest from '../models/BorrowRequest.js';
import Item from '../models/Item.js';
import {
  bookingDatesOverlap,
  getBookingOverlapFilter,
  parseBookingDateRange,
} from '../utils/bookingDates.js';

const ownerFields = 'name profileImage location';
const itemFields =
  'title description category images condition location borrowingFee availabilityStatus createdAt';

const requestBody = (body) =>
  body && typeof body === 'object' && !Array.isArray(body) ? body : null;

const validId = (id) => mongoose.isValidObjectId(id);

const populateRequest = (request) =>
  request.populate([
    { path: 'item', select: itemFields },
    { path: 'borrower', select: ownerFields },
    { path: 'owner', select: ownerFields },
  ]);

const getOverlappingReservationStatuses = async (item, startDate, endDate) => {
  const requestedRange = { startDate, endDate };
  const reservations = (item.acceptedBookings || []).filter((booking) =>
    bookingDatesOverlap(booking, requestedRange)
  );
  if (reservations.length === 0) {
    return [];
  }

  const requests = await BorrowRequest.find({
    _id: { $in: reservations.map((booking) => booking.requestId) },
  }).select('status');
  const statusById = new Map(
    requests.map((request) => [request._id.toString(), request.status])
  );

  return reservations.map((reservation) => ({
    reservation,
    status: statusById.get(reservation.requestId.toString()),
  }));
};

const removeInactiveReservations = async (item, startDate, endDate) => {
  const reservations = await getOverlappingReservationStatuses(
    item,
    startDate,
    endDate
  );
  const inactiveRequestIds = reservations
    .filter(({ status }) => ['Rejected', 'Cancelled', 'Returned'].includes(status))
    .map(({ reservation }) => reservation.requestId);

  if (inactiveRequestIds.length > 0) {
    await Item.updateOne(
      { _id: item._id },
      { $pull: { acceptedBookings: { requestId: { $in: inactiveRequestIds } } } }
    );
  }
};

export const createBorrowRequest = async (req, res, next) => {
  const data = requestBody(req.body);
  if (!data) {
    return res.status(400).json({ message: 'Request body must be a JSON object.' });
  }

  const invalidField = Object.keys(data).find(
    (field) => !['item', 'startDate', 'endDate', 'message'].includes(field)
  );
  if (invalidField) {
    return res.status(400).json({ message: `Field "${invalidField}" cannot be set.` });
  }

  if (typeof data.item !== 'string' || !validId(data.item)) {
    return res.status(400).json({ message: 'A valid item ID is required.' });
  }

  const dateRange = parseBookingDateRange(data.startDate, data.endDate);
  if (dateRange.error) {
    return res.status(400).json({ message: dateRange.error });
  }
  const { startDate, endDate } = dateRange;

  if (data.message !== undefined && typeof data.message !== 'string') {
    return res.status(400).json({ message: 'Message must be a string.' });
  }
  if (typeof data.message === 'string' && data.message.length > 1000) {
    return res.status(400).json({ message: 'Message must not exceed 1000 characters.' });
  }

  try {
    const item = await Item.findById(data.item).select(
      'owner availabilityStatus +acceptedBookings'
    );
    if (!item) {
      return res.status(404).json({ message: 'Item not found.' });
    }
    if (item.owner.toString() === req.user.id) {
      return res.status(403).json({ message: 'You cannot request your own item.' });
    }
    if (item.availabilityStatus !== 'Available') {
      return res.status(409).json({ message: 'This item is unavailable.' });
    }

    const overlap = getBookingOverlapFilter(startDate, endDate);
    const [existingAcceptedRequest, duplicateRequest] = await Promise.all([
      BorrowRequest.exists({
        item: item._id,
        status: { $in: ['Accepted', 'Borrowed', 'ReturnRequested'] },
        ...overlap,
      }),
      BorrowRequest.exists({
        item: item._id,
        borrower: req.user.id,
        status: 'Pending',
        ...overlap,
      }),
    ]);
    const existingReservation = await hasOverlappingActiveReservation(
      item,
      startDate,
      endDate
    );

    if (existingAcceptedRequest || existingReservation) {
      return res.status(409).json({
        message: 'This item already has an accepted booking during those dates.',
      });
    }
    if (duplicateRequest) {
      return res.status(409).json({
        message: 'You already have an overlapping pending request for this item.',
      });
    }

    const borrowRequest = await BorrowRequest.create({
      item: item._id,
      borrower: req.user.id,
      owner: item.owner,
      startDate,
      endDate,
      message: data.message,
    });

    await populateRequest(borrowRequest);
    return res.status(201).json({
      message: 'Borrow request created successfully.',
      request: borrowRequest,
    });
  } catch (error) {
    if (error.name === 'ValidationError' || error.name === 'CastError') {
      return res.status(400).json({ message: error.message });
    }
    return next(error);
  }
};

export const getMyBorrowRequests = async (req, res, next) => {
  try {
    const requests = await BorrowRequest.find({ borrower: req.user.id })
      .populate({ path: 'item', select: itemFields })
      .populate({ path: 'owner', select: ownerFields })
      .sort({ createdAt: -1 });

    return res.status(200).json({ requests });
  } catch (error) {
    return next(error);
  }
};

export const getReceivedBorrowRequests = async (req, res, next) => {
  try {
    const requests = await BorrowRequest.find({ owner: req.user.id })
      .populate({ path: 'item', select: itemFields })
      .populate({ path: 'borrower', select: ownerFields })
      .sort({ createdAt: -1 });

    return res.status(200).json({ requests });
  } catch (error) {
    return next(error);
  }
};

const hasOverlappingActiveReservation = async (item, startDate, endDate) => {
  const reservations = await getOverlappingReservationStatuses(
    item,
    startDate,
    endDate
  );
  return reservations.some(
    ({ status }) =>
      !status ||
      ['Pending', 'Accepted', 'Borrowed', 'ReturnRequested'].includes(status)
  );
};

export const checkItemAvailability = async (req, res, next) => {
  if (!validId(req.params.itemId)) {
    return res.status(400).json({ success: false, message: 'Invalid item ID.' });
  }

  const dateRange = parseBookingDateRange(
    req.query.startDate,
    req.query.endDate
  );
  if (dateRange.error) {
    return res.status(400).json({ success: false, message: dateRange.error });
  }

  try {
    const item = await Item.findById(req.params.itemId).select(
      'availabilityStatus +acceptedBookings'
    );
    if (!item) {
      return res.status(404).json({ success: false, message: 'Item not found.' });
    }
    if (item.availabilityStatus !== 'Available') {
      return res.status(200).json({
        success: true,
        available: false,
        message: 'Item is unavailable.',
      });
    }

    const overlap = getBookingOverlapFilter(
      dateRange.startDate,
      dateRange.endDate
    );
    const acceptedRequest = await BorrowRequest.exists({
      item: item._id,
      status: { $in: ['Accepted', 'Borrowed', 'ReturnRequested'] },
      ...overlap,
    });
    const reserved = await hasOverlappingActiveReservation(
      item,
      dateRange.startDate,
      dateRange.endDate
    );

    if (acceptedRequest || reserved) {
      return res.status(200).json({
        success: true,
        available: false,
        message: 'Item is already booked during the selected dates.',
      });
    }

    return res.status(200).json({
      success: true,
      available: true,
      message: 'Item is available for the selected dates.',
    });
  } catch (error) {
    return next(error);
  }
};

export const getItemBookingCalendar = async (req, res, next) => {
  if (!validId(req.params.itemId)) {
    return res.status(400).json({ success: false, message: 'Invalid item ID.' });
  }

  try {
    const item = await Item.findById(req.params.itemId).select(
      'availabilityStatus +acceptedBookings'
    );
    if (!item) {
      return res.status(404).json({ success: false, message: 'Item not found.' });
    }

    const reservations = item.acceptedBookings || [];
    const requestIds = reservations.map((booking) => booking.requestId);
    const bookingRequests = await BorrowRequest.find({
      item: item._id,
      $or: [
        { status: { $in: ['Accepted', 'Borrowed', 'ReturnRequested', 'Returned'] } },
        { _id: { $in: requestIds } },
      ],
    }).select('startDate endDate status');

    const requestsById = new Map(
      bookingRequests.map((request) => [request._id.toString(), request])
    );
    const bookings = new Map();

    for (const request of bookingRequests) {
      if (
        ['Accepted', 'Borrowed', 'ReturnRequested', 'Returned'].includes(
          request.status
        )
      ) {
        bookings.set(request._id.toString(), {
          startDate: request.startDate,
          endDate: request.endDate,
        });
      }
    }

    for (const reservation of reservations) {
      const requestId = reservation.requestId.toString();
      const request = requestsById.get(requestId);
      if (
        !request ||
        ['Pending', 'Accepted', 'Borrowed', 'ReturnRequested'].includes(
          request.status
        )
      ) {
        bookings.set(requestId, {
          startDate: reservation.startDate,
          endDate: reservation.endDate,
        });
      }
    }

    const calendarBookings = [...bookings.values()].sort(
      (left, right) => left.startDate - right.startDate
    );

    return res.status(200).json({
      success: true,
      itemId: item._id,
      availabilityStatus: item.availabilityStatus,
      bookings: calendarBookings,
    });
  } catch (error) {
    return next(error);
  }
};

export const acceptBorrowRequest = async (req, res, next) => {
  if (!validId(req.params.id)) {
    return res.status(400).json({ message: 'Invalid borrow request ID.' });
  }

  try {
    const borrowRequest = await BorrowRequest.findById(req.params.id);
    if (!borrowRequest) {
      return res.status(404).json({ message: 'Borrow request not found.' });
    }
    if (borrowRequest.owner.toString() !== req.user.id) {
      return res.status(403).json({ message: 'Only the item owner can accept this request.' });
    }
    if (borrowRequest.status !== 'Pending') {
      return res.status(409).json({ message: 'Only pending requests can be accepted.' });
    }

    const item = await Item.findById(borrowRequest.item).select(
      'owner availabilityStatus +acceptedBookings'
    );
    if (!item) {
      return res.status(404).json({ message: 'The requested item no longer exists.' });
    }
    if (item.owner.toString() !== borrowRequest.owner.toString()) {
      return res.status(409).json({ message: 'The item owner has changed.' });
    }
    if (item.availabilityStatus !== 'Available') {
      return res.status(409).json({ message: 'This item is unavailable.' });
    }

    const overlap = getBookingOverlapFilter(
      borrowRequest.startDate,
      borrowRequest.endDate
    );
    await removeInactiveReservations(
      item,
      borrowRequest.startDate,
      borrowRequest.endDate
    );
    const existingAcceptedRequest = await BorrowRequest.exists({
      item: borrowRequest.item,
      _id: { $ne: borrowRequest._id },
      status: { $in: ['Accepted', 'Borrowed', 'ReturnRequested'] },
      ...overlap,
    });
    if (existingAcceptedRequest) {
      return res.status(409).json({
        message: 'Another request has already been accepted for overlapping dates.',
      });
    }

    const existingReservation = await Item.exists({
      _id: item._id,
      acceptedBookings: {
        $elemMatch: { requestId: borrowRequest._id },
      },
    });

    if (!existingReservation) {
      const reservedItem = await Item.findOneAndUpdate(
        {
          _id: item._id,
          availabilityStatus: 'Available',
          acceptedBookings: { $not: { $elemMatch: overlap } },
        },
        {
          $addToSet: {
            acceptedBookings: {
              requestId: borrowRequest._id,
              startDate: borrowRequest.startDate,
              endDate: borrowRequest.endDate,
            },
          },
        },
        { returnDocument: 'after', runValidators: true }
      );

      if (!reservedItem) {
        return res.status(409).json({
          message: 'Another request has already been accepted for overlapping dates.',
        });
      }
    }

    const acceptedRequest = await BorrowRequest.findOneAndUpdate(
      {
        _id: borrowRequest._id,
        owner: req.user.id,
        status: 'Pending',
      },
      { $set: { status: 'Accepted' } },
      { returnDocument: 'after', runValidators: true }
    );

    if (!acceptedRequest) {
      const latestRequest = await BorrowRequest.findById(borrowRequest._id);
      if (!latestRequest || latestRequest.status !== 'Accepted') {
        await Item.updateOne(
          { _id: item._id },
          { $pull: { acceptedBookings: { requestId: borrowRequest._id } } }
        );
      }
      return res.status(409).json({
        message: latestRequest
          ? `This request is already ${latestRequest.status.toLowerCase()}.`
          : 'Borrow request no longer exists.',
      });
    }

    await populateRequest(acceptedRequest);
    return res.status(200).json({
      message: 'Borrow request accepted.',
      request: acceptedRequest,
    });
  } catch (error) {
    if (error.name === 'ValidationError' || error.name === 'CastError') {
      return res.status(400).json({ message: error.message });
    }
    return next(error);
  }
};

const changePendingRequestStatus = async (
  req,
  res,
  next,
  actorField,
  status,
  action
) => {
  if (!validId(req.params.id)) {
    return res.status(400).json({ message: 'Invalid borrow request ID.' });
  }

  try {
    const borrowRequest = await BorrowRequest.findById(req.params.id);
    if (!borrowRequest) {
      return res.status(404).json({ message: 'Borrow request not found.' });
    }
    if (borrowRequest[actorField].toString() !== req.user.id) {
      const role = actorField === 'owner' ? 'item owner' : 'borrower';
      return res
        .status(403)
        .json({ message: `Only the ${role} can ${action} this request.` });
    }
    if (borrowRequest.status !== 'Pending') {
      return res.status(409).json({
        message: `Only pending requests can be ${status.toLowerCase()}.`,
      });
    }

    const updatedRequest = await BorrowRequest.findOneAndUpdate(
      {
        _id: borrowRequest._id,
        [actorField]: req.user.id,
        status: 'Pending',
      },
      { $set: { status } },
      { returnDocument: 'after', runValidators: true }
    );

    if (!updatedRequest) {
      return res.status(409).json({
        message: 'This request has already been handled.',
      });
    }

    await populateRequest(updatedRequest);
    return res.status(200).json({
      message: `Borrow request ${status.toLowerCase()}.`,
      request: updatedRequest,
    });
  } catch (error) {
    if (error.name === 'ValidationError' || error.name === 'CastError') {
      return res.status(400).json({ message: error.message });
    }
    return next(error);
  }
};

export const rejectBorrowRequest = (req, res, next) =>
  changePendingRequestStatus(req, res, next, 'owner', 'Rejected', 'reject');

export const cancelBorrowRequest = (req, res, next) =>
  changePendingRequestStatus(req, res, next, 'borrower', 'Cancelled', 'cancel');

const changeBorrowLifecycleStatus = async (
  req,
  res,
  next,
  { actorField, currentStatus, nextStatus, timestampField, role, message }
) => {
  if (!validId(req.params.id)) {
    return res.status(400).json({ message: 'Invalid borrow request ID.' });
  }

  try {
    const borrowRequest = await BorrowRequest.findById(req.params.id);
    if (!borrowRequest) {
      return res.status(404).json({ message: 'Borrow request not found.' });
    }
    if (borrowRequest[actorField].toString() !== req.user.id) {
      return res.status(403).json({ message: `Only the ${role} can ${message.toLowerCase()}.` });
    }
    if (borrowRequest.status !== currentStatus) {
      return res.status(409).json({
        message: `Only ${currentStatus} requests can transition to ${nextStatus}.`,
      });
    }

    const updatedRequest = await BorrowRequest.findOneAndUpdate(
      {
        _id: borrowRequest._id,
        [actorField]: req.user.id,
        status: currentStatus,
      },
      {
        $set: {
          status: nextStatus,
          [timestampField]: new Date(),
        },
      },
      { returnDocument: 'after', runValidators: true }
    );

    if (!updatedRequest) {
      return res.status(409).json({
        message: 'This request has already changed.',
      });
    }

    await populateRequest(updatedRequest);
    return res.status(200).json({ message, request: updatedRequest });
  } catch (error) {
    if (error.name === 'ValidationError' || error.name === 'CastError') {
      return res.status(400).json({ message: error.message });
    }
    return next(error);
  }
};

export const markBorrowed = (req, res, next) =>
  changeBorrowLifecycleStatus(req, res, next, {
    actorField: 'owner',
    currentStatus: 'Accepted',
    nextStatus: 'Borrowed',
    timestampField: 'borrowedAt',
    role: 'item owner',
    message: 'Borrowing marked as started.',
  });

export const requestReturn = (req, res, next) =>
  changeBorrowLifecycleStatus(req, res, next, {
    actorField: 'borrower',
    currentStatus: 'Borrowed',
    nextStatus: 'ReturnRequested',
    timestampField: 'returnRequestedAt',
    role: 'borrower',
    message: 'Return request submitted.',
  });

export const confirmReturn = (req, res, next) =>
  changeBorrowLifecycleStatus(req, res, next, {
    actorField: 'owner',
    currentStatus: 'ReturnRequested',
    nextStatus: 'Returned',
    timestampField: 'returnedAt',
    role: 'item owner',
    message: 'Item return confirmed.',
  });

export const getOverdueBorrowRequests = async (req, res, next) => {
  try {
    const requests = await BorrowRequest.find({
      $or: [{ borrower: req.user.id }, { owner: req.user.id }],
      status: { $in: ['Borrowed', 'ReturnRequested'] },
      endDate: { $lt: new Date() },
    })
      .populate({ path: 'item', select: itemFields })
      .populate({ path: 'borrower', select: ownerFields })
      .populate({ path: 'owner', select: ownerFields })
      .sort({ endDate: 1 });

    return res.status(200).json({ requests });
  } catch (error) {
    return next(error);
  }
};
