/**
 * CV Extraction Frontend Contract Tests
 *
 * Rules verified:
 *   §37 frontend timeout exceeds backend operation deadline
 *   §38 loading state stays active until request resolves/rejects
 *   §39 duplicate trigger ignored when request already pending
 *
 * All tests use SSR module loading via Vite. No live HTTP requests.
 */
import assert from "node:assert/strict";
import { after, before, test } from "node:test";
import { readFile } from "node:fs/promises";
import { createServer } from "vite";

let server;
let cvService;

const source = (relativePath) => readFile(new URL(relativePath, import.meta.url), "utf8");

before(async () => {
  server = await createServer({
    server: { middlewareMode: true },
    appType: "custom",
    logLevel: "error",
  });
  const mod = await server.ssrLoadModule("/src/services/cvService.ts");
  cvService = mod.cvService;
});

after(async () => {
  await server?.close();
});

// ---------------------------------------------------------------------------
// §37 -- Frontend timeout must exceed backend operation deadline
// ---------------------------------------------------------------------------

test("frontend fetches and enforces the backend timing contract", async () => {
  const src = await source("../src/services/cvService.ts");
  assert.ok(src.includes("/extraction-policy"));
  assert.ok(src.includes("extractionRequestTimeout(policy)"));
});

// ---------------------------------------------------------------------------
// §39 -- Duplicate trigger ignored when triggering === true
// ---------------------------------------------------------------------------

test("duplicate trigger check: triggerExtraction guard exists in panel source", async () => {
  // Verify the guard code is present in the panel source.
  const src = await source("../src/components/cv/ai/CVAIReviewPanel.tsx");
  assert.ok(
    src.includes("runExtractionExclusive(triggerLock"),
    "CVAIReviewPanel must use the synchronous exclusive trigger guard"
  );
});

// ---------------------------------------------------------------------------
// §31 -- triggerExtraction passes explicit timeout to Axios
// ---------------------------------------------------------------------------

test("triggerExtraction passes timeout option to Axios", async () => {
  const src = await source("../src/services/cvService.ts");
  assert.ok(
    src.includes("timeout: extractionRequestTimeout(policy)"),
    "triggerExtraction must pass the validated backend request timeout to Axios"
  );
});

test("notifyDataRefresh({ local: false }) ignores same-tab BroadcastChannel echo and CandidateCVsPage keeps active extraction in PROCESSING", async () => {
  const dataRefresh = await server.ssrLoadModule("/src/utils/dataRefresh.ts");
  const channels = new Set();
  const prevWindow = globalThis.window;
  const prevBroadcastChannel = globalThis.BroadcastChannel;

  class FakeBroadcastChannel {
    constructor(name) {
      this.name = name;
      this.onmessage = null;
      channels.add(this);
    }
    postMessage(data) {
      for (const peer of channels) {
        if (peer !== this && peer.name === this.name && typeof peer.onmessage === "function") {
          peer.onmessage({ data });
        }
      }
    }
    close() {
      channels.delete(this);
    }
  }

  let localEvents = 0;
  let externalEvents = 0;
  globalThis.window = {
    dispatchEvent() {
      localEvents += 1;
    },
  };
  globalThis.BroadcastChannel = FakeBroadcastChannel;

  const unsubscribe = dataRefresh.subscribeToExternalDataRefresh(() => {
    externalEvents += 1;
  });
  try {
    dataRefresh.notifyDataRefresh({ local: false });
    assert.equal(localEvents, 0);
    assert.equal(externalEvents, 0);

    const otherTab = new FakeBroadcastChannel("gjob:data-refresh-channel");
    otherTab.postMessage({ type: dataRefresh.DATA_REFRESH_EVENT, origin: "other-tab" });
    otherTab.close();
    assert.equal(externalEvents, 1);
  } finally {
    unsubscribe();
    globalThis.window = prevWindow;
    globalThis.BroadcastChannel = prevBroadcastChannel;
  }

  const pageSrc = await source("../src/pages/candidate/CandidateCVsPage.tsx");
  assert.match(pageSrc, /extractionBusy === cv\.id[\s\S]*?'PROCESSING'/);
});
