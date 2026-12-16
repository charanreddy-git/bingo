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
function encodeB64(str){return Buffer.from(str??"","utf8").toString("base64");}
function decodeB64(str){if(typeof str!=="string"||!str)return "";try{return Buffer.from(str,"base64").toString("utf8");}catch{return str;}}

const rawConcurrency = Number(process.env.MAX_CONCURRENT_JUDGE || 20);
const MAX_CONCURRENT_JUDGE = Number.isSafeInteger(rawConcurrency) && rawConcurrency > 0 ? rawConcurrency : 20;
let activeJudgeJobs = 0;
const judgeWaitQueue = [];
function acquireJudgeSlot() {
  if (activeJudgeJobs < MAX_CONCURRENT_JUDGE) {
    activeJudgeJobs++;
    return Promise.resolve();
  }
  return new Promise(resolve => judgeWaitQueue.push(resolve));
}
function releaseJudgeSlot() {
  const next = judgeWaitQueue.shift();
  if (next) next();
  else activeJudgeJobs = Math.max(0, activeJudgeJobs - 1);
}

// Never retry an ambiguous POST. Retry polling the existing token instead.
async function runTestCase(code,languageId,stdin,expectedOutput,options={}){
  const fetcher=options.fetcher||fetch,sleep=options.sleep||((ms)=>new Promise(r=>setTimeout(r,ms)));
  await acquireJudgeSlot();
  try {
    const deadline=Date.now()+60000,headers=judgeHeaders();
    const stdinB64=options.stdinB64??encodeB64(stdin??"");
    const expectedB64=options.expectedB64??encodeB64(expectedOutput??"");
    const body={submissions:[{source_code:encodeB64(code),language_id:languageId,stdin:stdinB64,expected_output:expectedB64,enable_network:false,cpu_time_limit:5,memory_limit:256000}]};
    const created=await requestJson(JUDGE0_HOST+"/submissions/batch?base64_encoded=true",{method:"POST",headers,body:JSON.stringify(body)},deadline,fetcher);
    const token=created?.[0]?.token;if(typeof token!=="string"||!token)throw new Error("Judge did not return a token");
    let delay=200,failures=0;
    for(let polls=0;polls<40&&Date.now()<deadline;polls++){
      try{
        const data=await requestJson(JUDGE0_HOST+"/submissions/batch?tokens="+encodeURIComponent(token)+"&base64_encoded=true&fields=status,time,compile_output",{headers},deadline,fetcher);
        const result=data?.submissions?.[0];
        if(!Number.isInteger(result?.status?.id))throw new Error("Invalid judge response");
        if(result.status.id>2){
          if(result.compile_output)result.compile_output=decodeB64(result.compile_output);
          return result;
        }
        failures=0;
      }catch(e){if((e.status&&e.status<500&&e.status!==429)||++failures>=4)throw e;}
      await sleep(Math.min(delay,Math.max(0,deadline-Date.now())));delay=Math.min(delay*2,2000);
    }
    throw new Error("Judge deadline exceeded");
  } finally {
    releaseJudgeSlot();
  }
}
module.exports={runTestCase,JUDGE0_HOST,judgeHeaders};
