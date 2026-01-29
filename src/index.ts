import express from 'express';
import type { Request, Response } from 'express';
import { Pool } from 'pg';
import dotenv from 'dotenv';

dotenv.config();

const app = express();
app.use(express.json()); 

const pool = new Pool({ connectionString: process.env.DATABASE_URL });

app.post('/query', async (req: Request, res: Response) => {
    const { record_date_start, record_date_end, msisdn, imsi } = req.body;

    //  Basic Validation
    if (!record_date_start || !record_date_end) {
        return res.status(400).json({ error: "record_date_start and record_date_end are required" });
    }

    try {
        // Build Dynamic SQL
        // started with the required date range
        let query = `
            SELECT record_date, msisdn, imsi 
            FROM call_detail_records 
            WHERE record_date >= $1 AND record_date <= $2
        `;
        
        const params: any[] = [record_date_start, record_date_end];

        // Append optional filters
        if (msisdn) {
            params.push(msisdn);
            query += ` AND msisdn = $${params.length}`;
        }

        if (imsi) {
            params.push(imsi);
            query += ` AND imsi = $${params.length}`;
        }

        //  Execute and Respond
        const result = await pool.query(query, params);
        
        // Ensured the field names in JSON are uppercase 
        const formattedRows = result.rows.map(row => ({
            RECORD_DATE: row.record_date,
            MSISDN: row.msisdn,
            IMSI: row.imsi
        }));

        res.json(formattedRows);

    } catch (err) {
        console.error(err);
        res.status(500).json({ error: "Internal Server Error" });
    }
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
    console.log(`Query API Service running on port ${PORT}`);
});