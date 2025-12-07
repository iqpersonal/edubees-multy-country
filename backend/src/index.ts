import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';

import classRoutes from './routes/classRoutes';
import aiRoutes from './routes/aiRoutes';

dotenv.config();

const app = express();
const port = process.env.PORT || 3000;

app.use(cors());
app.use(express.json());

app.get('/', (req, res) => {
    res.send('Talimi API is running');
});

// Mount Routes
app.use('/classes', classRoutes);
app.use('/', aiRoutes);

app.listen(port, () => {
    console.log(`Server running at http://localhost:${port}`);
});
