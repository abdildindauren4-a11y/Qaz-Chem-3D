"""Combine identical GLB buffer ranges, preserving each access and material."""
from pathlib import Path
import struct,json
path=Path('public/q3/topics.glb')
src=path.read_bytes()
n=struct.unpack_from('<I',src,12)[0]
j=json.loads(src[20:20+n]);blob=src[28+n:]
out=bytearray();seen={}
for v in j['bufferViews']:
 off=v.get('byteOffset',0)
 b=blob[off:off+v['byteLength']]
 if b not in seen:
  seen[b]=len(out);out.extend(b);out.extend(b'\0'*(-len(b)%4))
 v['byteOffset']=seen[b]
j['buffers'][0]['byteLength']=len(out)
meta=json.dumps(j,separators=(',',':')).encode();meta+=b' '*(-len(meta)%4)
path.write_bytes(struct.pack('<4sIII4s',b'glTF',2,28+len(meta)+len(out),len(meta),b'JSON')+meta+struct.pack('<I4s',len(out),b'BIN\0')+out)
print(len(src),path.stat().st_size)
