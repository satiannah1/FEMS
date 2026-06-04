import express from 'express';
import Notification from '../models/Notification.js';
import { authenticate } from '../middleware/auth.js';

const router = express.Router();

router.use(authenticate);

router.get('/', async (req, res) => {
  try {
    const filter = { user: req.user._id };
    if (req.query.seen !== undefined) filter.seen = req.query.seen === 'true';

    const notifications = await Notification.find(filter)
      .populate('company', 'name registrationId')
      .populate('extinguisher', 'serialNumber location expiryDate status')
      .sort({ createdAt: -1 });

    res.json(notifications);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

router.patch('/:id/seen', async (req, res) => {
  try {
    const notification = await Notification.findOne({
      _id: req.params.id,
      user: req.user._id,
    });

    if (!notification) {
      return res.status(404).json({ message: 'Notification not found' });
    }

    notification.seen = true;
    notification.seenAt = new Date();
    await notification.save();

    res.json(notification);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

router.patch('/seen-all', async (req, res) => {
  try {
    await Notification.updateMany(
      { user: req.user._id, seen: false },
      { seen: true, seenAt: new Date() }
    );
    res.json({ message: 'All notifications marked as seen' });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

router.get('/stats', async (req, res) => {
  try {
    const [unseen, expiredUnseen] = await Promise.all([
      Notification.countDocuments({ user: req.user._id, seen: false }),
      Notification.countDocuments({ user: req.user._id, seen: false, type: 'expired' }),
    ]);
    res.json({ unseen, expiredUnseen });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

export default router;
