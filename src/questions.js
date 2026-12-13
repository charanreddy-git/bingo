const {createHash}=require("crypto");
const LANGS = ["python","c","cpp","java"];
const FIELDS = ["title","difficulty","problem_statement","input_format","output_format","constraints","sample_input","sample_output","explanation","note","test_input","expected_output"];
class QuestionError extends Error { constructor(message,status=400){super(message);this.status=status;} }
function validate(q,t,active){
  for(const k of FIELDS) if(q[k]!=null && typeof q[k]!=="string") throw new QuestionError(k+" must be text");
  if(!q.title?.trim() || q.title.length>200 || !q.problem_statement?.trim()) throw new QuestionError("Title (max 200 characters) and statement required");
  if(!["Easy","Medium","Hard"].includes(q.difficulty)) throw new QuestionError("Invalid difficulty");
  if(typeof q.test_input!=="string" || typeof q.expected_output!=="string") throw new QuestionError("Hidden input and output must be text");
  for(const [l,v] of Object.entries(t)) if(!LANGS.includes(l)||typeof v!=="string"||v.length>100000) throw new QuestionError("Invalid starter code");
  if(active && (!q.expected_output.trim() || !LANGS.every(l=>t[l]?.trim()))) throw new QuestionError("Hidden expected output and all four starter codes required to activate");
  if(Buffer.byteLength(JSON.stringify({q,t}))>24*1024*1024) throw new QuestionError("Question exceeds 24 MiB");
}
async function detail(db,id){
  const r=await db.query("SELECT * FROM questions WHERE id=$1",[id]);
  if(!r.rows.length) throw new QuestionError("Question not found",404);
  const t=await db.query("SELECT language,buggy_code FROM question_templates WHERE question_id=$1",[id]);
  return {...r.rows[0],starter_code:Object.fromEntries(t.rows.map(x=>[x.language,x.buggy_code]))};
}
function fingerprint(q,t){
  return createHash("sha256").update(JSON.stringify([q.test_input,q.expected_output,...LANGS.map(l=>t[l]??"")])).digest("hex");
}
async function verifyQuestion(q,t,references,judge){
  validate(q,t,true);
  const ids={python:92,c:103,cpp:105,java:91};
  if(!references||!LANGS.every(l=>typeof references[l]==="string"&&references[l].trim()&&references[l].length<=100000))throw new QuestionError("Provide reference solutions for all four languages");
  // All four reference solutions must pass the hidden input/output.
  const results=await Promise.allSettled(LANGS.map(l=>judge.runTestCase(references[l],ids[l],q.test_input,q.expected_output)));
  for(let i=0;i<LANGS.length;i++){
    const r=results[i],l=LANGS[i];
    if(r.status==="rejected")throw new QuestionError("Judge unavailable while validating "+l,503);
    if(r.value.status?.id!==3)throw new QuestionError("Reference solution failed in "+l+" (judge status "+r.value.status?.id+")");
  }
  return fingerprint(q,t);
}
async function save(pool,body,id,grid,verifiedHash=null){
  if(!body||typeof body!=="object"||Array.isArray(body))throw new QuestionError("Invalid question");
  if(body.is_active!==undefined&&typeof body.is_active!=="boolean")throw new QuestionError("Invalid active status");
  if(body.starter_code!==undefined&&(!body.starter_code||typeof body.starter_code!=="object"||Array.isArray(body.starter_code)))throw new QuestionError("Invalid starter code");
  const db=await pool.connect();
  try{
    await db.query("BEGIN");
    await db.query("LOCK TABLE questions IN SHARE ROW EXCLUSIVE MODE");
    const old=id===null?{difficulty:"Medium",test_input:"",expected_output:"",is_active:false,starter_code:{}}:await detail(db,id);
    const q={...old}; delete q.starter_code;
    for(const k of FIELDS)if(Object.hasOwn(body,k))q[k]=body[k];
    const t={...old.starter_code,...body.starter_code},active=body.is_active??old.is_active;
    if(!active&&id!==null&&grid.includes(id))throw new QuestionError("Replace this question on the saved grid before disabling");
    validate(q,t,active);
    const hash=fingerprint(q,t),oldHash=fingerprint(old,old.starter_code);
    const validationHash=verifiedHash===hash?hash:(old.validation_hash===hash?hash:null);
    const unchangedLegacy=old.is_active===true&&hash===oldHash&&!old.validation_hash;
    if(active&&!validationHash&&!unchangedLegacy)throw new QuestionError("Validate all reference solutions before activating or changing judging data");
    if(id===null){
      id=(await db.query("SELECT COALESCE(MAX(id),-1)+1 AS id FROM questions")).rows[0].id;
      const cols=["id","is_active","validation_hash",...FIELDS],values=[id,active,validationHash,...FIELDS.map(k=>q[k]??null)];
      await db.query("INSERT INTO questions ("+cols.join(",")+") VALUES ("+values.map((_,i)=>"$"+(i+1)).join(",")+")",values);
    }else{
      const cols=["is_active","validation_hash",...FIELDS],values=[active,validationHash,...FIELDS.map(k=>q[k]??null),id];
      await db.query("UPDATE questions SET "+cols.map((k,i)=>k+"=$"+(i+1)).join(",")+",updated_at=NOW() WHERE id=$"+values.length,values);
    }
    for(const [l,v] of Object.entries(t))await db.query("INSERT INTO question_templates(question_id,language,buggy_code) VALUES($1,$2,$3) ON CONFLICT(question_id,language) DO UPDATE SET buggy_code=EXCLUDED.buggy_code",[id,l,v]);
    await db.query("COMMIT");return id;
  }catch(e){await db.query("ROLLBACK");throw e;}finally{db.release();}
}
async function validateGrid(db,g){
  if(!Array.isArray(g)||g.length!==25||new Set(g).size!==25||g.some(id=>!Number.isSafeInteger(id)||id<0||id>2147483647))throw new QuestionError("Grid requires 25 distinct question IDs");
  const r=await db.query("SELECT id FROM questions WHERE id=ANY($1::int[]) AND is_active=TRUE AND length(trim(expected_output))>0 AND (SELECT count(*) FROM question_templates t WHERE t.question_id=questions.id AND language IN ('python','c','cpp','java') AND length(trim(buggy_code))>0)=4",[g]);
  if(r.rows.length!==25)throw new QuestionError("All grid questions must be active with hidden output and four starter codes");
}
module.exports={QuestionError,validate,detail,save,validateGrid,verifyQuestion,fingerprint};
