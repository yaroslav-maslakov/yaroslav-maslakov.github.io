import { createClient } from "npm:@supabase/supabase-js@2";
const corsHeaders={"Access-Control-Allow-Origin":"*","Access-Control-Allow-Headers":"authorization, x-client-info, apikey, content-type","Access-Control-Allow-Methods":"POST, OPTIONS"};
const json=(body:unknown,status=200)=>new Response(JSON.stringify(body),{status,headers:{...corsHeaders,"Content-Type":"application/json"}});
Deno.serve(async(req)=>{
  if(req.method==="OPTIONS")return new Response("ok",{headers:corsHeaders});
  if(req.method!=="POST")return json({error:"Method not allowed"},405);
  try{
    const authorization=req.headers.get("Authorization")||"";
    if(!authorization.startsWith("Bearer "))return json({error:"Unauthorized"},401);
    const url=Deno.env.get("SUPABASE_URL")!;
    const anon=Deno.env.get("SUPABASE_ANON_KEY")!;
    const service=Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
    const callerClient=createClient(url,anon,{global:{headers:{Authorization:authorization}}});
    const {data:{user},error}=await callerClient.auth.getUser();
    if(error||!user)return json({error:"Unauthorized"},401);
    const adminClient=createClient(url,service);
    const {data:profile}=await adminClient.from("profiles").select("role").eq("id",user.id).maybeSingle();
    if(profile?.role!=="admin")return json({error:"Admin access required"},403);
    const {userId,newPassword}=await req.json();
    if(typeof userId!=="string"||typeof newPassword!=="string"||newPassword.length<12)return json({error:"A user ID and password of at least 12 characters are required"},400);
    const {error:updateError}=await adminClient.auth.admin.updateUserById(userId,{password:newPassword});
    if(updateError){console.error("Password update failed",updateError.message);return json({error:"Password update failed"},400);}
    return json({success:true,userId});
  }catch(error){console.error("super-action error",error);return json({error:"Internal server error"},500);}
});
