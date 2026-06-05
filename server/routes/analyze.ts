import { Router } from 'express';
import multer from 'multer';
import path from 'node:path';
import { analyzeWorkflow } from '../services/aiAnalyzer.ts';
import { extractFrames } from '../services/frameExtractor.ts';

const uploadDirectory = path.resolve(process.cwd(), 'uploads');

const storage = multer.diskStorage({
  destination: uploadDirectory,
  filename: (_request, file, callback) => {
    const extension = path.extname(file.originalname) || '.mp4';
    const safeName = `${Date.now()}-${Math.round(Math.random() * 1e9)}${extension}`;
    callback(null, safeName);
  },
});

const upload = multer({
  storage,
  fileFilter: (_request, file, callback) => {
    if (file.mimetype === 'video/mp4' || path.extname(file.originalname) === '.mp4') {
      callback(null, true);
      return;
    }

    callback(new Error('Only MP4 uploads are supported.'));
  },
});

export const analyzeRouter = Router();

analyzeRouter.post('/', upload.single('recording'), async (request, response, next) => {
  if (!request.file) {
    response.status(400).json({ error: 'An MP4 recording is required.' });
    return;
  }

  try {
    const frames = await extractFrames(request.file.path);
    const results = await analyzeWorkflow(frames, request.body.description);

    response.json({ uploaded: true, frames, results });
  } catch (error) {
    next(error);
  }
});
