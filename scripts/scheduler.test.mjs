import test from "node:test";
import assert from "node:assert/strict";
import {runScheduler} from "../scheduler/worker.mjs";
const due=Date.parse("2030-01-02T11:00:00Z");
function harness(next=due, hookStatus=200){
  const data=new Map(), calls=[];
  const env={SITE_URL:"https://wolveden-staging.pages.dev",DEPLOY_HOOK_URL:"https://api.cloudflare.com/client/v4/pages/webhooks/deploy_hooks/fake-test-only",SCHEDULER_STATE:{get:async k=>data.get(k)||null,put:async(k,v)=>data.set(k,JSON.parse(v))}};
  const request=async(url,opts)=>{
    calls.push({url,method:opts.method||"GET"});
    return opts.method==="POST"?{ok:hookStatus===200,status:hookStatus}:{ok:true,json:async()=>({version:1,next_due_at:next===null?null:new Date(next).toISOString()})};
  };
  return {env,request,calls,data};
}
test("no build for no schedule or before due time",async()=>{
  for(const [time,next] of [[due,null],[due-1,due]]){
    const h=harness(next); await runScheduler(h.env,time,h.request);
    assert.equal(h.calls.filter(c=>c.method==="POST").length,0);
  }
});
test("due release triggers build, cooldown prevents repeats",async()=>{
  const h=harness();
  assert.equal(await runScheduler(h.env,due,h.request),"build-requested");
  assert.equal(await runScheduler(h.env,due+5*60000,h.request),"cooldown");
  assert.equal(h.calls.filter(c=>c.method==="POST").length,1);
  const fresh=harness(null);
  assert.equal(await runScheduler(fresh.env,due+30*60000,fresh.request),"idle");
});
test("hook failure is throttled with increasing backoff",async()=>{
  const h=harness(due,500);
  await assert.rejects(runScheduler(h.env,due,h.request),/HTTP 500/);
  assert.equal(await runScheduler(h.env,due+5*60000,h.request),"cooldown");
  await assert.rejects(runScheduler(h.env,due+30*60000,h.request),/HTTP 500/);
  assert.equal(await runScheduler(h.env,due+60*60000,h.request),"cooldown");
  assert.equal(h.calls.filter(c=>c.method==="POST").length,2);
});
