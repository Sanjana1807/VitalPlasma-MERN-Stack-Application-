const Notification = require("../models/Notification");

const getMyNotifications = async (req, res, next) => {
  try {
    const items = await Notification.find({ user: req.user._id }).sort({ createdAt: -1 }).limit(50);
    res.json(items);
  } catch (error) {
    next(error);
  }
};

const markRead = async (req, res, next) => {
  try {
    const item = await Notification.findOneAndUpdate(
      { _id: req.params.id, user: req.user._id },
      { isRead: true },
      { new: true }
    );
    res.json(item);
  } catch (error) {
    next(error);
  }
};

const markAllRead = async (req, res, next) => {
  try {
    const result = await Notification.updateMany({ user: req.user._id, isRead: false }, { isRead: true });
    res.json({ modifiedCount: result.modifiedCount });
  } catch (error) {
    next(error);
  }
};

module.exports = { getMyNotifications, markRead, markAllRead };
