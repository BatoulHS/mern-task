const request = require('supertest');
const express = require('express');
const axios = require('axios');
const Item = require('../models/Item');

// 1. MOCK THE DATABASE
jest.mock('../models/Item'); 

// 2. MOCK AXIOS (The micro-service call)
jest.mock('axios');

// 3. SET UP A FAKE EXPRESS APP FOR TESTING
const app = express();
app.use(express.json());
const itemRoutes = require('../routes/itemRoutes');
app.use('/api/items', itemRoutes);

describe('Item API Core Functionality', () => {

  beforeEach(() => {
    jest.clearAllMocks(); // Clear mock history before each test
  });

    // ==========================================
  // TEST 1: GET ALL ITEMS (Task 1.5)
  // ==========================================
  it('should return all items (GET /api/items)', async () => {
    const fakeItems = [{ name: 'Test Item', description: 'Test Desc' }];
    
    // FIX: Include populate() in the mock chain
    Item.find.mockReturnValue({
      populate: jest.fn().mockReturnValue({
        sort: jest.fn().mockResolvedValue(fakeItems) 
      })
    });

    const res = await request(app).get('/api/items');

    expect(res.statusCode).toBe(200);
    expect(res.body).toEqual(fakeItems);
  });

  // ==========================================
  // TEST 2: ADD ITEM WITHOUT MOBILE
  // ==========================================
  it('should add a new item without a mobile number', async () => {
    const newItemData = { name: 'Laptop', description: 'MacBook' };
    
    Item.prototype.save = jest.fn().mockResolvedValue({ _id: '123', ...newItemData });

    const res = await request(app)
      .post('/api/items')
      .send(newItemData);

    expect(res.statusCode).toBe(201);
    expect(res.body.name).toBe('Laptop');
    expect(axios.get).not.toHaveBeenCalled(); 
  });

  // ==========================================
  // TEST 3: ADD ITEM WITH VALID MOBILE
  // ==========================================
  it('should add an item and fetch mobile details if valid', async () => {
    const newItemData = { name: 'Phone', description: 'iPhone', mobileNumber: '14158586273' };
    
    axios.get.mockResolvedValue({
      data: { 
        valid: true, 
        countryCode: 'US', 
        dialingCode: '+1', 
        countryName: 'United States', 
        operatorName: 'AT&T' 
      }
    });
    
    Item.prototype.save = jest.fn().mockResolvedValue({
      _id: '123',
      name: 'Phone',
      mobileNumber: '14158586273',
      mobileDetails: { dialingCode: '+1', operatorName: 'AT&T' }
    });

    const res = await request(app)
      .post('/api/items')
      .send(newItemData);

    expect(res.statusCode).toBe(201);
    expect(axios.get).toHaveBeenCalledTimes(1); 
  });

  // ==========================================
  // TEST 4: ADD ITEM WITH INVALID MOBILE
  // ==========================================
  it('should reject item creation if mobile number is invalid', async () => {
    const newItemData = { name: 'Bad Phone', mobileNumber: '123' };
    
    axios.get.mockResolvedValue({
      data: { valid: false, message: 'Invalid mobile number' }
    });

    const res = await request(app)
      .post('/api/items')
      .send(newItemData);

    expect(res.statusCode).toBe(400);
    expect(res.body.message).toContain('Invalid mobile number');
    expect(Item.prototype.save).not.toHaveBeenCalled(); 
  });

  // ==========================================
  // TEST 5: UPDATE ITEM
  // ==========================================
  it('should update an item by ID and re-validate new mobile number', async () => {
    const itemId = '123';
    const updateData = { name: 'Updated Phone', mobileNumber: '14158586273' };

    Item.findById.mockResolvedValue({ 
      _id: itemId, 
      name: 'Old Phone', 
      mobileNumber: '999' 
    });

    axios.get.mockResolvedValue({
      data: { valid: true, countryCode: 'US', dialingCode: '+1', countryName: 'USA', operatorName: 'Verizon' }
    });

    Item.findByIdAndUpdate.mockResolvedValue({ 
      _id: itemId, 
      ...updateData,
      mobileDetails: { dialingCode: '+1', operatorName: 'Verizon' }
    });

    const res = await request(app)
      .put(`/api/items/${itemId}`)
      .send(updateData);

    expect(res.statusCode).toBe(200);
    expect(res.body.name).toBe('Updated Phone');
    expect(axios.get).toHaveBeenCalledTimes(1); 
    expect(Item.findByIdAndUpdate).toHaveBeenCalled();
  });

  // ==========================================
  // TEST 6: DELETE ITEM
  // ==========================================
  it('should delete an item by ID', async () => {
    Item.findByIdAndDelete.mockResolvedValue({ _id: '123', name: 'Deleted Item' });

    const res = await request(app).delete('/api/items/123');

    expect(res.statusCode).toBe(200);
    expect(res.body.message).toContain('deleted successfully');
  });
  
});