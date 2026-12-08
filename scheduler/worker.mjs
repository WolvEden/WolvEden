// WolvEden Journal scheduler: standalone Worker, not a Pages Function.
// SITE_URL (text), DEPLOY_HOOK_URL (secret), SCHEDULER_STATE (KV).
// Cron */5 * * * * (UTC).
export async function runScheduler(env, now=Date.now(), request=fetch) {
  if(!env.SITE_URL||!env.DEPLOY_HOOK_URL||!env.SCHEDULER_STATE)throw Error("Missing scheduler bindings");
  const site=env.SITE_URL.replace(/\/$/,"");
  if(!/^https:\/\/[a-z0-9.-]+$/i.test(site)||!/^https:\/\/api\.cloudflare\.com\/client\/v4\/pages\/webhooks\/deploy_hooks\/[a-z0-9-]+$/i.test(env.DEPLOY_HOOK_URL))throw Error("Invalid scheduler configuration");
  const response=await request(site+"/journal/schedule.json?check="+Math.floor(now/60000),{headers:{"Accept":"application/json","Cache-Control":"no-cache"},cf:{cacheTtl:0,cacheEverything:false},redirect:"error"});
  if(!response.ok)throw Error("Schedule manifest HTTP "+response.status);
  const manifest=await response.json();
  if(manifest.version!==1||!Object.hasOwn(manifest,"next_due_at"))throw Error("Invalid schedule manifest");
  if(manifest.next_due_at===null)return "idle";
  if(typeof manifest.next_due_at!=="string"||!Number.isFinite(Date.parse(manifest.next_due_at)))throw Error("Invalid next release");
  const due=Date.parse(manifest.next_due_at);
  if(due>now)return "not-due";
  const key="release:"+site+":"+due;
  const state=await env.SCHEDULER_STATE.get(key,{type:"json"});
  if(state&&state.retryAt>now)return "cooldown";
  // Best-effort deduplication. KV is eventually consistent, not an exact lock.
  const attempt=(state?.attempt||0)+1;
  const delays=[30*60000,2*3600000,8*3600000,24*3600000];
  await env.SCHEDULER_STATE.put(key,JSON.stringify({attempt,retryAt:now+delays[Math.min(attempt-1,delays.length-1)]}),{expirationTtl:7*86400});
  const deployed=await request(env.DEPLOY_HOOK_URL,{method:"POST",redirect:"error"});
  if(!deployed.ok)throw Error("Deploy hook HTTP "+deployed.status);
  return "build-requested";
}

export default {
  async scheduled(controller,env,ctx){
    ctx.waitUntil(runScheduler(env).then(result=>console.log("Journal scheduler:",result)).catch(()=>{
      // Never print secret URLs or response bodies.
      console.error("Journal scheduler failed");
      throw Error("Journal scheduler failed; check bindings, manifest and Deploy Hook");
    }));
  },
  async fetch(){return new Response("Not found",{status:404});}
};
