# Deployment Guide

## CI/CD Pipeline

The project uses GitHub Actions for continuous integration and deployment. Workflows are configured in `.github/workflows/`:

### Main CI/CD Workflow (`.github/workflows/ci-cd.yml`)
- Tests on Node.js 20.x and 22.x
- Runs type checking and tests
- Builds frontend production bundle
- Performs security scanning with CodeQL
- Uploads build artifacts

### Compliance Scan Workflow (`.github/workflows/compliance-scan.yml`)
- Runs the JWB3 scanner on the repository
- Checks for compliance issues
- Generates compliance reports

### Dependency Check Workflow (`.github/workflows/dependency-check.yml`)
- Scans for dependency vulnerabilities
- Fails on moderate severity issues

## Environment Variables

Required environment variables for production:

### Backend (`.env`)
```env
NODE_ENV=production
PORT=3001
MONGODB_URI=mongodb://localhost:27017/jwb-core
JWT_SECRET=<unique-32-char-secret>
REFRESH_TOKEN_SECRET=<unique-32-char-secret>
CSRF_SECRET=<unique-32-char-secret>
GROQ_API_KEY=<optional-groq-api-key>
HUGGINGFACE_API_KEY=<optional-huggingface-api-key>
```

### Frontend (`.env`)
```env
VITE_API_URL=https://your-api-domain.com
```

## Deployment Platforms

### Docker Deployment
```bash
# Build and run with Docker
docker build -t jwb3-scanner .
docker run -p 3001:3001 -p 5173:5173 jwb3-scanner
```

### Traditional Deployment
```bash
# Install dependencies
npm ci

# Build frontend
npm run build

# Start backend
npm run dev:server
```

## Security Considerations

1. Never commit `.env` files
2. Use strong, unique secrets for JWT and CSRF
3. Enable rate limiting in production
4. Configure CORS for your production domain
5. Use HTTPS in production
6. Regular dependency updates and security scanning

## Monitoring

The application includes Sentry integration for error tracking. Configure:
```env
SENTRY_DSN=<your-sentry-dsn>
SENTRY_TRACES_SAMPLE_RATE=0.05
```