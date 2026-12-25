import { describe, expect, it } from "vitest";
import worker from "../worker/index.js";

const env = { ASSETS: { fetch: async (req) => new Response(new URL(req.url).pathname) } };
const get = (url) => worker.fetch(new Request(url), env, {});

describe("page routing", () => {
  it("serves each page at the root of its own domain", async () => {
    expect(await (await get("https://ev.bysnstudio.com/?km=10")).text()).toBe("/ev");
    expect(await (await get("https://gas.bysnstudio.com/")).text()).toBe("/");
  });

  it.each(["gas", "ev"])("redirects /ev on the %s domain, keeping the share link's query", async (host) => {
    for (const path of ["/ev", "/ev/", "/ev.html"]) {
      const res = await get(`https://${host}.bysnstudio.com${path}?km=10`);
      expect(res.status).toBe(301);
      expect(res.headers.get("location")).toBe("https://ev.bysnstudio.com/?km=10");
    }
  });

  it("does not redirect /ev on other hosts, such as localhost", async () => {
    expect(await (await get("http://localhost:5173/ev")).text()).toBe("/ev");
  });
});
