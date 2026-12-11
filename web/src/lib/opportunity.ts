export const opportunityCategories = {
  internship: "Internship",
  scholarship: "Scholarship",
  fellowship: "Fellowship",
  "full-time job": "Full-time employment",
} as const;

export type OpportunityType = keyof typeof opportunityCategories;

/** Firestore opportunity after converting its deadline Timestamp to a UTC date. */
export interface OpportunityRecord {
  id: string;
  title: string;
  description: string;
  organisationName: string;
  ownerUid: string;
  type: OpportunityType;
  deadline: string;
  published: boolean;
  applicationUrl?: string;
}

/** id comes from the document key in webPublications. */
export interface WebPublication {
  id: string;
  status: "approved" | "withdrawn";
  sourceName: string;
  sourceUrl: string;
}

export type PublicOpportunity = Pick<
  OpportunityRecord,
  "id" | "title" | "description" | "organisationName" | "type" | "deadline"
> & {
  applicationUrl: string;
  sourceName: string;
  sourceUrl: string;
};

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function textFits(value: unknown, limit: number): value is string {
  return typeof value === "string" && value.trim().length > 0 && value.length <= limit;
}

function isOpportunityType(value: unknown): value is OpportunityType {
  return typeof value === "string" && Object.hasOwn(opportunityCategories, value);
}

function isCalendarDate(value: unknown): value is string {
  if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(value) || value.startsWith("0000")) {
    return false;
  }

  const date = new Date(value + "T00:00:00Z");
  return Number.isFinite(date.getTime()) && date.toISOString().slice(0, 10) === value;
}

function isHttpsLink(value: unknown): value is string {
  return typeof value === "string" && value.length <= 2048 &&
    !/[\s\\]/u.test(value) && !Array.from(value).some((char) => {
      const code = char.charCodeAt(0);
      return code <= 31 || code === 127;
    }) &&
    /^https:\/\/([a-z0-9]([a-z0-9-]*[a-z0-9])?\.)+[a-z]{2,63}([/?#].*)?$/i.test(value) &&
    value.startsWith("https://") && URL.canParse(value);
}

/** Apply the same visibility check and field allowlist to every public reader. */
export function toPublicOpportunity(
  opportunity: unknown,
  publication: unknown,
): PublicOpportunity | null {
  if (!isRecord(opportunity) || !isRecord(publication)) {
    return null;
  }

  const { id, title, description, organisationName, ownerUid, type, deadline, applicationUrl } = opportunity;
  const { sourceName, sourceUrl } = publication;

  if (
    opportunity.published !== true ||
    publication.status !== "approved" ||
    !textFits(id, 1500) || id.includes("/") || id === "." || id === ".." ||
    publication.id !== id ||
    !textFits(title, 120) ||
    !textFits(description, 4000) ||
    !textFits(organisationName, 120) ||
    !textFits(ownerUid, 128) ||
    !isOpportunityType(type) ||
    !isCalendarDate(deadline) ||
    !isHttpsLink(applicationUrl) ||
    !textFits(sourceName, 120) ||
    !isHttpsLink(sourceUrl)
  ) {
    return null;
  }

  return { id, title, description, organisationName, type, deadline, applicationUrl, sourceName, sourceUrl };
}
