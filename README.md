@a college project focused on following SE principles and building a coordinated project between team members 
@note that this is not the exact repo where project was conducted as it was help in a private college controlled repo
# AI-Powered Content Management and Organization Tool

**Project ID:** P27  
**Course:** UE23CS341A  
**Academic Year:** 2025  
**Semester:** 5th Sem  
**Campus:** RR  
**Branch:** CSE  
**Section:** G  
**Team:** TECH TORNADOES

## 📋 Project Description

An intelligent document and media organizer that automatically categorizes files, extracts metadata, and provides smart search capabilities using natural language processing. The system features:

- **AI-Powered Classification**: Automatic content categorization using machine learning
- **Semantic Search**: Natural language search across documents
- **Taxonomy Management**: Customizable category hierarchies
- **Cloud Integration**: Google Drive synchronization
- **Role-Based Access Control**: Secure multi-user environment
- **Real-time Analytics**: Activity monitoring and health dashboards

This repository contains the source code and documentation for the AI-Powered Content Management and Organization Tool project, developed as part of the UE23CS341A course at PES University.

## 🧑‍💻 Development Team (TECH TORNADOES)

- [@OMNEJAKAR](https://github.com/OMNEJAKAR) - Scrum Master
- [@parthivkumar04](https://github.com/parthivkumar04) - Developer Team
- [@OmkarArundekar1](https://github.com/OmkarArundekar1) - Developer Team
- [@Nixonfernandes-18](https://github.com/Nixonfernandes-18) - Developer Team

## 👨‍🏫 Teaching Assistants

- [@dhruva1311](https://github.com/dhruva1311)
- [@aadhyadarshan](https://github.com/aadhyadarshan)

## 👨‍⚖️ Faculty Supervisor

- [@Sivagamasundari](https://github.com/Sivagamasundari)

---

## 🚀 Getting Started

### Prerequisites

- **Node.js** (v20 or higher)
- **MongoDB** (v7 or higher)
- **npm** or **yarn**
- **Git**

### Installation

1. **Clone the repository**
```bash
git clone https://github.com/pestechnology/PESU_RR_CSE_G_P27_AI_Powered_Content_Management_and_Organization_Too_TECH-TORNADOES.git
cd PESU_RR_CSE_G_P27_AI_Powered_Content_Management_and_Organization_Too_TECH-TORNADOES
```

2. **Install dependencies**

**Backend:**
```bash
cd backend
npm install
```

**Frontend:**
```bash
cd frontend
npm install
```

3. **Configure environment variables**

**Backend** (`backend/.env`):
```env
MONGODB_URI=mongodb://localhost:27017/ai-cms
JWT_SECRET=your-secret-key
JWT_EXPIRES_IN=7d
PORT=5050
```

**Frontend** (`frontend/.env`):
```env
VITE_API_URL=http://localhost:5050
```

4. **Run the application**

**Backend:**
```bash
cd backend
npm run dev
```

**Frontend:**
```bash
cd frontend
npm run dev
```

The application will be available at:
- Frontend: http://localhost:5173
- Backend API: http://localhost:5050

---

## 📁 Project Structure

```
PESU_RR_CSE_G_P27_AI_Powered_Content_Management_and_Organization_Too_TECH-TORNADOES/
├── backend/                    # Backend API (Node.js + Express)
│   ├── src/
│   │   ├── controllers/       # Request handlers
│   │   ├── models/            # MongoDB schemas
│   │   ├── routes/            # API routes
│   │   ├── services/          # Business logic
│   │   ├── middleware/        # Auth & validation
│   │   └── __tests__/         # Backend tests
│   ├── package.json
│   └── eslint.config.js
│
├── frontend/                   # Frontend (React + Vite)
│   ├── src/
│   │   ├── components/        # React components
│   │   ├── pages/             # Page components
│   │   ├── contexts/          # React contexts
│   │   ├── hooks/             # Custom hooks
│   │   ├── utils/             # Utility functions
│   │   ├── api/               # API client
│   │   └── __tests__/         # Frontend tests
│   ├── package.json
│   └── eslint.config.js
│
├── .github/
│   └── workflows/
│       └── ci-cd.yml          # CI/CD pipeline
│
├── demofiles/                 # Sample files for testing
├── quality-report.js          # Quality metrics script
├── package.json               # Root package
└── README.md                  # This file
```

---

## 🎯 Features

### 🤖 AI-Powered Classification
- Automatic document categorization
- Content analysis and metadata extraction
- Support for multiple file formats (PDF, TXT, DOCX, images)

### 🔍 Semantic Search
- Natural language query processing
- Vector-based similarity search
- Faceted filtering and advanced search

### 📊 Taxonomy Management
- Hierarchical category structures
- Custom taxonomy creation
- Category suggestions and auto-tagging

### ☁️ Cloud Integration
- Google Drive synchronization
- Automatic file scanning
- Cloud storage management

### 🔐 Security & Access Control
- JWT-based authentication
- Role-based permissions (Admin, Power User, Viewer)
- Secure API endpoints

### 📈 Analytics & Monitoring
- Activity logging
- System health monitoring
- User analytics dashboard

---

## 🛠️ Development Guidelines

### Branching Strategy

- `main`: Production-ready code
- `develop`: Development branch
- `feature/*`: Feature branches
- `bugfix/*`: Bug fix branches

### Commit Messages

Follow conventional commit format:
- `feat:` New features
- `fix:` Bug fixes
- `docs:` Documentation changes
- `style:` Code style changes
- `refactor:` Code refactoring
- `test:` Test-related changes
- `chore:` Build/tooling changes

### Code Review Process

1. Create feature branch from `develop`
2. Make changes and commit
3. Create Pull Request to `develop`
4. Request review from team members
5. Ensure CI/CD checks pass
6. Merge after approval

---

## 🧪 Testing

### Run Tests

**Frontend:**
```bash
cd frontend
npm test                    # Run tests
npm run test:coverage       # Run with coverage
```

**Backend:**
```bash
cd backend
npm test                    # Run tests
npm run test:coverage       # Run with coverage
```

**All Projects:**
```bash
npm run test:all           # Run all tests
```

### Test Coverage

Current coverage status:
- **Frontend**: 80.55% ✅
- **Backend**: 76%+ ✅
- **Overall**: 78%+ ✅

Target: ≥75% coverage

---

## 📊 Quality Metrics

### Linting

**Check linting:**
```bash
npm run lint:all           # Check all
npm run lint:frontend      # Frontend only
npm run lint:backend       # Backend only
```

**Auto-fix issues:**
```bash
cd frontend && npm run lint
cd backend && npm run lint
```

**Current Scores:**
- Frontend: **10/10** ✅
- Backend: **10/10** ✅
- Target: ≥7.5/10

### Security Audit

```bash
npm run audit:all          # Check all
npm run audit:frontend     # Frontend only
npm run audit:backend      # Backend only
```

**Current Status:**
- Critical: 0 ✅
- High: 0 ✅
- Moderate: 5 (dev dependencies only)

### Quality Report

Generate comprehensive quality report:
```bash
npm run quality:report
```

---

## 🚀 CI/CD Pipeline

The project uses GitHub Actions for continuous integration and deployment.

### Pipeline Stages

1. **Build** - Install dependencies and build
2. **Lint** - ESLint checks (10/10 score required)
3. **Test** - Run all tests
4. **Coverage** - Check coverage (≥75% required)
5. **Security** - npm audit (no critical/high allowed)
6. **Deploy** - Deploy to staging/production
7. **Summary** - Pipeline status report

### Workflow Triggers

- Push to `main` or `develop`
- Pull requests to `main` or `develop`

### Quality Gates

| Gate | Threshold | Status |
|------|-----------|--------|
| Lint Score | ≥7.5/10 | ✅ 10/10 |
| Coverage | ≥75% | ✅ 80.55% |
| Security | 0 critical/high | ✅ Pass |

---

## 📚 Documentation

- [Quick Start Guide](QUICK-START.md)
- [Quick Reference](QUICK_REFERENCE.md)
- [Quality Setup](QUALITY_SETUP_SUMMARY.md)
- [CI/CD Analysis](CICD_ANALYSIS.md)
- [Final Quality Report](FINAL_CI_CD_STATUS.md)

### API Documentation

Backend API runs on `http://localhost:5050`

**Authentication:**
- `POST /api/auth/register` - Register new user
- `POST /api/auth/login` - Login user
- `GET /api/auth/me` - Get current user

**Documents:**
- `GET /api/documents` - List documents
- `POST /api/documents` - Upload document
- `GET /api/documents/:id` - Get document details

**Search:**
- `POST /api/search/semantic` - Semantic search
- `GET /api/search/filters` - Get available filters

**Taxonomy:**
- `GET /api/taxonomy` - Get taxonomy tree
- `POST /api/taxonomy` - Create category
- `PUT /api/taxonomy/:id` - Update category

---

## 🔧 Tech Stack

### Frontend
- **React** 19.1.1 - UI framework
- **Vite** 5.4.0 - Build tool
- **React Router** 7.9.5 - Routing
- **Axios** 1.13.2 - HTTP client
- **Jest** 30.2.0 - Testing framework

### Backend
- **Node.js** 20+ - Runtime
- **Express** 5.1.0 - Web framework
- **MongoDB** 8.19.3 - Database
- **Mongoose** - ODM
- **JWT** - Authentication
- **Groq SDK** - AI classification
- **Jest** 29.7.0 - Testing framework

### DevOps
- **GitHub Actions** - CI/CD
- **ESLint** - Code linting
- **Jest** - Testing & coverage
- **npm audit** - Security scanning

---

## 🐛 Troubleshooting

### Common Issues

**MongoDB Connection Error:**
```bash
# Ensure MongoDB is running
mongod --dbpath /path/to/data
```

**Port Already in Use:**
```bash
# Change port in .env file
PORT=5051  # Backend
VITE_PORT=5174  # Frontend
```

**Dependencies Issues:**
```bash
# Clear cache and reinstall
rm -rf node_modules package-lock.json
npm install
```

---

## 📄 License

This project is developed for educational purposes as part of the PES University UE23CS341A curriculum.

---

**Course:** UE23CS341A  
**Institution:** PES University  
**Academic Year:** 2025  
**Semester:** 5th Sem  
**Campus:** RR Campus  
**Branch:** Computer Science and Engineering  
**Section:** G

---
