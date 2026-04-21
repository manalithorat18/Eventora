const Event = require('../models/Event');

exports.getEvents = async (req, res) => {
    try {
        const filters = {};
        
        // Search by title
        if (req.query.search) {
            filters.title = { $regex: req.query.search, $options: 'i' };
        }
        
        // Filter by category
        if (req.query.category && req.query.category !== 'all') {
            filters.category = req.query.category;
        }
        
        // Filter by price range
        if (req.query.minPrice || req.query.maxPrice) {
            filters.ticketPrice = {};
            if (req.query.minPrice) filters.ticketPrice.$gte = parseInt(req.query.minPrice);
            if (req.query.maxPrice) filters.ticketPrice.$lte = parseInt(req.query.maxPrice);
        }
        
        // Filter by date range
        if (req.query.startDate || req.query.endDate) {
            filters.date = {};
            if (req.query.startDate) filters.date.$gte = new Date(req.query.startDate);
            if (req.query.endDate) {
                const endDate = new Date(req.query.endDate);
                endDate.setHours(23, 59, 59, 999);
                filters.date.$lte = endDate;
            }
        }
        
        // Filter by available seats
        if (req.query.availableOnly === 'true') {
            filters.availableSeats = { $gt: 0 };
        }

        let query = Event.find(filters);
        
        // Sorting
        const sortBy = req.query.sortBy || 'newest';
        if (sortBy === 'newest') {
            query = query.sort({ createdAt: -1 });
        } else if (sortBy === 'oldest') {
            query = query.sort({ createdAt: 1 });
        } else if (sortBy === 'priceLow') {
            query = query.sort({ ticketPrice: 1 });
        } else if (sortBy === 'priceHigh') {
            query = query.sort({ ticketPrice: -1 });
        } else if (sortBy === 'popularity') {
            // Sort by availability percentage (more available = more popular)
            query = query.sort({ availableSeats: -1 });
        }

        const events = await query.populate('createdBy', 'name email');
        res.json(events);
    } catch (error) {
        res.status(500).json({ message: 'Server Error', error: error.message });
    }
};

exports.getEventById = async (req, res) => {
    try {
        const event = await Event.findById(req.params.id).populate('createdBy', 'name email');
        if (!event) return res.status(404).json({ message: 'Event not found' });
        res.json(event);
    } catch (error) {
        res.status(500).json({ message: 'Server Error', error: error.message });
    }
};

exports.createEvent = async (req, res) => {
    try {
        const { title, description, date, location, category, totalSeats, ticketPrice, image } = req.body;
        const event = await Event.create({
            title,
            description,
            date,
            location,
            category,
            totalSeats,
            availableSeats: totalSeats,
            ticketPrice: ticketPrice || 0,
            image: image || '',
            createdBy: req.user.id
        });
        res.status(201).json(event);
    } catch (error) {
        res.status(500).json({ message: 'Server Error', error: error.message });
    }
};

exports.updateEvent = async (req, res) => {
    try {
        const event = await Event.findByIdAndUpdate(req.params.id, req.body, { new: true });
        if (!event) return res.status(404).json({ message: 'Event not found' });
        res.json(event);
    } catch (error) {
        res.status(500).json({ message: 'Server Error', error: error.message });
    }
};

exports.deleteEvent = async (req, res) => {
    try {
        const event = await Event.findByIdAndDelete(req.params.id);
        if (!event) return res.status(404).json({ message: 'Event not found' });
        res.json({ message: 'Event deleted successfully' });
    } catch (error) {
        res.status(500).json({ message: 'Server Error', error: error.message });
    }
};
