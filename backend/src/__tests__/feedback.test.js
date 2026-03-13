import { jest } from '@jest/globals';
import request from 'supertest';
import mongoose from 'mongoose';
import { MongoMemoryServer } from 'mongodb-memory-server';
import app from '../server.js';
import Feedback from '../models/Feedback.js';
import User from '../models/User.js';
import bcrypt from 'bcrypt';
import jwt from 'jsonwebtoken';

let mongoServer;
let adminToken;

beforeAll(async () => {
  mongoServer = await MongoMemoryServer.create();
  const uri = mongoServer.getUri();
  await mongoose.connect(uri);

  // Create admin user
  const passwordHash = await bcrypt.hash('admin123', 10);
  const admin = new User({
    username: 'admin',
    passwordHash,
    role: 'admin'
  });
  await admin.save();

  // Generate admin token
  adminToken = jwt.sign(
    { id: admin._id, username: admin.username, role: admin.role },
    process.env.JWT_SECRET || 'test-secret',
    { expiresIn: '1h' }
  );
});

afterAll(async () => {
  await mongoose.disconnect();
  await mongoServer.stop();
});

afterEach(async () => {
  await Feedback.deleteMany({});
});

describe('Feedback API', () => {
  describe('POST /api/feedback', () => {
    it('should submit feedback successfully', async () => {
      const feedbackData = {
        name: 'John Doe',
        email: 'john@example.com',
        rating: 5,
        category: 'Praise',
        message: 'Great application! Very useful and easy to use.'
      };

      const response = await request(app)
        .post('/api/feedback')
        .send(feedbackData)
        .expect(201);

      expect(response.body.message).toBe('Feedback submitted successfully');
      expect(response.body.feedback.name).toBe(feedbackData.name);
      expect(response.body.feedback.email).toBe(feedbackData.email);
      expect(response.body.feedback.rating).toBe(feedbackData.rating);
      expect(response.body.feedback.status).toBe('new');
    });

    it('should reject feedback with missing fields', async () => {
      const response = await request(app)
        .post('/api/feedback')
        .send({
          name: 'John Doe',
          email: 'john@example.com'
        })
        .expect(400);

      expect(response.body.message).toBe('All fields are required');
    });

    it('should reject feedback with short message', async () => {
      const response = await request(app)
        .post('/api/feedback')
        .send({
          name: 'John Doe',
          email: 'john@example.com',
          rating: 5,
          category: 'Praise',
          message: 'Short'
        })
        .expect(400);

      expect(response.body.message).toBe('Message must be at least 10 characters');
    });

    it('should reject feedback with invalid rating', async () => {
      const response = await request(app)
        .post('/api/feedback')
        .send({
          name: 'John Doe',
          email: 'john@example.com',
          rating: 6,
          category: 'Praise',
          message: 'This is a test message'
        })
        .expect(400);

      expect(response.body.message).toBe('Rating must be between 1 and 5');
    });
  });

  describe('GET /api/feedback', () => {
    beforeEach(async () => {
      // Create test feedback
      await Feedback.create([
        {
          name: 'User 1',
          email: 'user1@example.com',
          rating: 5,
          category: 'Praise',
          message: 'Excellent service and support'
        },
        {
          name: 'User 2',
          email: 'user2@example.com',
          rating: 3,
          category: 'Bug Report',
          message: 'Found a bug in the search feature'
        },
        {
          name: 'User 3',
          email: 'user3@example.com',
          rating: 4,
          category: 'Feature Request',
          message: 'Would love to see dark mode added'
        }
      ]);
    });

    it('should get all feedback for admin', async () => {
      const response = await request(app)
        .get('/api/feedback')
        .set('Authorization', `Bearer ${adminToken}`)
        .expect(200);

      expect(response.body.count).toBe(3);
      expect(response.body.feedback).toHaveLength(3);
    });

    it('should reject unauthorized access', async () => {
      await request(app)
        .get('/api/feedback')
        .expect(401);
    });

    it('should filter feedback by category', async () => {
      const response = await request(app)
        .get('/api/feedback?category=Praise')
        .set('Authorization', `Bearer ${adminToken}`)
        .expect(200);

      expect(response.body.count).toBe(1);
      expect(response.body.feedback[0].category).toBe('Praise');
    });

    it('should filter feedback by rating', async () => {
      const response = await request(app)
        .get('/api/feedback?rating=5')
        .set('Authorization', `Bearer ${adminToken}`)
        .expect(200);

      expect(response.body.count).toBe(1);
      expect(response.body.feedback[0].rating).toBe(5);
    });

    it('should search feedback by name', async () => {
      const response = await request(app)
        .get('/api/feedback?search=User 1')
        .set('Authorization', `Bearer ${adminToken}`)
        .expect(200);

      expect(response.body.count).toBe(1);
      expect(response.body.feedback[0].name).toBe('User 1');
    });

    it('should sort feedback by rating ascending', async () => {
      const response = await request(app)
        .get('/api/feedback?sortBy=rating&order=asc')
        .set('Authorization', `Bearer ${adminToken}`)
        .expect(200);

      expect(response.body.feedback[0].rating).toBe(3);
      expect(response.body.feedback[2].rating).toBe(5);
    });
  });

  describe('GET /api/feedback/stats', () => {
    beforeEach(async () => {
      await Feedback.create([
        {
          name: 'User 1',
          email: 'user1@example.com',
          rating: 5,
          category: 'Praise',
          message: 'Excellent service and support'
        },
        {
          name: 'User 2',
          email: 'user2@example.com',
          rating: 4,
          category: 'Praise',
          message: 'Very good application'
        },
        {
          name: 'User 3',
          email: 'user3@example.com',
          rating: 3,
          category: 'Bug Report',
          message: 'Found a bug in the system'
        }
      ]);
    });

    it('should get feedback statistics', async () => {
      const response = await request(app)
        .get('/api/feedback/stats')
        .set('Authorization', `Bearer ${adminToken}`)
        .expect(200);

      expect(response.body.totalCount).toBe(3);
      expect(parseFloat(response.body.avgRating)).toBeCloseTo(4, 1);
      expect(response.body.categoryBreakdown).toHaveLength(2);
      expect(response.body.ratingDistribution).toHaveLength(3);
    });

    it('should reject unauthorized access', async () => {
      await request(app)
        .get('/api/feedback/stats')
        .expect(401);
    });
  });

  describe('DELETE /api/feedback/:id', () => {
    it('should delete feedback', async () => {
      const feedback = await Feedback.create({
        name: 'Test User',
        email: 'test@example.com',
        rating: 5,
        category: 'Praise',
        message: 'Test feedback message'
      });

      await request(app)
        .delete(`/api/feedback/${feedback._id}`)
        .set('Authorization', `Bearer ${adminToken}`)
        .expect(200);

      const deleted = await Feedback.findById(feedback._id);
      expect(deleted).toBeNull();
    });

    it('should return 404 for non-existent feedback', async () => {
      const fakeId = new mongoose.Types.ObjectId();
      await request(app)
        .delete(`/api/feedback/${fakeId}`)
        .set('Authorization', `Bearer ${adminToken}`)
        .expect(404);
    });

    it('should reject unauthorized access', async () => {
      const feedback = await Feedback.create({
        name: 'Test User',
        email: 'test@example.com',
        rating: 5,
        category: 'Praise',
        message: 'Test feedback message'
      });

      await request(app)
        .delete(`/api/feedback/${feedback._id}`)
        .expect(401);
    });
  });

  describe('PATCH /api/feedback/:id/status', () => {
    it('should update feedback status', async () => {
      const feedback = await Feedback.create({
        name: 'Test User',
        email: 'test@example.com',
        rating: 5,
        category: 'Praise',
        message: 'Test feedback message'
      });

      const response = await request(app)
        .patch(`/api/feedback/${feedback._id}/status`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ status: 'reviewed' })
        .expect(200);

      expect(response.body.feedback.status).toBe('reviewed');
    });

    it('should reject invalid status', async () => {
      const feedback = await Feedback.create({
        name: 'Test User',
        email: 'test@example.com',
        rating: 5,
        category: 'Praise',
        message: 'Test feedback message'
      });

      await request(app)
        .patch(`/api/feedback/${feedback._id}/status`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ status: 'invalid' })
        .expect(400);
    });

    it('should reject unauthorized access', async () => {
      const feedback = await Feedback.create({
        name: 'Test User',
        email: 'test@example.com',
        rating: 5,
        category: 'Praise',
        message: 'Test feedback message'
      });

      await request(app)
        .patch(`/api/feedback/${feedback._id}/status`)
        .send({ status: 'reviewed' })
        .expect(401);
    });
  });
});
