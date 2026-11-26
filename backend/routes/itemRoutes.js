const express = require('express');
const axios = require('axios');
const Item = require('../models/Item');
const router = express.Router();

// ==========================================
// 1.2 ADD ITEM API (POST)
// ==========================================
router.post('/', async (req, res) => {
    try {
        const { name, description, mobileNumber, category } = req.body;

        if (!name) {
            return res.status(400).json({ message: 'Name is required.' });
        }

        let mobileDetails = undefined;

        if (mobileNumber) {
            try {
                const response = await axios.get(`${process.env.PHONE_SERVICE_URL}?number=${mobileNumber}`);
                
                if (!response.data.valid) {
                    return res.status(400).json({ 
                        message: 'Invalid mobile number', 
                        details: response.data.message 
                    });
                }

                mobileDetails = {
                    countryCode: response.data.countryCode,
                    dialingCode: response.data.dialingCode,
                    countryName: response.data.countryName,
                    operatorName: response.data.operatorName
                };

            } catch (error) {
                const errorMsg = error.response?.data?.message || 'Phone validation service unavailable';
                return res.status(500).json({ message: errorMsg });
            }
        }

        const finalCategory = category === '' ? undefined : category;

        const newItem = new Item({ name, description, mobileNumber, mobileDetails, category: finalCategory });
        const savedItem = await newItem.save();
        res.status(201).json(savedItem);

    } catch (error) {
        console.error("Error saving item:", error); 
        res.status(500).json({ message: 'Server error while adding item.' });
    }
});

// ==========================================
// 1.5 GET ALL ITEMS API (GET)
// ==========================================
router.get('/', async (req, res) => {
    try {
        const items = await Item.find().populate('category').sort({ createdAt: -1 });
        res.status(200).json(items);
    } catch (error) {
        console.error(error);
        res.status(500).json({ message: 'Server error while fetching items.' });
    }
});

// ==========================================
// 1.3 UPDATE ITEM API (PUT)
// ==========================================
router.put('/:id', async (req, res) => {
    try {
        const { name, description, mobileNumber, category } = req.body;
        const itemId = req.params.id;

        const item = await Item.findById(itemId);
        if (!item) {
            return res.status(404).json({ message: 'Item not found' });
        }

        let mobileDetails = item.mobileDetails;

        // If mobile number changed, validate it again
        if (mobileNumber && mobileNumber !== item.mobileNumber) {
            try {
                const response = await axios.get(`${process.env.PHONE_SERVICE_URL}?number=${mobileNumber}`);
                
                if (!response.data.valid) {
                    return res.status(400).json({ 
                        message: 'Invalid mobile number', 
                        details: response.data.message 
                    });
                }

                mobileDetails = {
                    countryCode: response.data.countryCode,
                    dialingCode: response.data.dialingCode,
                    countryName: response.data.countryName,
                    operatorName: response.data.operatorName
                };
            } catch (error) {
                const errorMsg = error.response?.data?.message || 'Phone validation service unavailable';
                return res.status(500).json({ message: errorMsg });
            }
        } else if (!mobileNumber) {
            mobileDetails = undefined; // If mobile number is removed, remove details
        }

        const updatedItem = await Item.findByIdAndUpdate(
            itemId,
            { name, description, mobileNumber, mobileDetails, category },
            { new: true, runValidators: true }
        );

        res.status(200).json(updatedItem);

    } catch (error) {
        console.error(error);
        res.status(500).json({ message: 'Server error while updating item.' });
    }
});

// ==========================================
// 1.4 DELETE ITEM API (DELETE)
// ==========================================
router.delete('/:id', async (req, res) => {
    try {
        const deletedItem = await Item.findByIdAndDelete(req.params.id);
        
        if (!deletedItem) {
            return res.status(404).json({ message: 'Item not found' });
        }

        res.status(200).json({ message: 'Item deleted successfully', deletedItem });
    } catch (error) {
        console.error(error);
        res.status(500).json({ message: 'Server error while deleting item.' });
    }
});

module.exports = router;