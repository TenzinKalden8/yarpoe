import assert from "node:assert/strict";
import { test } from "node:test";
import { filterOpportunities, findPublicOpportunity, isExpired, publicCatalogue } from "../src/lib/discovery.ts";
import { demonstrationListings } from "../src/lib/fixtures.ts";

test("search combines case-insensitive terms and category filters", () => {
  const listings = publicCatalogue(demonstrationListings);
  const matches = filterOpportunities(listings, "  JUNIPER   archive ", "internship");
  assert.deepEqual(matches.map(({ id }) => id), ["community-archive-internship"]);
  assert.equal(filterOpportunities(listings, "juniper", "scholarship").length, 0);
  assert.equal(filterOpportunities(listings, "missing keyword", "").length, 0);
  assert.equal(filterOpportunities(listings, "", "").length, listings.length);
});

test("catalogue and detail lookup both exclude ineligible listings", () => {
  const [draft, withdrawn, approved] = demonstrationListings;
  const records = [
    { ...draft, opportunity: { ...draft.opportunity, published: false } },
    { ...withdrawn, publication: { ...withdrawn.publication, status: "withdrawn" } },
    approved,
  ];
  assert.deepEqual(publicCatalogue(records).map(({ id }) => id), [approved.opportunity.id]);
  assert.equal(findPublicOpportunity(records, draft.opportunity.id), undefined);
  assert.equal(findPublicOpportunity(records, withdrawn.opportunity.id), undefined);
  assert.equal(findPublicOpportunity(records, "missing"), undefined);
  assert.equal(findPublicOpportunity(records, approved.opportunity.id)?.sourceUrl, approved.publication.sourceUrl);
});

test("deadline day is inclusive through midnight in India", () => {
  assert.equal(isExpired("2027-02-15", new Date("2027-02-15T18:29:59Z")), false);
  assert.equal(isExpired("2027-02-15", new Date("2027-02-15T18:30:00Z")), true);
});
