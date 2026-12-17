import { createClient } from "npm:@supabase/supabase-js@2";

const corsHeaders = {"Access-Control-Allow-Origin":"*","Access-Control-Allow-Headers":"authorization, x-client-info, apikey, content-type","Access-Control-Allow-Methods":"POST, OPTIONS"};
const json=(body:unknown,status=200)=>new Response(JSON.stringify(body),{status,headers:{...corsHeaders,"Content-Type":"application/json"}});
Deno.serve(async(req)=>{
  if(req.method==="OPTIONS")return new Response("ok",{headers:corsHeaders});
  if(req.method!=="POST")return json({error:"Method not allowed"},405);
  try{
    const authHeader=req.headers.get("Authorization")||"";
    if(!authHeader.startsWith("Bearer "))return json({error:"Unauthorized"},401);
    const url=Deno.env.get("SUPABASE_URL")!;
    const anon=Deno.env.get("SUPABASE_ANON_KEY")!;
    const service=Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
    const userClient=createClient(url,anon,{global:{headers:{Authorization:authHeader}}});
    const {data:{user},error:userError}=await userClient.auth.getUser();
    if(userError||!user)return json({error:"Unauthorized"},401);
    const adminClient=createClient(url,service);
    const {data:profile,error:profileError}=await adminClient.from("profiles").select("role").eq("id",user.id).maybeSingle();
    if(profileError||profile?.role!=="admin")return json({error:"Admin access required"},403);
    const apiKey=Deno.env.get("DEEPL_API_KEY");
    if(!apiKey)return json({error:"Translation service is not configured"},503);
    const payload=await req.json();
    const fields:Record<string,string>=payload.fields||{
      title:payload.title||"", organization:payload.organization||"", description:payload.description||""
    };
    const keys=Object.keys(fields).filter(k=>typeof fields[k]==="string");
    if(!keys.length||!keys.some(k=>fields[k].trim()))return json({error:"No text supplied"},400);
    const sourceLang=(payload.sourceLang||"UK").toUpperCase();
    const targetLang=(payload.targetLang||"EN-US").toUpperCase();
    if(!["UK","EN","EN-US"].includes(sourceLang)||!["UK","EN","EN-US"].includes(targetLang)||sourceLang===targetLang)return json({error:"Unsupported language pair"},400);
    const texts=keys.map(k=>fields[k]||"");
    const response=await fetch("https://api-free.deepl.com/v2/translate",{method:"POST",headers:{Authorization:`DeepL-Auth-Key ${apiKey}`,"Content-Type":"application/json"},body:JSON.stringify({text:texts,source_lang:sourceLang,target_lang:targetLang,tag_handling:"html"})});
    if(!response.ok){console.error("DeepL request failed",response.status,await response.text());return json({error:"Translation provider request failed"},502);}
    const result=await response.json();
    const translations:Record<string,string>={};
    keys.forEach((key,i)=>translations[key]=result.translations?.[i]?.text||"");
    // Backward compatibility for the existing certificate form.
    if("title" in translations){translations.title_en=translations.title;translations.organization_en=translations.organization||"";translations.description_en=translations.description||"";}
    return json({translations,...translations});
  }catch(error){console.error("Translation function error",error);return json({error:"Internal translation error"},500);}
});
