// Server-only storage adapter. Preview and production use different credentials.
const endpoint='https://wbubycplwlrynveptjwp.supabase.co/functions/v1/alley-storage'
async function call(input){
 const token=process.env.VERCEL_ENV==='production'?process.env.ALLEY_PROD_STORAGE_TOKEN:process.env.ALLEY_STORAGE_TOKEN
 if(!token)throw Error('Missing alley storage configuration')
 const res=await fetch(endpoint,{method:'POST',headers:{Authorization:'Bearer '+token,'Content-Type':'application/json'},body:JSON.stringify(input),signal:AbortSignal.timeout(10000)})
 if(res.status===409){const e=Error('Storage version conflict');e.name='BlobPreconditionFailedError';throw e}
 if(!res.ok)throw Error('Alley storage unavailable: '+res.status)
 return res.json()
}
export async function get(name){
 const {row}=await call({op:'get',name})
 return row?{stream:new Response(JSON.stringify(row.body)).body,blob:{etag:'"'+row.version+'"'}}:null
}
export async function put(name,data,options={}){
 const version=String(options.ifMatch??'').replace(/^W\//,'').replaceAll('"','')||null
 const result=await call({op:'put',name,body:JSON.parse(data),version})
 return {etag:'"'+result.version+'"'}
}
