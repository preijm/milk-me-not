import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { thumbnailPath, toThumbnail, THUMB_OPTIONS, FULL_OPTIONS } from "./imageCompression";

/**
 * The resizing itself needs a canvas that actually rasterises, which jsdom
 * does not have — `toBlob` there returns nothing. What is worth pinning down
 * without a browser is the naming convention, because three separate places
 * derive it independently: the upload, the feed card, and the backfill script.
 * If they disagree, the feed silently serves full-size photos forever.
 */
describe("thumbnailPath", () => {
  it("prefixes the file, keeping it inside the uploader's own folder", () => {
    expect(thumbnailPath("a3f/1787640806472_img.jpg")).toBe("a3f/thumb_1787640806472_img.jpg");
  });

  it("stays at one folder deep, which is all the storage policy permits", () => {
    // `array_length(storage.foldername(name), 1) = 1` in the milk-pictures
    // insert policy. A `thumbs/` folder would be rejected outright.
    const path = thumbnailPath("85dba6c1-b7a6-4b06-a911-b50896750370/1778648970054_20260512.jpg");
    expect(path.split("/")).toHaveLength(2);
    expect(path.startsWith("85dba6c1-b7a6-4b06-a911-b50896750370/")).toBe(true);
  });

  it("handles a bare filename with no folder at all", () => {
    expect(thumbnailPath("shot.jpg")).toBe("thumb_shot.jpg");
  });

  it("is not idempotent, so nothing may apply it twice", () => {
    // The backfill filters `/thumb_` out of its work list for this reason.
    expect(thumbnailPath(thumbnailPath("a/b.jpg"))).toBe("a/thumb_thumb_b.jpg");
  });
});

/**
 * The halving chain, with a canvas that only records what it is asked to do.
 * No pixels are checked — that still needs a real browser — but the sizes of
 * each step and which canvas feeds the next are pinned down here.
 */
describe("toThumbnail", () => {
  interface FakeCanvas {
    width: number;
    height: number;
    drawImage: ReturnType<typeof vi.fn>;
    getContext: () => unknown;
    toBlob: (cb: (blob: Blob | null) => void, type: string, quality: number) => void;
  }

  let canvases: FakeCanvas[];

  beforeEach(() => {
    canvases = [];
    const realCreate = document.createElement.bind(document);
    vi.spyOn(document, "createElement").mockImplementation(((tag: string) => {
      if (tag !== "canvas") return realCreate(tag);
      const drawImage = vi.fn();
      const canvas: FakeCanvas = {
        width: 0,
        height: 0,
        drawImage,
        getContext: () => ({ imageSmoothingQuality: "low", drawImage }),
        toBlob: (cb) => cb(new Blob(["jpeg"], { type: "image/jpeg" })),
      };
      canvases.push(canvas);
      return canvas;
    }) as typeof document.createElement);
    vi.stubGlobal(
      "createImageBitmap",
      vi.fn(async () => ({ width: 3000, height: 4000, close: vi.fn() })),
    );
  });

  afterEach(() => {
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
  });

  it("halves down to the target, each step drawn from the one before", async () => {
    const file = await toThumbnail(new File(["raw"], "in.jpg", { type: "image/jpeg" }), "out.jpg");

    // 3000x4000 at an 800px long edge is 600x800: halve while more than 2x
    // too wide (1500, then 750), then one last step to the exact size.
    expect(canvases.map((c) => [c.width, c.height])).toEqual([
      [3000, 4000],
      [1500, 2000],
      [750, 1000],
      [600, 800],
    ]);
    for (let i = 1; i < canvases.length; i++) {
      expect(canvases[i].drawImage).toHaveBeenCalledWith(
        canvases[i - 1],
        0,
        0,
        canvases[i].width,
        canvases[i].height,
      );
    }
    expect(file.name).toBe("out.jpg");
    expect(file.type).toBe("image/jpeg");
  });
});

describe("render options", () => {
  it("keeps the thumbnail smaller than the photo it stands in for", () => {
    expect(THUMB_OPTIONS.maxEdge).toBeLessThan(FULL_OPTIONS.maxEdge);
  });

  it("covers the widest card the feed draws", () => {
    // Desktop feed column is ~440px, so ~880px at DPR 2; mobile needs ~312px.
    // 800 is the compromise both live with — see the module comment.
    expect(THUMB_OPTIONS.maxEdge).toBeGreaterThanOrEqual(800);
  });
});
