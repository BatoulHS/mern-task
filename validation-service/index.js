require('dotenv').config();
const express = require('express');
const axios = require('axios');
const cors = require('cors');
const countryCodes = require('country-codes-list');

const app = express();
app.use(cors());   
app.use(express.json());

const PORT = process.env.PORT || 3001;
const API_KEY = process.env.NUMVERIFY_API_KEY;
const API_URL = 'https://api.apilayer.net/numverify/api/validate';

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
        const response = await axios.get(API_URL, {
            params: {
                access_key: API_KEY,
                number: number
            }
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
        console.error('Validation Service Error:', error.message);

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

app.get('/health', (req, res) => res.status(200).send('OK'));

app.listen(PORT, () => {
    console.log(`Phone Validation Micro-Service running on port ${PORT}`);
});