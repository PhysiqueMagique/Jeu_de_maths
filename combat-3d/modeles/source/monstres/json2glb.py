# glTF JSON du jeu → GLB (pour relire ses animations avec glblire.py)
import sys, json, base64, struct
j = json.load(open(sys.argv[1])); b = base64.b64decode(j['buffers'][0]['uri'].split(',', 1)[1]); j['buffers'] = [{'byteLength': len(b)}]
js = json.dumps(j, separators=(',', ':')).encode(); js += b' ' * (-len(js) % 4); b += b'\0' * (-len(b) % 4)
open(sys.argv[2], 'wb').write(struct.pack('<4sII', b'glTF', 2, 28 + len(js) + len(b)) + struct.pack('<I4s', len(js), b'JSON') + js + struct.pack('<I4s', len(b), b'BIN\0') + b)
