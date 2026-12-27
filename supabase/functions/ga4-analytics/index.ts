import { createClient } from "npm:@supabase/supabase-js@2";
const cors={"Access-Control-Allow-Origin":"*","Access-Control-Allow-Headers":"authorization, x-client-info, apikey, content-type","Access-Control-Allow-Methods":"POST, OPTIONS"};
const json=(x:unknown,s=200)=>new Response(JSON.stringify(x),{status:s,headers:{...cors,"Content-Type":"application/json"}});
const b64url=(input:Uint8Array)=>btoa(String.fromCharCode(...input)).replace(/=/g,"").replace(/\+/g,"-").replace(/\//g,"_");
const enc=(s:string)=>new TextEncoder().encode(s);
async function googleToken(sa:any){
  const pem=sa.private_key.replace(/-----BEGIN PRIVATE KEY-----|-----END PRIVATE KEY-----|\s/g,"");
  const binary=Uint8Array.from(atob(pem),c=>c.charCodeAt(0));
  const key=await crypto.subtle.importKey("pkcs8",binary,{name:"RSASSA-PKCS1-v1_5",hash:"SHA-256"},false,["sign"]);
  const now=Math.floor(Date.now()/1000);
  const header=b64url(enc(JSON.stringify({alg:"RS256",typ:"JWT"})));
  const claim=b64url(enc(JSON.stringify({iss:sa.client_email,scope:"https://www.googleapis.com/auth/analytics.readonly",aud:"https://oauth2.googleapis.com/token",iat:now,exp:now+3600})));
  const content=`${header}.${claim}`;
  const signature=new Uint8Array(await crypto.subtle.sign("RSASSA-PKCS1-v1_5",key,enc(content)));
  const assertion=`${content}.${b64url(signature)}`;
  const response=await fetch("https://oauth2.googleapis.com/token",{method:"POST",headers:{"Content-Type":"application/x-www-form-urlencoded"},body:new URLSearchParams({grant_type:"urn:ietf:params:oauth:grant-type:jwt-bearer",assertion})});
  if(!response.ok)throw new Error("Google OAuth token request failed");
  return (await response.json()).access_token as string;
}
Deno.serve(async(req)=>{
  if(req.method==="OPTIONS")return new Response("ok",{headers:cors});
  try{
    const auth=req.headers.get("Authorization")||"";if(!auth.startsWith("Bearer "))return json({error:"Unauthorized"},401);
    const url=Deno.env.get("SUPABASE_URL")!,anon=Deno.env.get("SUPABASE_ANON_KEY")!,service=Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
    const caller=createClient(url,anon,{global:{headers:{Authorization:auth}}});const {data:{user}}=await caller.auth.getUser();if(!user)return json({error:"Unauthorized"},401);
    const admin=createClient(url,service);const {data:profile}=await admin.from("profiles").select("role").eq("id",user.id).maybeSingle();if(profile?.role!=="admin")return json({error:"Admin access required"},403);
    if(Deno.env.get("GA4_ENABLED")!=="true")return json({error:"GA4 analytics is disabled in this environment."},503);
    const propertyId=Deno.env.get("GA4_PROPERTY_ID"),saRaw=Deno.env.get("GA4_SERVICE_ACCOUNT_JSON");if(!propertyId||!saRaw)return json({error:"GA4 is not configured yet. Add GA4_PROPERTY_ID and GA4_SERVICE_ACCOUNT_JSON Supabase secrets."},503);
    const sa=JSON.parse(saRaw);const token=await googleToken(sa);
    const endpoint=`https://analyticsdata.googleapis.com/v1beta/properties/${propertyId}:runReport`;
    const headers={Authorization:`Bearer ${token}`,"Content-Type":"application/json"};
    const range={dateRanges:[{startDate:"29daysAgo",endDate:"today"}],metrics:[{name:"activeUsers"},{name:"sessions"},{name:"screenPageViews"}]};
    const [dailyResponse,totalResponse]=await Promise.all([
      fetch(endpoint,{method:"POST",headers,body:JSON.stringify({...range,dimensions:[{name:"date"}],orderBys:[{dimension:{dimensionName:"date"}}]})}),
      fetch(endpoint,{method:"POST",headers,body:JSON.stringify(range)})
    ]);
    if(!dailyResponse.ok||!totalResponse.ok){console.error("GA4 Data API error",dailyResponse.status,totalResponse.status,await dailyResponse.text(),await totalResponse.text());return json({error:"Google Analytics request failed. Check property access and service account."},502);}
    const [daily,totalData]=await Promise.all([dailyResponse.json(),totalResponse.json()]);
    const rows=(daily.rows||[]).map((r:any)=>({date:r.dimensionValues?.[0]?.value,activeUsers:Number(r.metricValues?.[0]?.value||0),sessions:Number(r.metricValues?.[1]?.value||0),screenPageViews:Number(r.metricValues?.[2]?.value||0)}));
    const values=totalData.rows?.[0]?.metricValues||[];
    const totals={activeUsers:Number(values[0]?.value||0),sessions:Number(values[1]?.value||0),screenPageViews:Number(values[2]?.value||0)};
    return json({totals,rows});
  }catch(error){console.error("ga4-analytics error",error);return json({error:"Analytics service is temporarily unavailable."},500);}
});
