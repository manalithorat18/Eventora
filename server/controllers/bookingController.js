const Booking = require('../models/Booking');
const Event = require('../models/Event');
const { sendBookingEmail } = require('../utils/email');

const createReceiptNumber = () => `EVT-${Date.now()}`;
const createTransactionId = () => `TXN-${Date.now()}-${Math.floor(1000 + Math.random() * 9000)}`;

exports.sendBookingOTP = async (req, res) => {
    // OTP-based booking is temporarily disabled.
    return res.status(410).json({ message: 'Booking OTP is disabled. Submit booking directly.' });
};

exports.bookEvent = async (req, res) => {
    try {
        const { eventId, paymentOutcome } = req.body;

        const event = await Event.findById(eventId);
        if (!event) return res.status(404).json({ message: 'Event not found' });
        if (event.availableSeats <= 0) return res.status(400).json({ message: 'No seats available' });

        const existingBooking = await Booking.findOne({ userId: req.user.id, eventId });
        if (existingBooking && existingBooking.status !== 'cancelled') {
            return res.status(400).json({ message: 'Already booked or pending' });
        }

        if (event.ticketPrice > 0 && paymentOutcome === 'failed') {
            return res.status(402).json({ message: 'Fake payment failed. Please try again.' });
        }

        const isPaidBooking = event.ticketPrice === 0 || paymentOutcome === 'paid';

        const bookingData = {
            userId: req.user.id,
            eventId,
            status: isPaidBooking ? 'confirmed' : 'pending',
            paymentStatus: isPaidBooking ? 'paid' : 'not_paid',
            amount: event.ticketPrice
        };

        if (isPaidBooking) {
            bookingData.receiptNumber = createReceiptNumber();
            bookingData.transactionId = createTransactionId();
            bookingData.paidAt = new Date();
        }

        const booking = await Booking.create(bookingData);

        if (isPaidBooking) {
            event.availableSeats -= 1;
            await event.save();

            // Non-critical side effect: if email fails, booking still succeeds.
            sendBookingEmail(req.user.email, req.user.name, event.title).catch((error) => {
                console.error('Booking email send failed:', error.message);
            });
        }

        const message = isPaidBooking
            ? 'Payment successful and booking confirmed.'
            : 'Booking request submitted. Awaiting admin confirmation.';

        res.status(201).json({ message, booking });
    } catch (error) {
        res.status(500).json({ message: 'Server Error', error: error.message });
    }
};

exports.confirmBooking = async (req, res) => {
    try {
        const { paymentStatus } = req.body; // 'paid' or 'not_paid'
        const booking = await Booking.findById(req.params.id).populate('userId').populate('eventId');
        if (!booking) return res.status(404).json({ message: 'Booking not found' });

        if (booking.status === 'confirmed') return res.status(400).json({ message: 'Booking is already confirmed' });

        const event = await Event.findById(booking.eventId._id);
        if (event.availableSeats <= 0) {
            return res.status(400).json({ message: 'No seats available to confirm this booking' });
        }

        booking.status = 'confirmed';
        if (paymentStatus) {
            booking.paymentStatus = paymentStatus;
        }
        await booking.save();

        event.availableSeats -= 1;
        await event.save();

        // Send email on admin confirmation
        await sendBookingEmail(booking.userId.email, booking.userId.name, booking.eventId.title);

        res.json({ message: 'Booking confirmed successfully', booking });
    } catch (error) {
        res.status(500).json({ message: 'Server Error', error: error.message });
    }
};

exports.getMyBookings = async (req, res) => {
    try {
        const bookings = req.user.role === 'admin'
            ? await Booking.find().populate('eventId').populate('userId', 'name email').sort({ createdAt: -1 })
            : await Booking.find({ userId: req.user.id }).populate('eventId').sort({ createdAt: -1 });
        res.json(bookings);
    } catch (error) {
        res.status(500).json({ message: 'Server Error', error: error.message });
    }
};

exports.cancelBooking = async (req, res) => {
    try {
        const booking = await Booking.findById(req.params.id);
        if (!booking) return res.status(404).json({ message: 'Booking not found' });
        if (booking.userId.toString() !== req.user.id && req.user.role !== 'admin') {
            return res.status(403).json({ message: 'Not authorized' });
        }
        if (booking.status === 'cancelled') return res.status(400).json({ message: 'Already cancelled' });

        const wasConfirmed = booking.status === 'confirmed';

        booking.status = 'cancelled';
        await booking.save();

        // Only restore the seat if it was actually confirmed and deducted
        if (wasConfirmed) {
            const event = await Event.findById(booking.eventId);
            if (event) {
                event.availableSeats += 1;
                await event.save();
            }
        }

        res.json({ message: 'Booking cancelled successfully' });
    } catch (error) {
        res.status(500).json({ message: 'Server Error', error: error.message });
    }
};
