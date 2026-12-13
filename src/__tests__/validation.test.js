const {verifyQuestion,fingerprint}=require("../questions");
const q={title:"Q",difficulty:"Easy",problem_statement:"Fix it",test_input:"1",expected_output:"2"};
const t={python:"x",c:"x",cpp:"x",java:"x"};
test("validation fingerprint is tied to tests and starter code",async()=>{
 const judge={runTestCase:jest.fn().mockResolvedValue({status:{id:3}})};
 expect(await verifyQuestion(q,t,t,judge)).toBe(fingerprint(q,t));
 expect(judge.runTestCase).toHaveBeenCalledTimes(4);
 expect(fingerprint({...q,expected_output:"3"},t)).not.toBe(fingerprint(q,t));
});
test("failed reference solution blocks validation",async()=>{
 await expect(verifyQuestion(q,t,t,{runTestCase:async()=>({status:{id:4}})})).rejects.toThrow(/failed/);
});
