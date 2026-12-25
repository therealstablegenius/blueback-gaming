import argparse, functools, hashlib, http.server, mimetypes, os, pathlib, subprocess, urllib.parse
p=argparse.ArgumentParser();p.add_argument('--repo',required=True);p.add_argument('--ref',required=True);p.add_argument('--candidate',required=True);p.add_argument('--gltf',required=True);p.add_argument('--port',type=int,default=8765);p.add_argument('--baseline',action='store_true');a=p.parse_args();repo=pathlib.Path(a.repo);candidate=pathlib.Path(a.candidate);env={**os.environ,'GIT_NO_LAZY_FETCH':'1'}
def git(*args):return subprocess.check_output(['git','-C',str(repo),*args],env=env,stderr=subprocess.DEVNULL)
rows=git('ls-tree','-r',a.ref).decode().splitlines();tree={s.split('\t',1)[1]:s.split()[2] for s in rows};
@functools.lru_cache(maxsize=180)
def data(rel):
 sha=tree[rel];path=repo/rel
 if path.is_file():
  b=path.read_bytes();h=hashlib.sha1(f'blob {len(b)}\0'.encode()+b).hexdigest()
  if sha==h:return b
 return git('cat-file','blob',sha)
class H(http.server.BaseHTTPRequestHandler):
 def do_GET(self):
  path=urllib.parse.unquote(urllib.parse.urlsplit(self.path).path)
  try:
   if path=='/keeper-of-the-rage':self.send_response(302);self.send_header('Location','/casino-floor/keeper.html');self.end_headers();return
   if not path.startswith('/casino-floor/') or '..' in path.split('/'):raise KeyError(path)
   f=path[len('/casino-floor/'):];rel='axiom0-casino/floor/'+f
   if f=='three.module.js': b=(repo/'node_modules/three/build/three.module.js').read_bytes()
   elif f=='gltf.js': b=pathlib.Path(a.gltf).read_bytes()
   elif not a.baseline and f in ('keeper-view.js','keeper-art.js'):b=(candidate/rel).read_bytes()
   else:b=data(rel)
   self.send_response(200);self.send_header('Content-Type','text/javascript' if f.endswith('.js') else mimetypes.guess_type(f)[0] or 'application/octet-stream');self.send_header('Content-Length',str(len(b)));self.end_headers();self.wfile.write(b)
  except (KeyError,FileNotFoundError,subprocess.CalledProcessError):self.send_error(404)
  except (BrokenPipeError,ConnectionResetError):pass
 def log_message(self,fmt,*args):print(fmt%args,flush=True)
http.server.ThreadingHTTPServer(('127.0.0.1',a.port),H).serve_forever()
