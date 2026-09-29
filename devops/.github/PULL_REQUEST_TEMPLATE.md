## 📋 Compliance Scan Results

The automated compliance scan has completed with the following results:

### 🔍 Scan Summary
- **Commit**: `{{ commitSha }}`
- **Branch**: `{{ branchName }}`
- **Scan Date**: `{{ scanDate }}`

### 📊 Compliance Scores
- **Overall Score**: `{{ overallScore }}%`
- **HIPAA Compliance**: `{{ hipaaScore }}%`
- **FHIR Conformance**: `{{ fhirScore }}%`
- **App Store Readiness**: `{{ appStoreScore }}%`

### ⚠️ Issues Found
- **Critical**: `{{ criticalIssues }}`
- **High**: `{{ highIssues }}`
- **Medium**: `{{ mediumIssues }}`
- **Low**: `{{ lowIssues }}`

### ✅ Certification Status
- **Level**: `{{ certificationLevel }}`
- **Status**: `{{ certificationStatus }}`

### 📝 Recommendations
{{ recommendations }}

---

## 🧪 Manual Testing Checklist
- [ ] Frontend builds successfully
- [ ] Backend server starts without errors
- [ ] Compliance scan runs and completes
- [ ] PDF report generation works
- [ ] AI chat functionality operates correctly
- [ ] All pages load without errors

## 🔧 Review Focus Areas
- **Security**: Check for any new dependencies with vulnerabilities
- **Performance**: Monitor bundle size and load times
- **Compliance**: Ensure no new HIPAA/GDPR violations introduced
- **Code Quality**: Review code for maintainability and best practices