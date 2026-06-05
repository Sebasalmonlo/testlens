import ffmpeg from 'fluent-ffmpeg';
import ffmpegStatic from 'ffmpeg-static';
import fs from 'node:fs/promises';
import path from 'node:path';

if (!ffmpegStatic) {
  throw new Error('ffmpeg-static did not provide an ffmpeg binary path.');
}

ffmpeg.setFfmpegPath(ffmpegStatic);

export async function extractFrames(videoPath: string): Promise<string[]> {
  const videoName = path.basename(videoPath, path.extname(videoPath));
  const outputDirectory = path.resolve(process.cwd(), 'generated', 'frames', videoName);

  await fs.rm(outputDirectory, { recursive: true, force: true });
  await fs.mkdir(outputDirectory, { recursive: true });

  await new Promise<void>((resolve, reject) => {
    ffmpeg(videoPath)
      .outputOptions(['-vf fps=1/5'])
      .output(path.join(outputDirectory, 'frame-%04d.png'))
      .on('end', () => resolve())
      .on('error', (error) => reject(error))
      .run();
  });

  let files = await fs.readdir(outputDirectory);

  if (!files.some((file) => file.endsWith('.png'))) {
    await extractFirstFrame(videoPath, path.join(outputDirectory, 'frame-0001.png'));
    files = await fs.readdir(outputDirectory);
  }

  return files
    .filter((file) => file.endsWith('.png'))
    .sort()
    .map((file) => path.join(outputDirectory, file));
}

async function extractFirstFrame(videoPath: string, outputPath: string): Promise<void> {
  await new Promise<void>((resolve, reject) => {
    ffmpeg(videoPath)
      .outputOptions(['-frames:v 1'])
      .output(outputPath)
      .on('end', () => resolve())
      .on('error', (error) => reject(error))
      .run();
  });
}
