"""Check the actual compressed knee asset independently of the generator.

Run with Python, numpy and libigl. All length values are model millimetres.
"""
import zlib
import json
from pathlib import Path

import igl
import numpy as np

FILE = Path(__file__).parent / '../../assets/bp3d-knee/knee.bin'
ANGLES = (0, 45, 90, 130)
GROUPS = {'front': (1433, 1442, 1443, 1441), 'back': (1395, 1444, 1436, 1435)}
ORIGIN = {1433: 3152, 1442: 3365, 1443: 3365, 1441: 3365,
          1395: 3152, 1444: 3365, 1436: 3152, 1435: 3152}


def decode():
    raw = zlib.decompress(FILE.read_bytes())
    base = 4 + int.from_bytes(raw[:4], 'little')
    meta = json.loads(raw[4:base])
    frames = len(meta['shin'])
    assert (frames - 1) * meta['step'] == 130
    parts = {}
    for p in meta['parts']:
        i = p['id']
        assert i not in parts
        indices = np.frombuffer(raw, '<u2', p['faces'] * 3, base + p['indices'])
        assert indices.max() < p['n']
        p['tri'] = indices.astype(np.int64).reshape(-1, 3)
        count = frames if 'pins' in p else 1
        xyz = np.frombuffer(raw, '<i2', count * p['n'] * 3, base + p['position'])
        xyz = xyz.reshape(count,-1,3).astype(np.int32)
        xyz[1:] = np.cumsum(xyz[1:],axis=0)
        xyz = np.cumsum(xyz, axis=0) * meta['scale']
        p['xyz'] = xyz.astype(np.float32).astype(float)
        if 'pins' in p:
            assert [(a['bone'], len(set(a['vertices']))) for a in p['pins']] == [
                (ORIGIN[i], 6), (3366 if i in (1395, 1444) else 3387, 6)]
        parts[i] = p
    assert len(parts) == 43 and {i for i in parts if 'pins' in parts[i]} == set(ORIGIN)
    assert all(parts[i]['kind'] == kind for kind, group in GROUPS.items() for i in group)
    assert all(parts[i]['kind'] == 'fixed' for i in (3152, 3288, 3393, 3365))
    assert all(parts[i]['kind'] == 'shin' for i in parts.keys() - ORIGIN.keys()
               - {3152, 3288, 3393, 3365, 3381})
    return meta, parts


def sample(sequence, frame):
    k = min(len(sequence) - 2, int(frame))
    return sequence[k] + (sequence[k + 1] - sequence[k]) * (frame - k)


def to_local(points, pose):
    # Invert the rigid transform so we query the original bone triangles.
    a = np.deg2rad(pose[0])
    c, s = np.cos(a), np.sin(a)
    return (points - pose[1:]) @ [[1, 0, 0], [0, c, -s], [0, s, c]]


def thickness(ids, parts, xyz):
    # Orthographic side view. Slice triangle edges, not just vertex bins.
    edges = []
    for i in ids:
        f = parts[i]['tri']
        edges.append(xyz[i][f[:, [[0, 1], [1, 2], [2, 0]]]].reshape(-1, 2, 3))
    edges = np.concatenate(edges)
    lo, hi = edges.min(1)[:, 1], edges.max(1)[:, 1]
    widths = []
    for height in range(100, 301):
        a, b = edges[(lo <= height) & (height <= hi) & (lo < hi)].transpose(1, 2, 0)
        z = a[2] + (b[2] - a[2]) * (height - a[1]) / (b[1] - a[1])
        widths.append(np.ptp(z))
    return max(widths)


def belly_marks(v, sign):
    # The same two outer surface landmarks are followed through every frame.
    idx = []
    for y in (120, 260):
        k = np.flatnonzero(abs(v[:, 1] - y) <= 6)
        idx.append(k[np.argmax(sign * v[k, 2])])
    return idx


def verify():
    meta, parts = decode()
    trees = {}
    for i in (3152, 3365, 3387, 3366):
        tree = igl.AABB()
        tree.init(parts[i]['xyz'][0], parts[i]['tri'])
        trees[i] = tree
    poses = np.array(meta['shin'])
    # Sample vertices and face centers on the tibial plateau at every degree.
    tibia = parts[3387]
    vertices = tibia['xyz'][0]
    plateau = np.vstack([vertices, vertices[tibia['tri']].mean(1)])
    plateau = plateau[plateau[:, 1] > -60]
    femur = parts[3365]
    clearance = []
    marks = {i: belly_marks(parts[i]['xyz'][0], sign) for i, sign in [(1433, 1), (1395, -1)]}
    peak = {i: [0., 0.] for i in ORIGIN}
    table = []
    for a in range(131):
        frame = a / meta['step']
        shin = sample(poses, frame)
        assert abs(shin[0] - a) < 1e-6
        angle = np.deg2rad(shin[0])
        c, s = np.cos(angle), np.sin(angle)
        world = plateau @ [[1,0,0], [0,c,s], [0,-s,c]] + shin[1:]
        d2 = trees[3365].squared_distance(femur['xyz'][0], femur['tri'], world)[0]
        clearance.append(np.sqrt(d2.min()))
        xyz = {}
        gaps = []
        for i in ORIGIN:
            part = parts[i]
            xyz[i] = sample(part['xyz'], frame).astype(np.float32).astype(float)
            for end, pin in enumerate(part['pins']):
                bone = pin['bone']
                b = parts[bone]
                points = xyz[i][pin['vertices']]
                if b['kind'] == 'shin':
                    points = to_local(points, shin)
                d2 = trees[bone].squared_distance(b['xyz'][0], b['tri'], points)[0]
                assert np.isfinite(d2).all()
                gap = np.sqrt(d2.max())
                peak[i][end] = max(peak[i][end], gap)
                gaps.append(gap)
        if a in ANGLES:
            ft, bt = [thickness(group, parts, xyz) for group in GROUPS.values()]
            fl, bl = [np.ptp(xyz[i][k, 1]) for i, k in marks.items()]
            table.append((a, ft, bt, fl, bl, max(gaps)))
    print('joint clearance min / 45 deg / max', min(clearance), clearance[45], max(clearance))
    assert min(clearance) > 0 and max(clearance) < .3
    print('bytes', FILE.stat().st_size, 'triangles', sum(p['faces'] for p in parts.values()))
    print('angle front_width back_width front_mark_span back_mark_span max_pin_gap')
    for a, *values in table:
        print(a, *(f'{v:.3f}' for v in values))
    print('0..130 degrees, max per attachment (mm)')
    for i, (prox, dist) in peak.items():
        print(f'FJ{i}: {prox:.4f} {dist:.4f}')
    assert np.max(list(peak.values())) < .15, 'attachment drift > 0.15 mm'
    assert (np.diff(np.array(table)[:, 1:5], axis=0) * [-1, 1, 1, -1] > 0).all()


def check_contact():
    """Estimate penetration using oriented triangles. Not a proof of no collisions."""
    from build import Surface

    meta, parts = decode()
    surfaces = {i: Surface(parts[i]['xyz'][0], parts[i]['tri'])
                for i in (3152, 3365, 3387, 3366, 3381)}
    peaks = {i: (0., 0) for i in surfaces}
    for angle in range(131):
        frame = angle / meta['step']
        poses = {k: sample(np.array(meta[k]), frame) for k in ('shin', 'cap')}
        muscles = []
        for i in ORIGIN:
            vertices = sample(parts[i]['xyz'], frame).astype(np.float32).astype(float)
            muscles.append(vertices)
            if angle in ANGLES:
                muscles.append(vertices[parts[i]['tri']].mean(1))
        points = np.vstack(muscles)
        for i, surface in surfaces.items():
            kind = parts[i]['kind']
            local = points if kind == 'fixed' else to_local(points, poses[kind])
            near = local[((local > surface.low) & (local < surface.high)).all(1)]
            if len(near):
                depth = -surface.distance(near)[0].min()
                if depth > peaks[i][0]:
                    peaks[i] = depth, angle
    print('estimated peak intrusion per bone (mm), angle')
    for i, (depth, angle) in peaks.items():
        print(f'FJ{i}: {depth:.3f} mm at {angle} degrees')


if __name__ == '__main__':
    import argparse

    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--contact', action='store_true', help='also estimate muscle/bone overlap')
    verify_contact = parser.parse_args().contact
    verify()
    if verify_contact:
        check_contact()
