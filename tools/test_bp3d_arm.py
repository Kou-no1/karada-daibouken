"""Keep the approved v5 geometry and its recorded independent verification intact."""
import hashlib
import json
import unittest
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]

class BP3DArm(unittest.TestCase):
    def test_exact_approved_geometry(self):
        raw = (ROOT / 'src/three/bp3d-arm-data.js').read_bytes()
        data = raw.split(b'export default ', 1)[1].removesuffix(b';\n')
        self.assertEqual(hashlib.sha256(data).hexdigest(),
                         '50404682b4ee585669f03cdcb8df780d1a285f6f222e541374a901a8efb0e42b')
        model = json.loads(data)
        self.assertEqual(sum(p['triangles'] for p in model['parts']), 47018)
        self.assertEqual(len(model['parts']), 36)
        self.assertEqual(model['angles'], list(range(0, 131, 5)))

    def test_recorded_contact_verification_scope(self):
        record = json.loads((ROOT / 'docs/bp3d-arm/verification.json').read_text())['angles']
        self.assertEqual(set(map(int, record)), set(range(131)))
        self.assertTrue(all(q['bonePairs'] == q['deepFaceSamples'] == 0 for q in record.values()))
        self.assertLess(max(q['maxAnchorGap'] for q in record.values()), .03)
        # Preserve the residual shallow overlap disclosure: not a perfect medical simulation.
        self.assertGreater(max(q['musclePairs'] for q in record.values()), 0)

if __name__ == '__main__':
    unittest.main()
