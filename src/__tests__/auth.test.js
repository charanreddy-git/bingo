const {newRecovery,recoveryHash,teamToken}=require("../auth");
test("recovery codes are random and stored as hashes",()=>{const a=newRecovery(),b=newRecovery();expect(a).not.toBe(b);expect(recoveryHash(a)).toMatch(/^[a-f0-9]{64}$/);expect(recoveryHash("bad")).toBeNull();});
test("team bearer credentials reject invalid values",()=>{const token="12345678-1234-1234-1234-123456789abc";expect(teamToken({headers:new Headers({Authorization:"Bearer "+token})})).toBe(token);expect(teamToken({headers:new Headers()})).toBeNull();});
test("invalid x-admin-key on question routes is throttled",async()=>{
  const prevSecret=process.env.ADMIN_SECRET_KEY;
  process.env.ADMIN_SECRET_KEY="real-secret";
  jest.resetModules();
  jest.doMock("../db",()=>({pool:{query:async()=>({rows:[]}),connect:async()=>({})}}));
  const {handleApiRequest}=require("../api");
  try{
    const noKey=await handleApiRequest(new Request("http://localhost/api/questions/manifest"),{requestIP:()=>({address:"1.2.3.4"})});
    expect(noKey.status).toBe(403);
    for(let i=0;i<10;i++){
      const r=await handleApiRequest(new Request("http://localhost/api/questions/manifest",{headers:{"x-admin-key":"wrong"}}),{requestIP:()=>({address:"1.2.3.4"})});
      expect(r.status).toBe(401);
    }
    const throttled=await handleApiRequest(new Request("http://localhost/api/questions/0",{headers:{"x-admin-key":"wrong"}}),{requestIP:()=>({address:"1.2.3.4"})});
    expect(throttled.status).toBe(429);
  }finally{
    if(prevSecret===undefined)delete process.env.ADMIN_SECRET_KEY;
    else process.env.ADMIN_SECRET_KEY=prevSecret;
  }
});
test("leaderboard single-flights concurrent requests and returns 304 on ETag match",async()=>{
  jest.resetModules();
  let dbCalls=0;
  jest.doMock("../db",()=>({pool:{
    query:async(sql)=>{
      if(String(sql).includes("FROM teams")){
        dbCalls++;
        await new Promise(r=>setTimeout(r,20));
        return {rows:[{team_name:"Alpha",language:"python",score:50,solved:1,solved_ids:"0"}]};
      }
      return {rows:[]};
    },
    connect:async()=>({}),
  }}));
  const {handleApiRequest}=require("../api");
  const [r1,r2]=await Promise.all([
    handleApiRequest(new Request("http://localhost/api/leaderboard"),{}),
    handleApiRequest(new Request("http://localhost/api/leaderboard"),{}),
  ]);
  expect(r1.status).toBe(200);
  expect(r2.status).toBe(200);
  expect(dbCalls).toBe(1);
  const etag=r1.headers.get("etag");
  expect(etag).toBeTruthy();
  const r3=await handleApiRequest(new Request("http://localhost/api/leaderboard",{headers:{"if-none-match":etag}}),{});
  expect(r3.status).toBe(304);
});
