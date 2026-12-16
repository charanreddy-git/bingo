const { SubmissionPipeline } = require("../submission");

function makeFakeDB(initialData) {
  const teams = { ...initialData };
  return {
    _teams: teams,
    _getScore(teamId) { return teams[teamId]?.score ?? 0; },
    async query(text, params) {
      if(text.includes("SET last_attempt_at")){
        const [id,now,cutoff]=params,team=teams[id];
        if(!team||(team.lastAttempt&&team.lastAttempt>cutoff))return {rows:[]};
        team.lastAttempt=now;return {rows:[{id:1}]};
      }
      if (text.includes("test_input")) {
        const pid = params[0];
        // Return valid test data for any PID used in tests
        return { rows: [{ test_input: "1\n", expected_output: "2\n" }] };
      }
      if (text.includes("solved_ids")) {
        const teamId = params[0];
        const team = teams[teamId];
        if (!team) return { rows: [] };
        return { rows: [{ score: team.score, solved: team.solved, solved_ids: team.solved_ids, language: "python" }] };
      }
      return { rows: [] };
    },
    async connect() {
      const client = {
        released: false,
        async query(text, params) {
          if (text === "BEGIN" || text === "COMMIT" || text === "ROLLBACK") return { rows: [] };
          if (text.includes("FOR UPDATE")) {
            const teamId = params[0];
            const team = teams[teamId];
            return { rows: [{ solved_ids: team.solved_ids, score: team.score }] };
          }
          if (text.includes("UPDATE teams")) {
            const [scoreIncrease, solved, solved_ids, teamId] = params;
            teams[teamId].score = teams[teamId].score + scoreIncrease;
            teams[teamId].solved = solved;
            teams[teamId].solved_ids = solved_ids;
            return { rows: [] };
          }
          return { rows: [] };
        },
        release() {
          this.released = true;
        },
      };
      return client;
    },
  };
}

function makeFakeJudge(results) {
  let callCount = 0;
  const defaults = { status: { id: 3 }, stdout: "", time: "0.05" };
  return {
    runTestCase: async (code, langId, stdin, expected) => {
      const result = (results && results[callCount]) || { ...defaults, stdout: expected || "" };
      callCount++;
      return result;
    },
    callCount: () => callCount,
  };
}

function makeSettings(overrides = {}) {
  return {
    startTime: Date.now() - 1000,
    duration: 90 * 60 * 1000,
    rateLimit: 0,
    ...overrides,
  };
}

const DEFAULT_GRID = [
   8,  0,  7,  1,  9,
  10, 12, 11,  2,  3,
  13, 14,  4, 16, 17,
   5, 18, 19, 21, 22,
  20,  6, 23, 24, 15
];

describe("SubmissionPipeline", () => {
  it("accepts a correct submission and updates score", async () => {
    const db = makeFakeDB({ "team-1": { score: 0, solved: 0, solved_ids: "" } });
    const judge = makeFakeJudge();
    const pipeline = new SubmissionPipeline({
      db, judge, settings: makeSettings(), bingoGrid: () => DEFAULT_GRID,
    });

    const result = await pipeline.submit({ teamId: "team-1", pid: 1, code: "print(4)", languageId: 92 });

    expect(result.status).toBe("success");
    expect(result.new_score).toBe(50);
    expect(result.output).toBe("");
    expect(db._getScore("team-1")).toBe(50);
  });

  it("rejects duplicate submission for same cell", async () => {
    const db = makeFakeDB({ "team-1": { score: 0, solved: 0, solved_ids: "" } });
    const judge = makeFakeJudge();
    const pipeline = new SubmissionPipeline({
      db, judge, settings: makeSettings(), bingoGrid: () => DEFAULT_GRID,
    });

    await pipeline.submit({ teamId: "team-1", pid: 1, code: "print(4)", languageId: 92 });
    const result = await pipeline.submit({ teamId: "team-1", pid: 1, code: "print(4)", languageId: 92 });

    expect(result.status).toBe("error");
    expect(result.stderr).toMatch(/already solved/);
  });

  it("rejects submission when contest has not started", async () => {
    const pipeline = new SubmissionPipeline({
      db: makeFakeDB({}), judge: makeFakeJudge(),
      settings: makeSettings({ startTime: Date.now() + 999999 }),
      bingoGrid: () => DEFAULT_GRID,
    });

    const result = await pipeline.submit({ teamId: "team-1", pid: 1, code: "print(4)", languageId: 92 });

    expect(result.status).toBe("error");
    expect(result.stderr).toMatch(/not active/);
  });

  it("rate-limits rapid submissions", async () => {
    let fakeNow = 10000;
    const db = makeFakeDB({ "team-1": { score: 0, solved: 0, solved_ids: "" } });
    const judge = makeFakeJudge();
    const pipeline = new SubmissionPipeline({
      db, judge, settings: makeSettings({ rateLimit: 5000, startTime: 1 }),
      bingoGrid: () => DEFAULT_GRID,
      now: () => fakeNow,
    });

    const r1 = await pipeline.submit({ teamId: "team-1", pid: 1, code: "print(4)", languageId: 92 });
    expect(r1.status).toBe("success");

    // Second submission at same time — should be rate-limited
    const r2 = await pipeline.submit({ teamId: "team-1", pid: 2, code: "print(6)", languageId: 92 });
    expect(r2.status).toBe("rate_limited");
    expect(r2.stderr).toMatch(/Rate limit/);
  });

  it("awards bingo bonus when completing a row", async () => {
    const row0Pids = DEFAULT_GRID.slice(0, 5);
    const solvedIds = row0Pids.slice(0, 4).join(",");
    const db = makeFakeDB({ "team-1": { score: 200, solved: 4, solved_ids: solvedIds } });
    const judge = makeFakeJudge();
    const pipeline = new SubmissionPipeline({
      db, judge, settings: makeSettings(), bingoGrid: () => DEFAULT_GRID,
    });

    const result = await pipeline.submit({ teamId: "team-1", pid: row0Pids[4], code: "ok", languageId: 92 });

    expect(result.status).toBe("success");
    expect(result.new_score).toBeGreaterThan(250);
    expect(result.new_bingo_lines).toBeGreaterThanOrEqual(1);
  });

  it("handles missing problem gracefully", async () => {
    const db = makeFakeDB({ "team-1": { score: 0, solved: 0, solved_ids: "" } });
    db.query = async () => ({ rows: [] }); // override to return no test case
    const pipeline = new SubmissionPipeline({
      db, judge: makeFakeJudge(), settings: makeSettings(), bingoGrid: () => DEFAULT_GRID,
    });

    const result = await pipeline.submit({ teamId: "team-1", pid: 999, code: "x", languageId: 92 });

    expect(result.status).toBe("error");
  });

  it("returns compilation error when judge returns status 6", async () => {
    const db = makeFakeDB({ "team-1": { score: 0, solved: 0, solved_ids: "" } });
    const judge = makeFakeJudge([{ status: { id: 6 }, compile_output: "SyntaxError", time: "0.01" }]);
    const pipeline = new SubmissionPipeline({
      db, judge, settings: makeSettings(), bingoGrid: () => DEFAULT_GRID,
    });

    const result = await pipeline.submit({ teamId: "team-1", pid: 1, code: "bad code", languageId: 92 });

    expect(result.status).toBe("compilation_error");
  });
});



test("unscheduled contest rejects submissions", async () => {
  const pipeline = new SubmissionPipeline({db:makeFakeDB({}),judge:makeFakeJudge(),settings:makeSettings({startTime:0}),bingoGrid:DEFAULT_GRID});
  expect((await pipeline.submit({teamId:"team-1",pid:1,code:"x",languageId:92})).status).toBe("error");
});
test("off-grid question cannot award points", async () => {
  const judge=makeFakeJudge(), db=makeFakeDB({"team-1":{score:0,solved:0,solved_ids:""}});
  const pipeline=new SubmissionPipeline({db,judge,settings:makeSettings(),bingoGrid:DEFAULT_GRID});
  expect((await pipeline.submit({teamId:"team-1",pid:999,code:"x",languageId:92})).status).toBe("error");
  expect(judge.callCount()).toBe(0);expect(db._getScore("team-1")).toBe(0);
});

test("judge infrastructure failures are not wrong answers",async()=>{
 const db=makeFakeDB({"team-1":{score:0,solved:0,solved_ids:""}});
 const p=new SubmissionPipeline({db,judge:makeFakeJudge([{status:{id:13}}]),settings:makeSettings(),bingoGrid:DEFAULT_GRID});
 expect((await p.submit({teamId:"team-1",pid:1,code:"x",languageId:92})).status).toBe("judge_error");
});
test("rate limit survives pipeline restart",async()=>{
 const db=makeFakeDB({"team-1":{score:0,solved:0,solved_ids:""}});
 const args={db,judge:makeFakeJudge(),settings:makeSettings({rateLimit:5000,startTime:1}),bingoGrid:DEFAULT_GRID,now:()=>10000};
 await new SubmissionPipeline(args).submit({teamId:"team-1",pid:1,code:"x",languageId:92});
 expect((await new SubmissionPipeline(args).submit({teamId:"team-1",pid:2,code:"x",languageId:92})).status).toBe("rate_limited");
});
test("judge failure releases cooldown so team can retry",async()=>{
 const db=makeFakeDB({"team-1":{score:0,solved:0,solved_ids:""}});
 const judge=makeFakeJudge([{status:{id:13}},{status:{id:3},time:"0.02"}]);
 const p=new SubmissionPipeline({db,judge,settings:makeSettings({rateLimit:5000,startTime:1}),bingoGrid:DEFAULT_GRID,now:()=>10000});
 expect((await p.submit({teamId:"team-1",pid:1,code:"x",languageId:92})).status).toBe("judge_error");
 expect((await p.submit({teamId:"team-1",pid:1,code:"x",languageId:92})).status).toBe("success");
});
test("uses cached question test data without querying questions table",async()=>{
 const db=makeFakeDB({"team-1":{score:0,solved:0,solved_ids:""}});
 const origQuery=db.query.bind(db);
 const queries=[];
 db.query=async(text,params)=>{queries.push(text);return origQuery(text,params);};
 const runTestCase=jest.fn().mockResolvedValue({status:{id:3},time:"0.01"});
 const p=new SubmissionPipeline({
   db,
   judge:{runTestCase},
   settings:makeSettings(),
   bingoGrid:DEFAULT_GRID,
   getQuestionTestData:async()=>({test_input:"1\n",expected_output:"2\n",test_input_b64:"MQo=",expected_output_b64:"Mgo="}),
 });
 const res=await p.submit({teamId:"team-1",pid:1,code:"print(2)",languageId:92});
 expect(res.status).toBe("success");
 expect(queries.some(q=>q.includes("FROM questions"))).toBe(false);
 expect(runTestCase.mock.calls[0][4]).toEqual({stdinB64:"MQo=",expectedB64:"Mgo="});
});
