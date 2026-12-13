const {validate,validateGrid}=require("../questions");
const q={title:"Example",difficulty:"Easy",problem_statement:"Fix it",test_input:"",expected_output:"2"};
const t={python:"bug",c:"bug",cpp:"bug",java:"bug"};
test("draft can be incomplete",()=>expect(()=>validate({...q,expected_output:""},{},false)).not.toThrow());
test("active needs hidden output and templates",()=>{expect(()=>validate({...q,expected_output:""},t,true)).toThrow();expect(()=>validate(q,{},true)).toThrow();expect(()=>validate(q,t,true)).not.toThrow();});
test("grid rejects duplicate IDs",async()=>{await expect(validateGrid({},Array(25).fill(0))).rejects.toThrow();});
test("grid rejects missing questions",async()=>{await expect(validateGrid({query:async()=>({rows:[]})},Array.from({length:25},(_,i)=>i))).rejects.toThrow();});
