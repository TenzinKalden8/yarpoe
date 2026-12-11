import assert from "node:assert/strict";
import { test } from "node:test";
import {
  toPublicOpportunity,
  type OpportunityRecord,
  type WebPublication,
} from "../src/lib/opportunity.ts";

const opportunity: OpportunityRecord = {
  id: "demo-listing",
  title: "Demo Fellowship",
  description: "A fictional listing.",
  organisationName: "Demo Organisation",
  ownerUid: "private-editor-uid",
  type: "fellowship",
  deadline: "2028-02-29",
  published: true,
  applicationUrl: "https://example.org/apply",
};
const publication: WebPublication = {
  id: opportunity.id,
  status: "approved",
  sourceName: "Demo Publisher",
  sourceUrl: "https://example.org/source",
};

test("an approved and published opportunity exposes only public fields", () => {
  assert.deepEqual(
    toPublicOpportunity({ ...opportunity, privateNote: "internal" }, { ...publication, approvedBy: "internal" }),
    {
      id: opportunity.id,
      title: opportunity.title,
      description: opportunity.description,
      organisationName: opportunity.organisationName,
      type: opportunity.type,
      deadline: opportunity.deadline,
      applicationUrl: opportunity.applicationUrl,
      sourceName: publication.sourceName,
      sourceUrl: publication.sourceUrl,
    },
  );
});

test("a draft is private even with an approved web publication", () => {
  assert.equal(toPublicOpportunity({ ...opportunity, published: false }, publication), null);
});

test("a withdrawn web publication hides a still-published mobile listing", () => {
  assert.equal(toPublicOpportunity(opportunity, { ...publication, status: "withdrawn" }), null);
});

test("a legacy-only mobile listing is private on the web", () => {
  assert.equal(toPublicOpportunity(opportunity, undefined), null);
});

test("malformed data is ineligible", () => {
  for (const badOpportunity of [
    null,
    { ...opportunity, published: "true" },
    { ...opportunity, title: " " },
    { ...opportunity, deadline: "2027-02-29" },
    { ...opportunity, type: "toString" },
    { ...opportunity, applicationUrl: undefined },
    { ...opportunity, applicationUrl: "https://example.org@private.example/apply" },
  ]) {
    assert.equal(toPublicOpportunity(badOpportunity, publication), null);
  }
  for (const badPublication of [
    [],
    { ...publication, id: "another-listing" },
    { ...publication, status: "pending" },
    { ...publication, sourceName: "" },
    { ...publication, sourceUrl: "http://example.org/source" },
  ]) {
    assert.equal(toPublicOpportunity(opportunity, badPublication), null);
  }
});
