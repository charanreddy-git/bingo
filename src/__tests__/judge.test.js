const {runTestCase}=require("../judge");
const response=(body,status=200)=>({ok:status===200,status,json:async()=>body});
test("poll retry never recreates submission",async()=>{
 const fetcher=jest.fn().mockResolvedValueOnce(response([{token:"t"}])).mockResolvedValueOnce(response({},503)).mockResolvedValueOnce(response({submissions:[{status:{id:3}}]}));
 expect((await runTestCase("x",92,"1","2",{fetcher,sleep:async()=>{}})).status.id).toBe(3);
 expect(fetcher.mock.calls.filter(([,o])=>o.method==="POST")).toHaveLength(1);
});
test("ambiguous creation failure is not retried",async()=>{
 const fetcher=jest.fn().mockRejectedValue(new Error("network"));
 await expect(runTestCase("x",92,"1","2",{fetcher})).rejects.toThrow();
 expect(fetcher).toHaveBeenCalledTimes(1);
});
