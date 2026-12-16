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
test("encodes payloads as base64 and decodes compile_output",async()=>{
 const encodedErr=Buffer.from("main.c:1: error: bad UTF-8 \u00e9","utf8").toString("base64");
 const fetcher=jest.fn()
  .mockResolvedValueOnce(response([{token:"t"}]))
  .mockResolvedValueOnce(response({submissions:[{status:{id:6},compile_output:encodedErr}]}));
 const res=await runTestCase("int main(){}","103","in","out",{fetcher,sleep:async()=>{}});
 const [postUrl,postOpts]=fetcher.mock.calls[0];
 expect(postUrl).toContain("base64_encoded=true");
 const sent=JSON.parse(postOpts.body).submissions[0];
 expect(sent.source_code).toBe(Buffer.from("int main(){}").toString("base64"));
 expect(sent.memory_limit).toBe(256000);
 expect(res.compile_output).toBe("main.c:1: error: bad UTF-8 \u00e9");
});
test("uses pre-encoded stdinB64 and expectedB64 when provided",async()=>{
 const fetcher=jest.fn()
  .mockResolvedValueOnce(response([{token:"t"}]))
  .mockResolvedValueOnce(response({submissions:[{status:{id:3}}]}));
 await runTestCase("print(1)",92,undefined,undefined,{fetcher,sleep:async()=>{},stdinB64:"MQo=",expectedB64:"Mgo="});
 const sent=JSON.parse(fetcher.mock.calls[0][1].body).submissions[0];
 expect(sent.stdin).toBe("MQo=");
 expect(sent.expected_output).toBe("Mgo=");
});
