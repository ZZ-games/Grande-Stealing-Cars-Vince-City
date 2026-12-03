# Neon Coast — detailed weapon models (Blender bpy). Forward = -Y in Blender (=> +Z in glTF), grip origin at 0.
import bpy, math, os, sys
OUT = sys.argv[-1]
def mat(n, c, m=0.6, r=0.4, e=None):
    x = bpy.data.materials.get(n)
    if x: return x
    x = bpy.data.materials.new(n); x.use_nodes = True; b = x.node_tree.nodes['Principled BSDF']
    b.inputs['Base Color'].default_value = (*c, 1); b.inputs['Metallic'].default_value = m; b.inputs['Roughness'].default_value = r
    if e: b.inputs['Emission Color'].default_value = (*e, 1); b.inputs['Emission Strength'].default_value = 2
    return x
def box(s, l, m, rot=(0,0,0), bev=0.004):
    bpy.ops.mesh.primitive_cube_add(size=1, location=l, rotation=rot); o = bpy.context.active_object; o.scale = s
    bpy.ops.object.transform_apply(scale=True)
    if bev:
        b = o.modifiers.new('b', 'BEVEL'); b.width = bev; b.segments = 2; bpy.ops.object.modifier_apply(modifier='b')
    o.data.materials.append(m); return o
def cyl(r, d, l, m, axis='y', v=16):
    rot = {'y': (math.pi/2, 0, 0), 'x': (0, math.pi/2, 0), 'z': (0, 0, 0)}[axis]
    bpy.ops.mesh.primitive_cylinder_add(vertices=v, radius=r, depth=d, location=l, rotation=rot); o = bpy.context.active_object
    o.data.materials.append(m)
    for p in o.data.polygons: p.use_smooth = True
    return o
def export(name):
    bpy.ops.object.select_all(action='SELECT')
    bpy.ops.object.join()
    bpy.ops.export_scene.gltf(filepath=os.path.join(OUT, f'wpn_{name}.glb'), export_format='GLB', use_selection=True, export_apply=True)
    print(name, len(bpy.context.active_object.data.polygons))
def new():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    return mat('Steel', (0.08, 0.085, 0.09), 0.85, 0.35), mat('Poly', (0.03, 0.03, 0.03), 0.1, 0.7), mat('Wood', (0.35, 0.18, 0.08), 0, 0.6), mat('Tan', (0.55, 0.45, 0.3), 0.1, 0.7)

def torus(R, r, l, m, rot=(0, math.pi/2, 0)):
    bpy.ops.mesh.primitive_torus_add(major_radius=R, minor_radius=r, major_segments=16, minor_segments=6, location=l, rotation=rot)
    o = bpy.context.active_object; o.data.materials.append(m)
    for p in o.data.polygons: p.use_smooth = True
    return o
def rail(y0, y1, z, w, m, x=0):
    box((w, abs(y1 - y0), 0.008), (x, (y0 + y1) / 2, z), m, bev=0.001)
    y = min(y0, y1) + 0.01
    while y < max(y0, y1) - 0.005:
        box((w * 1.15, 0.006, 0.007), (x, y, z + 0.007), m, bev=0); y += 0.016
def reddot(y, z, S, L):
    box((0.03, 0.05, 0.012), (0, y, z), S); box((0.032, 0.008, 0.04), (0, y - 0.02, z + 0.026), S); box((0.032, 0.008, 0.04), (0, y + 0.02, z + 0.026), S)
    box((0.004, 0.04, 0.008), (0.014, y, z + 0.046), S, bev=0); box((0.004, 0.04, 0.008), (-0.014, y, z + 0.046), S, bev=0)
    box((0.022, 0.002, 0.026), (0, y - 0.019, z + 0.027), L, bev=0)
def scope(y, z, L, S, len_=0.3, r=0.022):
    cyl(r, len_, (0, y, z), S); cyl(r * 1.35, 0.06, (0, y - len_ / 2 - 0.02, z), S); cyl(r * 1.25, 0.05, (0, y + len_ / 2 + 0.015, z), S)
    cyl(r * 1.2, 0.002, (0, y - len_ / 2 - 0.051, z), L); cyl(0.012, 0.03, (0, y, z + r + 0.01), S, axis='z'); cyl(0.012, 0.03, (r + 0.01, y, z), S, axis='x')
    for dy in (-len_ * 0.3, len_ * 0.3): box((0.03, 0.02, 0.03), (0, y + dy, z - r - 0.008), S)
def brake(y, z, r, S):
    cyl(r * 1.6, 0.06, (0, y, z), S, v=8)
    for k in (-0.015, 0.0, 0.015): box((r * 3.4, 0.006, r * 0.8), (0, y + k, z + r * 0.9), mat('Black', (0.01, 0.01, 0.01), 0.2, 0.8), bev=0)
def guard(y, z, P):
    torus(0.028, 0.004, (0, y, z), P)
def accent(s, l, A): box(s, l, A, bev=0)

def new():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    return (mat('Steel', (0.06, 0.065, 0.07), 0.9, 0.3), mat('Poly', (0.025, 0.025, 0.028), 0.1, 0.65), mat('Wood', (0.42, 0.2, 0.08), 0, 0.5),
            mat('Tan', (0.58, 0.48, 0.32), 0.1, 0.7), mat('Lens', (0.9, 0.1, 0.2), 0.0, 0.05, e=(1, 0.1, 0.3)), mat('Neon', (1, 0.2, 0.6), 0, 0.3, e=(1, 0.18, 0.56)),
            mat('Brass', (0.8, 0.6, 0.25), 1.0, 0.25))

# ---- pistol: slide with serrations, frame, accessory rail, trigger guard, sights, neon accent
S, P, W, T, L, A, B = new()
box((0.03, 0.2, 0.034), (0, -0.07, 0.085), S)
for k in range(6): box((0.032, 0.004, 0.026), (0, 0.0 - k * 0.008, 0.088), P, bev=0)
box((0.028, 0.16, 0.026), (0, -0.05, 0.056), P); rail(-0.16, -0.08, 0.045, 0.02, P)
box((0.03, 0.065, 0.13), (0, 0.025, -0.005), P, rot=(0.25, 0, 0))
for k in range(4): box((0.032, 0.05, 0.004), (0, 0.022 + k * 0.004, -0.03 + k * 0.025), T, rot=(0.25, 0, 0), bev=0)
guard(-0.035, 0.025, P); box((0.004, 0.012, 0.025), (0, -0.03, 0.03), S, bev=0)
box((0.006, 0.01, 0.01), (0, -0.165, 0.107), S, bev=0); box((0.022, 0.01, 0.01), (0, 0.025, 0.107), S, bev=0)
cyl(0.007, 0.02, (0, -0.175, 0.085), S); accent((0.031, 0.12, 0.003), (0, -0.07, 0.069), A)
box((0.024, 0.04, 0.02), (0, 0.04, -0.075), S, rot=(0.25, 0, 0)); export('pistol')

# ---- smg: receiver, suppressor, folding stock, stick mag, red dot
S, P, W, T, L, A, B = new()
box((0.045, 0.3, 0.07), (0, -0.09, 0.07), S); box((0.047, 0.12, 0.04), (0, -0.2, 0.04), P)
rail(-0.2, 0.02, 0.108, 0.024, S); reddot(-0.08, 0.12, P, L)
cyl(0.018, 0.16, (0, -0.32, 0.075), P); cyl(0.0185, 0.01, (0, -0.25, 0.075), S)
box((0.03, 0.05, 0.13), (0, 0.02, -0.01), P, rot=(0.2, 0, 0)); guard(-0.04, 0.02, P)
box((0.028, 0.04, 0.2), (0, -0.12, -0.05), S, rot=(-0.08, 0, 0)); box((0.03, 0.045, 0.012), (0, -0.112, -0.148), P)
box((0.012, 0.22, 0.012), (0.018, 0.16, 0.06), S); box((0.012, 0.22, 0.012), (-0.018, 0.16, 0.06), S); box((0.05, 0.02, 0.08), (0, 0.27, 0.05), P)
accent((0.048, 0.2, 0.003), (0, -0.09, 0.036), A); box((0.006, 0.05, 0.03), (0.026, -0.03, 0.085), S); export('smg')

# ---- pump shotgun: barrel + tube, ribbed pump, receiver, stock with pad, bead sight
S, P, W, T, L, A, B = new()
cyl(0.016, 0.62, (0, -0.35, 0.095), S); cyl(0.013, 0.52, (0, -0.3, 0.065), S)
box((0.006, 0.6, 0.005), (0, -0.35, 0.114), S, bev=0); bpy.ops.mesh.primitive_uv_sphere_add(radius=0.006, location=(0, -0.65, 0.118)); bpy.context.active_object.data.materials.append(B)
box((0.048, 0.22, 0.075), (0, -0.0, 0.07), S); box((0.05, 0.06, 0.03), (0, -0.02, 0.07), P)
box((0.046, 0.17, 0.052), (0, -0.34, 0.058), P)
for k in range(7): box((0.05, 0.008, 0.056), (0, -0.4 + k * 0.02, 0.058), T, bev=0)
box((0.035, 0.05, 0.12), (0, 0.09, 0.0), P, rot=(0.35, 0, 0)); guard(0.02, 0.025, P)
box((0.046, 0.3, 0.09), (0, 0.26, 0.03), W, rot=(-0.12, 0, 0)); box((0.048, 0.02, 0.1), (0, 0.41, 0.01), P, rot=(-0.12, 0, 0))
for k in range(3): cyl(0.008, 0.03, (0.027, -0.02 + k * 0.025, 0.05), mat('Red', (0.7, 0.05, 0.05), 0.1, 0.5), axis='z')
export('shotgun')

# ---- carbine rifle: upper/lower, quad rail handguard, red dot, flip sights, curved mag, adjustable stock, brake
S, P, W, T, L, A, B = new()
box((0.05, 0.28, 0.06), (0, -0.04, 0.085), S); box((0.048, 0.2, 0.055), (0, 0.0, 0.035), P)
rail(-0.18, 0.1, 0.12, 0.026, S)
box((0.056, 0.26, 0.06), (0, -0.33, 0.085), P)
for k in range(8): box((0.058, 0.012, 0.03), (0, -0.44 + k * 0.03, 0.07), S, bev=0)
rail(-0.46, -0.2, 0.12, 0.024, S)
cyl(0.011, 0.22, (0, -0.56, 0.085), S); brake(-0.69, 0.085, 0.011, S)
box((0.008, 0.02, 0.04), (0, -0.43, 0.145), S); reddot(-0.06, 0.135, P, L)
box((0.03, 0.065, 0.17), (0, -0.12, -0.04), P, rot=(-0.28, 0, 0)); box((0.032, 0.066, 0.012), (0, -0.145, -0.125), S, rot=(-0.28, 0, 0))
guard(0.0, 0.0, P); box((0.033, 0.05, 0.12), (0, 0.06, -0.02), P, rot=(0.3, 0, 0))
cyl(0.014, 0.2, (0, 0.18, 0.075), S); box((0.042, 0.16, 0.07), (0, 0.29, 0.06), P, rot=(-0.04, 0, 0)); box((0.044, 0.02, 0.09), (0, 0.37, 0.055), T)
box((0.03, 0.08, 0.04), (0, -0.33, 0.03), P); accent((0.051, 0.24, 0.003), (0, -0.04, 0.056), A)
box((0.012, 0.03, 0.012), (0.028, -0.02, 0.09), S); export('rifle')

# ---- assault rifle (wood furniture, curved steel mag, long gas tube)
S, P, W, T, L, A, B = new()
box((0.05, 0.3, 0.075), (0, -0.05, 0.07), S); box((0.04, 0.22, 0.012), (0, -0.06, 0.112), S)
box((0.052, 0.22, 0.06), (0, -0.3, 0.065), W); box((0.04, 0.2, 0.03), (0, -0.3, 0.11), W)
cyl(0.009, 0.3, (0, -0.4, 0.105), S); cyl(0.01, 0.32, (0, -0.56, 0.08), S); brake(-0.73, 0.08, 0.01, S)
box((0.01, 0.02, 0.05), (0, -0.66, 0.11), S); box((0.03, 0.03, 0.02), (0, -0.2, 0.125), S)
box((0.03, 0.06, 0.12), (0, -0.12, -0.02), S, rot=(-0.45, 0, 0)); box((0.03, 0.06, 0.1), (0, -0.16, -0.1), S, rot=(-0.75, 0, 0))
for k in range(5): box((0.032, 0.062, 0.004), (0, -0.11 - k * 0.012, -0.02 - k * 0.022), P, rot=(-0.5, 0, 0), bev=0)
guard(0.0, 0.01, S); box((0.032, 0.05, 0.12), (0, 0.06, -0.02), W, rot=(0.3, 0, 0)); box((0.04, 0.26, 0.08), (0, 0.25, 0.04), W, rot=(-0.08, 0, 0))
box((0.042, 0.02, 0.09), (0, 0.38, 0.03), S, rot=(-0.08, 0, 0)); export('ak')

# ---- marksman sniper: fluted barrel, big scope, bipod, chassis stock
S, P, W, T, L, A, B = new()
O = mat('Olive', (0.2, 0.22, 0.13), 0.1, 0.6)
cyl(0.013, 0.72, (0, -0.48, 0.085), S); brake(-0.86, 0.085, 0.013, S)
box((0.052, 0.42, 0.07), (0, -0.05, 0.07), O); rail(-0.24, 0.12, 0.108, 0.026, S)
scope(-0.06, 0.15, L, P, 0.32, 0.022)
box((0.035, 0.05, 0.12), (0, 0.06, -0.01), P, rot=(0.3, 0, 0)); guard(-0.01, 0.01, P)
box((0.03, 0.07, 0.09), (0, -0.07, 0.0), P); box((0.046, 0.3, 0.1), (0, 0.3, 0.04), O, rot=(-0.06, 0, 0)); box((0.04, 0.12, 0.03), (0, 0.32, 0.1), O)
box((0.048, 0.02, 0.11), (0, 0.45, 0.03), P, rot=(-0.06, 0, 0))
box((0.006, 0.006, 0.14), (0.03, -0.55, 0.02), S, rot=(0.3, 0, 0.3)); box((0.006, 0.006, 0.14), (-0.03, -0.55, 0.02), S, rot=(0.3, 0, -0.3))
cyl(0.006, 0.05, (0.035, 0.02, 0.09), S, axis='x'); bpy.ops.mesh.primitive_uv_sphere_add(radius=0.01, location=(0.06, 0.02, 0.09)); bpy.context.active_object.data.materials.append(P)
export('sniper')

# ---- revolver: fluted cylinder, top strap, hammer, wood grip with medallion
S, P, W, T, L, A, B = new()
cyl(0.01, 0.18, (0, -0.16, 0.085), S); box((0.014, 0.17, 0.016), (0, -0.16, 0.1), S); box((0.006, 0.01, 0.014), (0, -0.24, 0.112), S, bev=0)
cyl(0.03, 0.065, (0, -0.035, 0.075), S, v=12)
for k in range(6):
    a = k * math.pi / 3; cyl(0.006, 0.066, (math.cos(a) * 0.03, -0.035, 0.075 + math.sin(a) * 0.03), P, v=8)
box((0.03, 0.08, 0.04), (0, 0.01, 0.085), S); box((0.008, 0.02, 0.025), (0, 0.045, 0.11), S, rot=(-0.4, 0, 0))
guard(-0.0, 0.035, S); box((0.032, 0.06, 0.13), (0, 0.045, 0.0), W, rot=(0.35, 0, 0)); cyl(0.008, 0.034, (0, 0.04, 0.0), B, axis='x')
export('revolver')
