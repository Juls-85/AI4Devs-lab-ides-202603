import { Request, Response, NextFunction } from 'express';
import express from 'express';
import { PrismaClient } from './generated/prisma';
import dotenv from 'dotenv';
import multer from 'multer';

dotenv.config();
const prisma = new PrismaClient();
const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 5 * 1024 * 1024 },
});
const supportedCvMimeTypes = new Set([
  'application/pdf',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
]);

export const app = express();
export default prisma;

const port = 3010;
app.use(express.json());

type CandidateInput = {
  firstName: string;
  lastName: string;
  email: string;
  phone: string;
  address: string;
  education: string;
  workExperience: string;
};

class AppError extends Error {
  statusCode: number;

  constructor(statusCode: number, message: string) {
    super(message);
    Object.setPrototypeOf(this, AppError.prototype);
    this.statusCode = statusCode;
  }
}

const sanitizeText = (value: unknown): string =>
  typeof value === 'string' ? value.trim() : '';

const validateCandidateInput = (body: Record<string, unknown>): CandidateInput => {
  const payload: CandidateInput = {
    firstName: sanitizeText(body.firstName),
    lastName: sanitizeText(body.lastName),
    email: sanitizeText(body.email).toLowerCase(),
    phone: sanitizeText(body.phone),
    address: sanitizeText(body.address),
    education: sanitizeText(body.education),
    workExperience: sanitizeText(body.workExperience),
  };

  const requiredFields: Array<keyof CandidateInput> = [
    'firstName',
    'lastName',
    'email',
    'phone',
    'address',
    'education',
    'workExperience',
  ];

  for (const field of requiredFields) {
    if (!payload[field]) {
      throw new AppError(400, `Field "${field}" is required.`);
    }
  }

  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  if (!emailRegex.test(payload.email)) {
    throw new AppError(400, 'Email format is invalid.');
  }

  return payload;
};

app.get('/', (req, res) => {
  res.send('Hello World!');
});

app.post('/api/candidates', upload.single('cv'), async (req: Request, res: Response, next: NextFunction) => {
  try {
    const candidate = validateCandidateInput(req.body as Record<string, unknown>);

    if (!req.file) {
      throw new AppError(400, 'CV file is required.');
    }

    if (!supportedCvMimeTypes.has(req.file.mimetype)) {
      throw new AppError(400, 'CV must be a PDF or DOCX file.');
    }

    const createdCandidate = await prisma.candidate.create({
      data: {
        ...candidate,
        document: {
          create: {
            originalName: req.file.originalname,
            mimeType: req.file.mimetype,
            storagePath: `local://cvs/${Date.now()}-${req.file.originalname}`,
            sizeBytes: req.file.size,
          },
        },
      },
      include: {
        document: true,
      },
    });

    res.status(201).json({
      message: 'Candidate added successfully.',
      candidate: createdCandidate,
    });
  } catch (error) {
    next(error);
  }
});

app.use((err: any, req: Request, res: Response, next: NextFunction) => {
  if (err instanceof multer.MulterError && err.code === 'LIMIT_FILE_SIZE') {
    return res.status(400).json({ error: 'CV file size exceeds allowed limit.' });
  }

  if (err instanceof AppError) {
    return res.status(err.statusCode).json({ error: err.message });
  }

  // Avoid leaking request payloads containing personal data.
  console.error('Unexpected server error on candidate flow.');
  return res.status(500).json({ error: 'Unexpected server error.' });
});

if (process.env.NODE_ENV !== 'test') {
  app.listen(port, () => {
    console.log(`Server is running at http://localhost:${port}`);
  });
}
