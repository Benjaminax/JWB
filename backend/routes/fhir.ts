import { Router } from 'express';
import { requireAuth } from '../middleware/auth.js';
import { logger } from '../utils/logger.js';

const router = Router();

// Questionnaire defining all 22 AF-HIT criteria
const AF_HIT_QUESTIONNAIRE = {
  resourceType: "Questionnaire",
  id: "af-hit-score-framework-v1",
  url: "http://jwb-core.org/fhir/Questionnaire/af-hit-score-framework",
  version: "1.0.0",
  name: "AF_HIT_SCORE_Framework",
  title: "Africa Health Informatics Technical Score Framework",
  status: "active",
  publisher: "JWB CORE Project Team",
  description: "Standardized evaluation framework for African health applications covering Interoperability, WHO SMART Guidelines, Shared Services, Security & Privacy, and Africa Operational Readiness.",
  item: [
    {
      linkId: "D1",
      text: "Domain 1: Interoperability & FHIR",
      type: "group",
      item: [
        { linkId: "D1.1", text: "FHIR R4 Base Resource Compliance", type: "integer" },
        { linkId: "D1.2", text: "FHIR RESTful API Endpoints", type: "integer" },
        { linkId: "D1.3", text: "FHIR Terminology Binding", type: "integer" },
        { linkId: "D1.4", text: "SMART on FHIR Authorization", type: "integer" },
        { linkId: "D1.5", text: "Bulk FHIR Export ($export)", type: "integer" }
      ]
    },
    {
      linkId: "D2",
      text: "Domain 2: WHO SMART Guidelines",
      type: "group",
      item: [
        { linkId: "D2.1", text: "Clinical Decision Support Rules", type: "integer" },
        { linkId: "D2.2", text: "L2/L3 Guideline Representation", type: "integer" },
        { linkId: "D2.3", text: "Offline Capability & Sync", type: "integer" },
        { linkId: "D2.4", text: "Adaptive Questionnaires (SDC)", type: "integer" }
      ]
    },
    {
      linkId: "D3",
      text: "Domain 3: Shared Services",
      type: "group",
      item: [
        { linkId: "D3.1", text: "OpenHIE Architecture Alignment", type: "integer" },
        { linkId: "D3.2", text: "National Health ID Integration", type: "integer" },
        { linkId: "D3.3", text: "Facility Registry Integration", type: "integer" }
      ]
    },
    {
      linkId: "D4",
      text: "Domain 4: Security & Privacy",
      type: "group",
      item: [
        { linkId: "D4.1", text: "Data Encryption (at-rest & in-transit)", type: "integer" },
        { linkId: "D4.2", text: "Role-Based Access Control (RBAC)", type: "integer" },
        { linkId: "D4.3", text: "Audit Logging (IHE ATNA)", type: "integer" },
        { linkId: "D4.4", text: "Patient Consent Management", type: "integer" },
        { linkId: "D4.5", text: "Vulnerability Disclosure Policy", type: "integer" }
      ]
    },
    {
      linkId: "D5",
      text: "Domain 5: Africa Operational Readiness",
      type: "group",
      item: [
        { linkId: "D5.1", text: "Low-Bandwidth Optimization", type: "integer" },
        { linkId: "D5.2", text: "USSD / SMS Fallback Support", type: "integer" },
        { linkId: "D5.3", text: "Local Deployment Support", type: "integer" },
        { linkId: "D5.4", text: "Community Health Worker Workflows", type: "integer" },
        { linkId: "D5.5", text: "Country-Specific Regulatory Compliance", type: "integer" }
      ]
    }
  ]
};

router.get('/questionnaire', async (_req, res) => {
  try {
    return res.json(AF_HIT_QUESTIONNAIRE);
  } catch (error) {
    logger.error('Failed to return FHIR Questionnaire:', error);
    return res.status(500).json({ error: 'Internal server error' });
  }
});

export default router;
