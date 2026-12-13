// Run only with an isolated, empty test database. Never point this at production.
const assert=require("node:assert/strict");
const {pool,initDB}=require("../src/db");
const {save,detail,validateGrid,verifyQuestion}=require("../src/questions");
async function run(){
  await initDB();
  const count=await pool.query("SELECT count(*)::int AS n FROM questions");
  assert.equal(count.rows[0].n,0,"Smoke test requires an empty database");
  const base={title:"Smoke problem",difficulty:"Easy",problem_statement:"Fix the code",test_input:"1\n",expected_output:"2\n",starter_code:{python:"pass",c:"int main(){}",cpp:"int main(){}",java:"class Main {}"},is_active:true};
  const ids=[];
  const proof=await verifyQuestion(base,base.starter_code,base.starter_code,{runTestCase:async()=>({status:{id:3}})});
  await assert.rejects(save(pool,base,null,[]),/Validate/);
  for(let i=0;i<25;i++)ids.push(await save(pool,{...base,title:"Smoke "+i},null,[],proof));
  await validateGrid(pool,ids);
  const q=await detail(pool,ids[0]);
  assert.equal(q.expected_output,"2\n");assert.equal(q.starter_code.python,"pass");
  await save(pool,{title:"Edited",is_active:true},ids[0],ids);
  assert.equal((await detail(pool,ids[0])).title,"Edited");
  await assert.rejects(save(pool,{is_active:false},ids[0],ids));
  await assert.rejects(save(pool,{expected_output:"changed"},ids[0],ids),/Validate/);
  const draft=await save(pool,{title:"Draft",problem_statement:"Draft"},null,ids);
  await assert.rejects(save(pool,{is_active:true},draft,ids));
  assert.equal((await detail(pool,draft)).is_active,false);
  console.log("PostgreSQL question lifecycle smoke test passed");
}
run().catch(e=>{console.error(e);process.exitCode=1;}).finally(()=>pool.end());
