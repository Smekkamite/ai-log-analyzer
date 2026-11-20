import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import vm from "node:vm";
import path from "node:path";

const source = readFileSync(new URL("./server.js", import.meta.url), "utf8");
function setup({ provider = async () => ({ severity: "low", summary: "OK", issues: [], recommendedActions: [] }) } = {}) {
  const routes = new Map();
  let multerOptions;
  const express = () => ({
    use() {},
    get(url, ...handlers) { routes.set("GET " + url, handlers); },
    post(url, ...handlers) { routes.set("POST " + url, handlers); },
    listen() { throw Error("Should not listen during import"); }
  });
  express.json = () => () => {};
  express.static = () => () => {};
  function multer(options) {
    multerOptions = options;
    return { single: field => {
      assert.equal(field, "logfile");
      return (req, res, callback) => callback(req.uploadError || null);
    } };
  }
  multer.memoryStorage = () => ({ memory: true });
  const module = { exports: {} };
  const require = id => {
    if (id === "express") return express;
    if (id === "multer") return multer;
    if (id === "path") return path;
    if (id === "./services/ollamaProvider") return { analyzeLogWithOllama: provider, getTimeoutMs: () => 120000 };
    throw Error("Unexpected require: " + id);
  };
  vm.runInNewContext(source, { module, exports: module.exports, require, process: { env: {} },
    Buffer, __dirname: "/app/backend", console: { log() {} } });
  return { routes, options: multerOptions };
}
function response() {
  return { statusCode: 200, body: null,
    status(value) { this.statusCode = value; return this; },
    json(value) { this.body = value; return this; } };
}
function file(name, text) {
  const buffer = Buffer.from(text);
  return { originalname: name, size: buffer.length, buffer };
}

test("upload uses memory storage, one-megabyte limit and rejects wrong extensions", () => {
  const { options } = setup();
  assert.equal(options.storage.memory, true);
  assert.equal(options.limits.fileSize, 1024 * 1024);
  let error = null;
  options.fileFilter({}, { originalname: "notes.exe" }, e => { error = e; });
  assert.equal(error.code, "UNSUPPORTED_FILE_TYPE");
  options.fileFilter({}, { originalname: "notes.LOG" }, e => { error = e || null; });
  assert.equal(error, null);
});

test("upload returns content and rejects empty, missing and oversized files", () => {
  const { routes } = setup();
  const [validate, upload] = routes.get("POST /upload-log");
  let res = response();
  validate({ file: file("sample.log", "ERROR db") }, res, () => upload({ file: file("sample.log", "ERROR db"), logContent: "ERROR db" }, res));
  assert.equal(res.statusCode, 200);
  assert.equal(res.body.content, "ERROR db");

  res = response();
  validate({}, res, () => { throw Error("Unexpected next"); });
  assert.equal(res.statusCode, 400);

  res = response();
  validate({ file: file("empty.log", "") }, res, () => { throw Error("Unexpected next"); });
  assert.equal(res.statusCode, 400);

  res = response();
  validate({ uploadError: { code: "LIMIT_FILE_SIZE" } }, res, () => { throw Error("Unexpected next"); });
  assert.equal(res.statusCode, 413);
});

test("health exposes the configured analysis timeout", () => {
  const { routes } = setup();
  const res = response();
  routes.get("GET /health")[0]({}, res);
  assert.equal(res.body.analysisTimeoutMs, 120000);
});
test("analysis errors use distinct safe HTTP responses", async () => {
  for (const [code, status, message] of [
    ["OLLAMA_UNAVAILABLE", 503, "Local Ollama service is unavailable"],
    ["OLLAMA_TIMEOUT", 504, "Ollama analysis timed out"],
    ["BAD_SCHEMA", 502, "Ollama returned an invalid analysis"]
  ]) {
    const { routes } = setup({ provider: async () => { const error = Error("private detail"); error.code = code; throw error; } });
    const [validate, analyze] = routes.get("POST /analyze-log");
    const req = { file: file("errors.txt", "ERROR sample") };
    const res = response();
    let continuation;
    validate(req, res, () => { continuation = analyze(req, res); });
    await continuation;
    assert.equal(res.statusCode, status);
    assert(res.body.error.startsWith(message));
    assert(!JSON.stringify(res.body).includes("private"));
  }
});
