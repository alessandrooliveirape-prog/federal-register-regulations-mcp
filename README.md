# US Federal Register Rules & Executive Orders Intelligence (MCP Ready)

Extract official **US Federal Register final rules, proposed rules, agency notices, and Presidential Executive Orders** directly from the **Federal Register REST API v1** — including document number, title, document type, issuing agencies, publication date, summary, PDF download URL, and official document link.

Fast, keyless, zero-proxy, and **MCP-ready** for regulatory compliance teams, law firms, policy analysts, FinTech/HealthTech monitors, and AI agents.

## Why use this Actor?

- **Official Daily US Regulatory Feed**: Queries `federalregister.gov/api/v1` directly with zero proxy cost and millisecond latency.
- **Targeted Legal & Policy Filters**: Filter by `searchQuery`, `documentType` (`RULE`, `PRORULE`, `NOTICE`, `PRESDOCU`), `agencySlug` (e.g., `securities-and-exchange-commission`, `food-and-drug-administration`), and date range.
- **MCP & Automation Ready**: Connect directly to Claude, ChatGPT (`https://mcp.apify.com`), n8n, Make, or Zapier for daily regulatory alerts.

## Input Parameters

| Field | Type | Default | Description |
| --- | --- | --- | --- |
| `searchQuery` | string | `""` | Optional keyword search (`artificial intelligence`, `tariff`, `cybersecurity`) |
| `documentType` | string | `ALL` | `ALL`, `RULE`, `PRORULE`, `NOTICE`, or `PRESDOCU` |
| `agencySlug` | string | `""` | Optional agency slug (`securities-and-exchange-commission`, etc.) |
| `dateFrom` | string | `""` | Optional start publication date (`YYYY-MM-DD`) |
| `dateTo` | string | `""` | Optional end publication date (`YYYY-MM-DD`) |
| `maxItems` | integer | `50` | Maximum documents to return (`1` to `2000`) |

## Sample Output

```json
{
  "documentNumber": "C1-2026-23555",
  "title": "Executive Compensation Disclosure Reform",
  "documentType": "Proposed Rule",
  "agency": "Securities and Exchange Commission",
  "publicationDate": "2026-12-17",
  "summary": "Executive Compensation Disclosure Reform",
  "pdfUrl": "https://www.govinfo.gov/content/pkg/FR-2026-12-17/pdf/C1-2026-23555.pdf",
  "documentUrl": "https://www.federalregister.gov/documents/2026/12/17/C1-2026-23555/executive-compensation-disclosure-reform",
  "agencySlug": "securities-and-exchange-commission",
  "scrapedAt": "2026-12-17T08:30:00.000Z"
}
```

## Pricing & Data Source

Uses **Pay-Per-Event (PPE)** billing so you only pay for the exact regulatory documents delivered (`apify-default-dataset-item`). Data is retrieved live from the public US **Federal Register API v1**. This Actor is an independent tool and is not affiliated with the Office of the Federal Register or NARA.
