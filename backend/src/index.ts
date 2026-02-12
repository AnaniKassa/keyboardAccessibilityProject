import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import { testRouter } from './routes/test';
import { reportRouter } from './routes/report';

dotenv.config();

const app = express();
const PORT = process.env.PORT || 3001;

app.use(cors());
app.use(express.json());

app.get('/health', (req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

app.use('/api/test', testRouter);
app.use('/api/report', reportRouter);

app.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
});


