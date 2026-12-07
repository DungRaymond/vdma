const http=require('http'),fs=require('fs'),p=require('path');
http.createServer((q,s)=>{
  const f=p.join(process.cwd(), q.url==='/'?'ref-mock.html':q.url.split('?')[0]);
  if(!f.startsWith(process.cwd())||!fs.existsSync(f)){s.writeHead(404);return s.end('no')}
  s.writeHead(200,{'content-type':f.endsWith('.html')?'text/html; charset=utf-8':'text/plain'});
  s.end(fs.readFileSync(f));
}).listen(3999,()=>console.log('mock on 3999'));
