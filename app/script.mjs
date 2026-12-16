import {pathToFileURL} from 'node:url'
import {readFileSync} from 'node:fs'
const q=JSON.parse(readFileSync(0,'utf8'))
console.log=console.error
try{
 const mod=await import(pathToFileURL(process.argv[2]).href)
 let api=mod.default??mod
 if(typeof api==='function')api=await api()
 await api.init?.(q.ext)
 const calls={
 home:async()=>await api.homeVod?.()??await api.homeVideoContent?.()??await api.home?.(true),
 search:()=>api.search(q.arg,false,q.page),
 detail:()=>api.detail(q.arg),
 category:()=>api.category(q.arg,q.page,true,{}),
 play:()=>api.play(q.flag,q.arg,[])
 }
 let data=await calls[q.op]()
 if(typeof data==='string') data=JSON.parse(data)
 if(!data)throw Error('脚本没有返回数据')
 process.stdout.write(JSON.stringify(data),()=>process.exit(0))
}catch(e){console.error(e.message);process.exitCode=1}
