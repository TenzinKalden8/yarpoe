import type { OpportunityRecord, WebPublication } from "./opportunity";

const demonstrationRecords = [
  {
    id: "community-archive-internship",
    title: "Community Archive Internship",
    description: "Help organise a small digital collection and document stories shared by community members.",
    organisationName: "Juniper Archive Studio",
    type: "internship",
    deadline: "2027-02-15",
  },
  {
    id: "study-support-scholarship",
    title: "First-Year Study Scholarship",
    description: "A study grant for students beginning an undergraduate programme and planning their first year of study.",
    organisationName: "Open Hills Education Trust",
    type: "scholarship",
    deadline: "2027-02-28",
  },
  {
    id: "community-research-fellowship",
    title: "Community Research Fellowship",
    description: "Develop a small research project on language, local history, or community life with guidance from a mentor.",
    organisationName: "Snowline Research Collective",
    type: "fellowship",
    deadline: "2027-03-12",
  },
  {
    id: "completed-language-internship",
    title: "Language Resource Internship",
    description: "Help prepare language-learning materials for a fictional community library.",
    organisationName: "Cedar Language Library",
    type: "internship",
    deadline: "2026-10-20",
  },
  {
    id: "programme-coordinator",
    title: "Programme Coordinator",
    description: "Coordinate workshops, support participants, and help an education team keep its programmes running smoothly.",
    organisationName: "Bridge Valley Learning",
    type: "full-time job",
    deadline: "2027-03-25",
  },
] as const satisfies readonly Omit<OpportunityRecord, "ownerUid" | "published" | "applicationUrl">[];

export const demonstrationListings = demonstrationRecords.map((record) => ({
  opportunity: {
    ...record,
    ownerUid: "demo-editor",
    published: true,
    applicationUrl: `https://example.org/apply/${record.id}`,
  },
  publication: {
    id: record.id,
    status: "approved",
    sourceName: record.organisationName,
    sourceUrl: `https://example.org/opportunities/${record.id}`,
  },
})) satisfies { opportunity: OpportunityRecord; publication: WebPublication }[];
