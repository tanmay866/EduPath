import express from 'express';
import dotenv from 'dotenv';
import cors from 'cors';
import helmet from 'helmet';
import connectDB from './config/db.js';
import { createCorsOptions } from './config/corsConfig.js';
import { applyRateLimits } from './middlewares/rateLimiters.js';
import { verifyEmailConfig } from './config/mailConfig.js';

// Import all routes
import authRoutes from './routes/authRoutes.js';
import profileRoutes from './routes/profileRoutes.js';
import quizRoutes from './routes/quizRoutes.js';
import contactRoutes from './routes/contactRoutes.js';
import unsubscribeRoutes from './routes/unsubscribeRoutes.js';
import internalRoutes from './routes/internalRoutes.js';
import startScheduler from './services/scheduler.js';
import startAiWarmup from './services/aiWarmup.js';
import resumeRoutes from './routes/resumeRoutes.js';
import resumeGeneratorRoutes from './routes/resumeGeneratorRoutes.js';
import portfolioRoutes from './routes/portfolioRoutes.js';
import atsRoutes from './routes/atsRoutes.js';
import csRoutes from './routes/csRoutes.js';
import mockInterviewRoutes from './routes/mockInterviewRoutes.js';
import practiceResultRoutes from './routes/practiceResultRoutes.js';
import roadmapRoutes from './routes/roadmapRoutes.js';
import progressRoutes from './routes/progress.js';
import feedbackRoutes from './routes/feedbackRoutes.js';
import careerRoleRoutes from './routes/careerRoleRoutes.js';
import adminRoutes from './routes/adminRoutes.js';

import { errorHandler, notFound } from './middlewares/errorMiddleware.js';

// Load environment variables
dotenv.config();

// Create Express app
const app = express();

// Render terminates TLS at its proxy; trusting one hop lets req.protocol and
// friends reflect the original request. Rate limiting does not rely on req.ip
// there, see middlewares/rateLimiters.js.
app.set('trust proxy', 1);

// Connect to MongoDB
connectDB();

// Verify email configuration
verifyEmailConfig();

// CORS configuration
app.use(
  cors(
    createCorsOptions({
      frontendUrl: process.env.FRONTEND_URL,
      isDevelopment: process.env.NODE_ENV !== 'production',
    })
  )
);

// Security headers. This service only ever returns JSON, so CSP protects nothing
// here and is disabled to avoid surprises; CORP has to be cross-origin because the
// frontend is served from a different origin than this API.
app.use(
  helmet({
    contentSecurityPolicy: false,
    crossOriginResourcePolicy: { policy: 'cross-origin' },
  })
);

// Body parser middleware
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));

// Request logging middleware (development)
if (process.env.NODE_ENV === 'development') {
  app.use((req, res, next) => {
    console.log(`${req.method} ${req.path}`);
    next();
  });
}

// Rate limiting
applyRateLimits(app);

// API Routes
app.use('/api/auth', authRoutes);
app.use('/api/admin', adminRoutes);
app.use('/api/profile', profileRoutes);
app.use('/api/quiz', quizRoutes);
app.use('/api/contact', contactRoutes);
app.use('/api/unsubscribe', unsubscribeRoutes);
app.use('/api/internal', internalRoutes);
app.use('/api/resume', resumeRoutes);
app.use('/api/resume-generator', resumeGeneratorRoutes);
app.use('/api/portfolio', portfolioRoutes);
app.use('/api/ats', atsRoutes);
app.use('/api/cs', csRoutes);
app.use('/api/mock-interview', mockInterviewRoutes);
app.use('/api/practice', practiceResultRoutes);
app.use('/api/roadmap', roadmapRoutes);
app.use('/api/progress', progressRoutes);
app.use('/api/feedback', feedbackRoutes);
app.use('/api/career-roles', careerRoleRoutes);

// Health check route
app.get('/health', (req, res) => {
  res.status(200).json({
    success: true,
    message: 'EduPath API is running',
    timestamp: new Date().toISOString(),
    environment: process.env.NODE_ENV,
  });
});

// Welcome route
app.get('/', (req, res) => {
  res.status(200).json({
    success: true,
    message: 'Welcome to EduPath API',
    version: '1.0.0',
    documentation: '/api/docs',
    endpoints: {
      auth: '/api/auth',
      profile: '/api/profile',
      quiz: '/api/quiz',
      contact: '/api/contact',
      resume: '/api/resume',
      resumeGenerator: '/api/resume-generator',
      portfolio: '/api/portfolio',
      ats: '/api/ats',
      cs: '/api/cs',
      mockInterview: '/api/mock-interview',
      roadmap: '/api/roadmap',
      progress: '/api/progress',
    },
  });
});

// 404 handler - must be after all other routes
app.use(notFound);

// Global error handler - must be last
app.use(errorHandler);

// Start server
const PORT = process.env.PORT || 5000;

const server = app.listen(PORT, () => {
  console.log('='.repeat(50));
  console.log(`EduPath Server is running`);
  console.log(`Port: ${PORT}`);
  console.log(`Environment: ${process.env.NODE_ENV || 'development'}`);
  console.log(`Started at: ${new Date().toLocaleString()}`);
  console.log('='.repeat(50));
  startScheduler();
  startAiWarmup();
});

// Handle unhandled promise rejections
process.on('unhandledRejection', (err) => {
  console.error('Unhandled Promise Rejection:', err);
  // Close server & exit process
  server.close(() => process.exit(1));
});

// Handle uncaught exceptions
process.on('uncaughtException', (err) => {
  console.error('Uncaught Exception:', err);
  server.close(() => process.exit(1));
});

export default app;
