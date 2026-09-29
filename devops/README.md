# DevOps Configuration

This directory contains DevOps and CI/CD documentation and templates for the JWB3 project.

## CI/CD Workflows

The GitHub Actions workflows are located in `.github/workflows/` (GitHub's required location):

- `ci-cd.yml` - Main CI/CD pipeline for testing and building
- `compliance-scan.yml` - Automated compliance scanning workflow
- `dependency-check.yml` - Dependency vulnerability scanning

## Pull Request Template

The `PULL_REQUEST_TEMPLATE.md` file provides a template for pull requests to ensure consistent documentation and review processes.

## Deployment Notes

For production deployment, ensure the following environment variables are configured:
- Database connections
- API keys for external services
- Security secrets (JWT, CSRF, etc.)
- OAuth provider credentials

See the main project README.md for detailed setup instructions.