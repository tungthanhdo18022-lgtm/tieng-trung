import fs from 'node:fs';
/** Sinh sw.js: lưu khung web để mở được khi mất mạng; âm thanh đã nghe cũng được giữ lại. */
export const sw = () => ({ name: 'sw', apply: 'build', generateBundle(_, bundle) {
  const files = Object.keys(bundle).filter((f) => /\.(js|css|woff2)$/.test(f) && !/kai-more|greek|cyrillic/.test(f)); const data = fs.readdirSync('public/data').filter((f) => /^(words|course|more|pics|chars|standard)\.json$/.test(f)).map((f) => 'data/' + f);
  const list = ['./', 'icon.svg', 'manifest.webmanifest', ...files, ...data]; const ver = Date.now().toString(36);
  this.emitFile({ type: 'asset', fileName: 'sw.js', source: `const V='han-${ver}',M='han-media-v1',L=${JSON.stringify(list)};
self.addEventListener('install',e=>e.waitUntil(caches.open(V).then(c=>c.addAll(L)).then(()=>self.skipWaiting())));
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x!==V&&x!==M).map(x=>caches.delete(x)))).then(()=>self.clients.claim())));
const part=async(req,res)=>{const h=req.headers.get('range');if(!h||!res)return res;const b=await res.blob(),m=/bytes=(\\d+)-(\\d*)/.exec(h);if(!m)return new Response(b,{headers:res.headers});const s=+m[1],e=m[2]?+m[2]:b.size-1;return new Response(b.slice(s,e+1),{status:206,headers:{'Content-Type':res.headers.get('Content-Type')||'audio/mpeg','Content-Range':'bytes '+s+'-'+e+'/'+b.size,'Content-Length':String(e+1-s),'Accept-Ranges':'bytes'}})};
self.addEventListener('fetch',e=>{const r=e.request,u=new URL(r.url);if(r.method!=='GET'||u.origin!==location.origin)return;
 if(r.mode==='navigate'){e.respondWith(fetch(r).then(x=>{const y=x.clone();if(x.ok)caches.open(V).then(c=>c.put('./',y));return x}).catch(()=>caches.match('./')));return}
 const media=/\\/(audio|strokes|pics)\\//.test(u.pathname)||/voice\\.bin$|dict\\d\\.json$|kai-more/.test(u.pathname);
 e.respondWith((async()=>{const hit=await caches.match(u.href,{ignoreVary:true});if(hit)return part(r,hit);const x=await fetch(media&&r.headers.get('range')?u.href:r);if(x.ok&&x.status===200&&media){const c=await caches.open(M);c.put(u.href,x.clone());return part(r,x)}return x})().catch(()=>Response.error()))});` }); } });
