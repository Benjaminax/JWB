export interface SbomComponent {
  name: string;
  version: string;
  purl?: string;
  type: 'library' | 'framework' | 'application';
  ecosystem?: string;
}

export interface CycloneDxSbom {
  $schema: string;
  bomFormat: 'CycloneDX';
  specVersion: '1.5';
  serialNumber: string;
  version: 1;
  metadata: {
    timestamp: string;
    tools: Array<{ vendor: string; name: string; version: string }>;
    component?: {
      name: string;
      type: string;
    };
  };
  components: Array<{
    type: string;
    name: string;
    version: string;
    purl?: string;
  }>;
  vulnerabilities?: Array<{
    id: string;
    source?: { name: string; url: string };
    ratings?: Array<{ severity: string }>;
    description?: string;
  }>;
}

/**
 * Generate a CycloneDX 1.5 JSON Software Bill of Materials (SBOM).
 */
export function generateCycloneDxSbom(
  projectName: string,
  components: SbomComponent[],
  vulnerabilities: Array<{ id: string; description: string; severity?: string }> = []
): CycloneDxSbom {
  const timestamp = new Date().toISOString();
  const serialUuid = `urn:uuid:${Math.random().toString(36).substring(2, 10)}-${Date.now()}`;

  return {
    $schema: 'http://cyclonedx.org/schema/bom-1.5.json',
    bomFormat: 'CycloneDX',
    specVersion: '1.5',
    serialNumber: serialUuid,
    version: 1,
    metadata: {
      timestamp,
      tools: [
        {
          vendor: 'JWB CORE',
          name: 'JWB3 Compliance Scanner',
          version: '1.0.0',
        },
      ],
      component: {
        name: projectName || 'HealthApplication',
        type: 'application',
      },
    },
    components: components.map((c) => ({
      type: c.type || 'library',
      name: c.name,
      version: c.version,
      purl: c.purl || (c.ecosystem ? `pkg:${c.ecosystem.toLowerCase()}/${c.name}@${c.version}` : undefined),
    })),
    vulnerabilities: vulnerabilities.map((v) => ({
      id: v.id,
      source: {
        name: 'OSV.dev',
        url: `https://osv.dev/vulnerability/${v.id}`,
      },
      ratings: [
        {
          severity: v.severity || 'HIGH',
        },
      ],
      description: v.description,
    })),
  };
}
