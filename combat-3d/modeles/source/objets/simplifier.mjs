import { NodeIO } from '@gltf-transform/core'; import { weld, simplify } from '@gltf-transform/functions'; import { MeshoptSimplifier } from 'meshoptimizer';
const [,, a, b, r, e] = process.argv; const io = new NodeIO(); const d = await io.read(a);
await d.transform(weld(), simplify({ simplifier: MeshoptSimplifier, ratio: +r, error: +e })); await io.write(b, d);
