import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import rateLimit from 'express-rate-limit';
import dotenv from 'dotenv';
import { z } from 'zod';
dotenv.config();
const app=express(); const port=Number(process.env.PORT||8787);
app.use(helmet({crossOriginResourcePolicy:{policy:'cross-origin'}}));
app.use(cors({origin:(process.env.APP_ORIGIN||'http://localhost:5173').split(','),methods:['GET','POST','OPTIONS'],allowedHeaders:['Content-Type']}));
app.use(express.json({limit:'2mb'}));
app.use('/api/',rateLimit({windowMs:60_000,limit:30,standardHeaders:true,legacyHeaders:false}));
app.get('/api/health',(_req,res)=>res.json({ok:true,service:'jarvis-api',providerConfigured:Boolean(process.env.JARVIS_PROVIDER_URL&&process.env.JARVIS_PROVIDER_KEY),time:new Date().toISOString()}));
const ChatSchema=z.object({messages:z.array(z.object({role:z.enum(['system','user','assistant']),content:z.string().max(30000)})).min(1).max(80),profile:z.object({endpoint:z.string().url().optional(),model:z.string().max(200).optional(),headers:z.record(z.string()).optional(),bodyTemplate:z.record(z.any()).optional(),responsePath:z.string().max(200).optional(),stream:z.boolean().optional()}).optional()});
function pickPath(obj,path){return path.split('.').reduce((v,k)=>v?.[k],obj)}
app.post('/api/chat',async(req,res)=>{
 try{
  const input=ChatSchema.parse(req.body); const endpoint=input.profile?.endpoint||process.env.JARVIS_PROVIDER_URL; const key=process.env.JARVIS_PROVIDER_KEY; const model=input.profile?.model||process.env.JARVIS_MODEL;
  if(!endpoint) return res.status(503).json({error:'Provider endpoint is not configured on the server.'});
  if(!key) return res.status(503).json({error:'Provider credential is not configured on the server.'});
  const allowedHosts=(process.env.JARVIS_ALLOWED_HOSTS||new URL(process.env.JARVIS_PROVIDER_URL||endpoint).host).split(',').map(x=>x.trim().toLowerCase());
  const target=new URL(endpoint); if(target.protocol!=='https:' && process.env.NODE_ENV==='production') return res.status(400).json({error:'HTTPS is required for provider endpoints in production.'});
  if(!allowedHosts.includes(target.host.toLowerCase())) return res.status(403).json({error:'Provider host is not allow-listed. Add its hostname to JARVIS_ALLOWED_HOSTS on the server.'});
  const extraHeaders=input.profile?.headers||{}; if(Object.keys(extraHeaders).some(k=>['authorization','host','cookie','content-length'].includes(k.toLowerCase()))) return res.status(400).json({error:'Sensitive or transport headers cannot be overridden from the browser.'});
  const headers={'Content-Type':'application/json',...extraHeaders,Authorization:`Bearer ${key}`};
  const payload={model,messages:input.messages,stream:false,...(input.profile?.bodyTemplate||{})};
  const upstream=await fetch(endpoint,{method:'POST',headers,body:JSON.stringify(payload),signal:AbortSignal.timeout(60_000)});
  const raw=await upstream.text(); if(!upstream.ok) return res.status(502).json({error:`Provider returned ${upstream.status}`,details:raw.slice(0,2000)});
  let data; try{data=JSON.parse(raw)}catch{return res.status(502).json({error:'Provider response was not valid JSON.',details:raw.slice(0,1000)})}
  const path=input.profile?.responsePath||'choices.0.message.content'; const answer=pickPath(data,path);
  if(typeof answer!=='string') return res.status(502).json({error:`Could not find a text response at responsePath: ${path}`,response:data});
  res.json({answer,model:data.model||model||null,usage:data.usage||null});
 }catch(e){if(e.name==='ZodError')return res.status(400).json({error:'Invalid request',details:e.issues});if(e.name==='TimeoutError'||e.name==='AbortError')return res.status(504).json({error:'Provider request timed out.'});res.status(500).json({error:e.message||'Internal server error'});}
});
app.listen(port,()=>console.log(`JARVIS API listening on :${port}`));
