import request from 'supertest';
import { app } from '../index';
import prisma from '../index';

describe('GET /', () => {
    it('responds with Hello World!', async () => {
    const response = await request(app).get('/');
    expect(response.statusCode).toBe(200);
    expect(response.text).toBe('Hello World!');
  });
});

describe('POST /api/candidates', () => {
  afterEach(async () => {
    await prisma.candidateDocument.deleteMany();
    await prisma.candidate.deleteMany();
  });

  afterAll(async () => {
    await prisma.$disconnect();
  });

  it('creates a candidate with CV metadata', async () => {
    const response = await request(app)
      .post('/api/candidates')
      .field('firstName', 'Ana')
      .field('lastName', 'Ruiz')
      .field('email', 'ana@example.com')
      .field('phone', '600123123')
      .field('address', 'Calle Mayor 1')
      .field('education', 'Computer Science')
      .field('workExperience', '3 years in recruiting')
      .attach('cv', Buffer.from('fake-pdf-content'), {
        filename: 'cv.pdf',
        contentType: 'application/pdf',
      });

    expect(response.statusCode).toBe(201);
    expect(response.body.message).toBe('Candidate added successfully.');
    expect(response.body.candidate.email).toBe('ana@example.com');
    expect(response.body.candidate.document.mimeType).toBe('application/pdf');
  });

  it('returns validation error for invalid email', async () => {
    const response = await request(app)
      .post('/api/candidates')
      .field('firstName', 'Ana')
      .field('lastName', 'Ruiz')
      .field('email', 'invalid-email')
      .field('phone', '600123123')
      .field('address', 'Calle Mayor 1')
      .field('education', 'Computer Science')
      .field('workExperience', '3 years in recruiting')
      .attach('cv', Buffer.from('fake-pdf-content'), {
        filename: 'cv.pdf',
        contentType: 'application/pdf',
      });

    expect(response.statusCode).toBe(400);
    expect(response.body.error).toMatch(/Email format is invalid/i);
  });

  it('rejects unsupported CV formats', async () => {
    const response = await request(app)
      .post('/api/candidates')
      .field('firstName', 'Ana')
      .field('lastName', 'Ruiz')
      .field('email', 'ana2@example.com')
      .field('phone', '600123123')
      .field('address', 'Calle Mayor 1')
      .field('education', 'Computer Science')
      .field('workExperience', '3 years in recruiting')
      .attach('cv', Buffer.from('fake-text-content'), {
        filename: 'cv.txt',
        contentType: 'text/plain',
      });

    expect(response.statusCode).toBe(400);
    expect(response.body.error).toMatch(/PDF or DOCX/i);
    });
});
