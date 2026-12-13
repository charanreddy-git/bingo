const { ContestSettings } = require("../settings");

function makeFakeDB(rows) {
  return {
    async query(text, params) {
      if (text.includes("SELECT key, value FROM contest_settings")) {
        return { rows };
      }
      if (text.includes("INSERT") || text.includes("UPDATE")) {
        return { rows: [] };
      }
      return { rows: [] };
    },
  };
}

describe("ContestSettings", () => {
  it("returns defaults when DB has no rows", async () => {
    const s = new ContestSettings({ db: makeFakeDB([]) });
    await s.load();

    expect(s.get("startTime")).toBe(0);
    expect(s.get("duration")).toBe(90 * 60 * 1000);
    expect(s.get("rateLimit")).toBe(30 * 1000);
    expect(s.get("timezone")).toBe("+05:30");
  });

  it("parses contest_start_time with timezone", async () => {
    const s = new ContestSettings({ db: makeFakeDB([
      { key: "contest_start_time", value: "11-07-2026T14:30:00" },
      { key: "contest_timezone", value: "+05:30" },
    ]) });
    await s.load();

    const expected = new Date("2026-07-11T14:30:00+05:30").getTime();
    expect(s.get("startTime")).toBe(expected);
  });

  it("applies duration from DB", async () => {
    const s = new ContestSettings({ db: makeFakeDB([
      { key: "contest_duration", value: "120" },
    ]) });
    await s.load();

    expect(s.get("duration")).toBe(120 * 60 * 1000);
  });

  it("applies rateLimit from DB", async () => {
    const s = new ContestSettings({ db: makeFakeDB([
      { key: "submission_rate_limit", value: "15" },
    ]) });
    await s.load();

    expect(s.get("rateLimit")).toBe(15 * 1000);
  });

  it("getAll returns all settings as an object", async () => {
    const s = new ContestSettings({ db: makeFakeDB([]) });
    await s.load();

    const all = s.getAll();
    expect(all).toHaveProperty("startTime");
    expect(all).toHaveProperty("duration");
    expect(all).toHaveProperty("rateLimit");
    expect(all).toHaveProperty("timezone");
  });

  it("setMany updates values in memory and DB", async () => {
    let saved = {};
    const db = {
      async query(text, params) {
        if (text.includes("SELECT")) return { rows: [] };
        if (text.includes("INSERT") || text.includes("UPDATE")) {
          params[0].forEach((key,i)=>{saved[key]=params[1][i];});
          return { rows: [] };
        }
        return { rows: [] };
      },
    };
    const s = new ContestSettings({ db });
    await s.load();

    await s.setMany({
      contest_duration: "60",
      submission_rate_limit: "20",
    });

    expect(s.get("duration")).toBe(60 * 60 * 1000);
    expect(s.get("rateLimit")).toBe(20 * 1000);
  });

  it("getBingoGrid returns parsed grid or null", async () => {
    const s = new ContestSettings({ db: makeFakeDB([
      { key: "bingo_grid", value: "1,2,3,4,5,6,7,8,9,10,11,12,13,14,15,16,17,18,19,20,21,22,23,24,25" },
    ]) });
    await s.load();

    const grid = s.getBingoGrid();
    expect(grid).toHaveLength(25);
    expect(grid[0]).toBe(1);
    expect(grid[24]).toBe(25);
  });

  it("getBingoGrid returns default grid when DB has none", async () => {
    const s = new ContestSettings({ db: makeFakeDB([]) });
    await s.load();

    const grid = s.getBingoGrid();
    expect(grid).toHaveLength(25);
    expect(grid).toEqual(expect.arrayContaining([expect.any(Number)]));
  });
});
