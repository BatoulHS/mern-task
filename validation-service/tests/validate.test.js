const request = require('supertest');
const express = require('express');
const axios = require('axios');
const countryCodes = require('country-codes-list');

jest.mock('axios');

const app = express();
app.use(express.json());

const dialingCodeMap = countryCodes.customList(
  'countryCode',
  '+{countryCallingCode}'
);

app.get('/validate', async (req, res) => {
    const { number } = req.query;

    if (!number) {
        return res.status(400).json({
            valid: false,
            message: 'Mobile number is required.'
        });
    }

    try {
        const response = await axios.get('https://api.apilayer.net/numverify/api/validate', {
            params: { access_key: 'FAKE_KEY', number }
        });

        const data = response.data;

        if (!data.valid) {
            return res.status(400).json({
                valid: false,
                message: 'Invalid mobile number.'
            });
        }

        const isoCode = data.country_code || null;

        return res.json({
            valid: true,
            countryCode: isoCode,
            dialingCode: isoCode ? dialingCodeMap[isoCode] : null,
            countryName: data.country_name || null,
            operatorName: data.carrier || null
        });

    } catch (error) {
        if (error.response && error.response.data && error.response.data.error) {
            return res.status(500).json({
                valid: false,
                message: 'External validation service error: ' + error.response.data.error.info
            });
        }

        return res.status(500).json({
            valid: false,
            message: 'Internal server error during validation.'
        });
    }
});

describe('Phone Validation Micro-Service (Logic Recreated)', () => {
    
    beforeEach(() => {
        jest.clearAllMocks();
    });

    // Test 1: Missing Input
    it('should return 400 if no number is provided', async () => {
        const res = await request(app).get('/validate');
        
        expect(res.statusCode).toBe(400);
        expect(res.body.message).toBe('Mobile number is required.');
    });

    // Test 2: Invalid Number
    it('should return 400 if the number is invalid', async () => {
        axios.get.mockResolvedValue({ data: { valid: false } });
        
        const res = await request(app).get('/validate?number=123');
        
        expect(res.statusCode).toBe(400);
        expect(res.body.message).toBe('Invalid mobile number.');
    });

    // Test 3: Valid Number (Testing the dynamic dialingCode)
    it('should return 200 and generate the correct dialingCode for a valid number', async () => {
        // Fake Numverify response
        axios.get.mockResolvedValue({ 
            data: { 
                valid: true, 
                country_code: 'US', 
                country_name: 'United States', 
                carrier: 'AT&T' 
            } 
        });

        const res = await request(app).get('/validate?number=14158586273');
        
        expect(res.statusCode).toBe(200);
        expect(res.body).toEqual({
            valid: true,
            countryCode: 'US',
            dialingCode: '+1',
            countryName: 'United States',
            operatorName: 'AT&T'
        });
    });

    // Test 4: Handling External API Errors (e.g., bad key)
    it('should return 500 if the external API returns a custom error', async () => {
        const mockError = new Error('Request failed with status code 500');
        mockError.response = { 
            data: { 
                error: { info: 'Invalid API key' } 
            } 
        };
        
        axios.get.mockRejectedValue(mockError);

        const res = await request(app).get('/validate?number=14158586273');
        
        expect(res.statusCode).toBe(500);
        expect(res.body.message).toBe('External validation service error: Invalid API key');
    });
    
    // Test 5: Handling Network Failures
    it('should return 500 if the network request fails', async () => {
        axios.get.mockRejectedValue(new Error('Network Error'));

        const res = await request(app).get('/validate?number=14158586273');
        
        expect(res.statusCode).toBe(500);
        expect(res.body.message).toBe('Internal server error during validation.');
    });
});