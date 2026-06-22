import cors from 'cors';
import dotenv from 'dotenv';
import express from 'express';
import fs from 'node:fs';
import path from 'node:path';
import { analyzeRouter } from './routes/analyze.ts';
import { exportRouter } from './routes/export.ts';
import { workspaceRouter } from './routes/workspace.ts';

dotenv.config();

const app = express();
const port = Number(process.env.PORT ?? 3001);

for (const directory of ['uploads', 'generated', 'generated/frames', 'generated/exports']) {
  fs.mkdirSync(path.resolve(process.cwd(), directory), { recursive: true });
}

app.use(cors());
app.use(express.json());
app.use('/api/analyze', analyzeRouter);
app.use('/api/export', exportRouter);
app.use('/api/workspace', workspaceRouter);
app.use((error: Error, _request: express.Request, response: express.Response, next: express.NextFunction) => {
  void next;
  response.status(500).json({ error: error.message });
});

app.listen(port, () => {
  console.log(`TestLens API running at http://localhost:${port}`);
});
