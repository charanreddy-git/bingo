const JUDGE0_HOST=(process.env.JUDGE0_HOST||"http://localhost:2358").replace(/\/$/,"");
function judgeHeaders(){
  const headers={"Content-Type":"application/json"};
  if(process.env.RAPIDAPI_KEY){headers["x-rapidapi-key"]=process.env.RAPIDAPI_KEY;headers["x-rapidapi-host"]=process.env.RAPIDAPI_HOST||"judge0-ce.p.rapidapi.com";}
  if(process.env.JUDGE0_AUTH_TOKEN)headers["X-Auth-Token"]=process.env.JUDGE0_AUTH_TOKEN;
  return headers;
}
async function requestJson(url,options,deadline,fetcher){
  const remaining=deadline-Date.now();
  if(remaining<=0)throw new Error("Judge deadline exceeded");
  const res=await fetcher(url,{...options,signal:AbortSignal.timeout(Math.min(8000,remaining))});
  if(!res.ok){const e=new Error("Judge HTTP "+res.status);e.status=res.status;throw e;}
  return res.json();
}
// Never retry an ambiguous POST. Retry polling the existing token instead.
async function runTestCase(code,languageId,stdin,expectedOutput,options={}){
  const fetcher=options.fetcher||fetch,sleep=options.sleep||((ms)=>new Promise(r=>setTimeout(r,ms)));
  const deadline=Date.now()+60000,headers=judgeHeaders();
  const body={submissions:[{source_code:code,language_id:languageId,stdin:stdin??"",expected_output:expectedOutput,enable_network:false,cpu_time_limit:5,memory_limit:128000}]};
  const created=await requestJson(JUDGE0_HOST+"/submissions/batch?base64_encoded=false",{method:"POST",headers,body:JSON.stringify(body)},deadline,fetcher);
  const token=created?.[0]?.token;if(typeof token!=="string"||!token)throw new Error("Judge did not return a token");
  let delay=200,failures=0;
  for(let polls=0;polls<40&&Date.now()<deadline;polls++){
    try{
      const data=await requestJson(JUDGE0_HOST+"/submissions/batch?tokens="+encodeURIComponent(token)+"&base64_encoded=false&fields=status,time,compile_output",{headers},deadline,fetcher);
      const result=data?.submissions?.[0];
      if(!Number.isInteger(result?.status?.id))throw new Error("Invalid judge response");
      if(result.status.id>2)return result;
      failures=0;
    }catch(e){if((e.status&&e.status<500&&e.status!==429)||++failures>=4)throw e;}
    await sleep(Math.min(delay,Math.max(0,deadline-Date.now())));delay=Math.min(delay*2,2000);
  }
  throw new Error("Judge deadline exceeded");
}
module.exports={runTestCase,JUDGE0_HOST,judgeHeaders};
