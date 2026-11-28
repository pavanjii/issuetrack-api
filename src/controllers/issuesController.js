const store = require("../data/store");
const { validateCreate, validateUpdate } = require("../validation");

function parsePaging(query) {
  const errors = [];
  let limit;
  let offset = 0;
  if (query.limit !== undefined) {
    limit = Number(query.limit);
    if (!Number.isInteger(limit) || limit < 1 || limit > 100) {
      errors.push("limit must be an integer between 1 and 100");
    }
  }
  if (query.offset !== undefined) {
    offset = Number(query.offset);
    if (!Number.isInteger(offset) || offset < 0) {
      errors.push("offset must be a non-negative integer");
    }
  }
  return { limit, offset, errors };
}

function listIssues(req, res) {
  const { status, priority, service } = req.query;
  const { limit, offset, errors } = parsePaging(req.query);
  if (errors.length) return res.status(400).json({ errors });

  const issues = store.list({ status, priority, service });

  // Without limit/offset the response is exactly what it was before.
  if (limit === undefined && offset === 0) {
    return res.json({ count: issues.length, issues });
  }

  const end = limit === undefined ? undefined : offset + limit;
  const page = issues.slice(offset, end);
  res.json({
    count: page.length,
    total: issues.length,
    limit: limit === undefined ? null : limit,
    offset,
    issues: page,
  });
}

function getIssue(req, res) {
  const issue = store.findById(req.params.id);
  if (!issue) return res.status(404).json({ error: "issue not found" });
  res.json(issue);
}

function createIssue(req, res) {
  const errors = validateCreate(req.body);
  if (errors.length) return res.status(400).json({ errors });
  const issue = store.create(req.body);
  res.status(201).json(issue);
}

function updateIssue(req, res) {
  const existing = store.findById(req.params.id);
  if (!existing) return res.status(404).json({ error: "issue not found" });
  const errors = validateUpdate(req.body);
  if (errors.length) return res.status(400).json({ errors });
  const updated = store.update(req.params.id, req.body);
  res.json(updated);
}

function deleteIssue(req, res) {
  const removed = store.remove(req.params.id);
  if (!removed) return res.status(404).json({ error: "issue not found" });
  res.status(204).send();
}

module.exports = { listIssues, getIssue, createIssue, updateIssue, deleteIssue };
