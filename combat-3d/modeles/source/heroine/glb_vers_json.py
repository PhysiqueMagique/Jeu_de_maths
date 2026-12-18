import json, struct, base64, sys
b = open(sys.argv[1], 'rb').read(); L = struct.unpack('<I', b[12:16])[0]
j = json.loads(b[20:20+L]); bl = struct.unpack('<I', b[20+L:24+L])[0]; bin_ = b[28+L:28+L+bl]
j['buffers'] = [{'byteLength': len(bin_), 'uri': 'data:application/octet-stream;base64,' + base64.b64encode(bin_).decode()}]
open(sys.argv[2], 'w').write(json.dumps(j, separators=(',', ':')))
print(sys.argv[2], len(json.dumps(j)) // 1024, 'Ko')
