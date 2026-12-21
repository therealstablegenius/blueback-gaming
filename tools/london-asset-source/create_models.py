"""Original modular London environment geometry. Blender 4.3+, metric scale.
Exports independently placeable GLBs (Y up, +Z toward street after export).
Textures embedded, geometry grouped by material to reduce draw submissions.
"""
import bpy, math, json, os
from mathutils import Vector
from pathlib import Path
ROOT=Path(__file__).resolve().parents[1]
MODELS=ROOT/'models';MODELS.mkdir(exist_ok=True)
def mat(name,color,rough=.7,metal=0,tex=None,emission=None):
    m=bpy.data.materials.new(name);m.diffuse_color=(*color,1);m.use_nodes=True
    n=m.node_tree.nodes;p=n.get('Principled BSDF');p.inputs['Base Color'].default_value=(*color,1);p.inputs['Roughness'].default_value=rough;p.inputs['Metallic'].default_value=metal
    if tex:
        for channel,fil in [('Base Color','basecolor.jpg'),('Roughness','roughness.png'),('Normal','normal.png')]:
            path=ROOT/'materials'/tex/fil
            if not path.exists():continue
            i=n.new('ShaderNodeTexImage');i.image=bpy.data.images.load(str(path),check_existing=True)
            if channel!='Base Color':i.image.colorspace_settings.name='Non-Color'
            if channel=='Normal':
                normal=n.new('ShaderNodeNormalMap');normal.inputs['Strength'].default_value=.65;m.node_tree.links.new(i.outputs['Color'],normal.inputs['Color']);m.node_tree.links.new(normal.outputs['Normal'],p.inputs['Normal'])
            else:m.node_tree.links.new(i.outputs['Color'],p.inputs[channel])
    if tex and (ROOT/'materials'/tex/'emissive.png').exists():
        i=n.new('ShaderNodeTexImage');i.image=bpy.data.images.load(str(ROOT/'materials'/tex/'emissive.png'),check_existing=True);m.node_tree.links.new(i.outputs['Color'],p.inputs['Emission Color']);p.inputs['Emission Strength'].default_value=.55
    if emission:p.inputs['Emission Color'].default_value=(*emission,1);p.inputs['Emission Strength'].default_value=1.5
    return m
BRICK=mat('Soot-aged London stock brick',(.35,.22,.12),tex='soot_brick')
STONE=mat('Portland limestone',(.65,.61,.52),tex='portland_limestone')
PAVE=mat('Granite setts',(.25,.25,.24),tex='granite_setts')
ASPHALT=mat('Rain-dark asphalt',(.14,.14,.14),tex='rain_dark_asphalt')
IRON=mat('Blackened wrought iron',(.038,.045,.046),.43,.72)
COPPER=mat('Oxidized bronze',(.21,.15,.08),.5,.54)
WOOD=mat('Oiled oak',(.16,.085,.036),.70)
GLASS=mat('Smoked reflective sash glass',(.045,.07,.085),.21,.08)
AMBER=mat('Warm gas lantern',(.67,.29,.075),.26,0,emission=(1,.40,.08))
TRIM=mat('Painted dark walnut',(.10,.063,.036),.65)
SLATE=mat('Blue grey roofing slate',(.09,.12,.13),.8)
PLASTER=mat('Deep teal painted shop front',(.035,.115,.11),.65)
FACADELOW=mat('Baked Georgian facade',(.6,.4,.25),tex='georgian_bay')
LOWSTONE=mat('Baked stone facade',(.58,.55,.47),tex='limestone_bay')
def clear():
    bpy.ops.object.select_all(action='SELECT');bpy.ops.object.delete(use_global=False)
def use(o,m,name):
    o.name=name;o.data.materials.append(m);return o
def cube(name,loc,dim,m,bev=0,tile=None):
    bpy.ops.mesh.primitive_cube_add(size=1,location=loc);o=bpy.context.object;o.dimensions=dim;bpy.ops.object.transform_apply(location=False,rotation=False,scale=True);use(o,m,name)
    if tile:
        uv=o.data.uv_layers.active.data
        for poly in o.data.polygons:
            axis=max(range(3),key=lambda a:abs(poly.normal[a]));uvaxes=[a for a in range(3) if a!=axis]
            for li in poly.loop_indices:
                v=o.data.vertices[o.data.loops[li].vertex_index].co
                uv[li].uv=(v[uvaxes[0]]/tile,v[uvaxes[1]]/tile)
    if bev:
        mod=o.modifiers.new('Edge wear','BEVEL');mod.width=bev;mod.segments=2
        bpy.ops.object.modifier_apply(modifier=mod.name)
        try:
            mod=o.modifiers.new('Weighted normal','WEIGHTED_NORMAL');bpy.ops.object.modifier_apply(modifier=mod.name)
        except RuntimeError: pass
    return o
def far_mass(w,h,depth,fac):
    o=cube('LOD proxy',(0,depth/2,h/2),(w,depth,h),fac)
    o.data.materials.append(SLATE);uv=o.data.uv_layers.active.data
    for poly in o.data.polygons:
        if abs(poly.normal.z)>.5: poly.material_index=1;continue
        for li in poly.loop_indices:
            v=o.data.vertices[o.data.loops[li].vertex_index].co
            u=v.x/w+.5 if abs(poly.normal.y)>.5 else v.y/depth+.5
            uv[li].uv=(u,v.z/h+.5)
    return o
def cyl(name,loc,r1,r2,depth,m,n=16):
    bpy.ops.mesh.primitive_cone_add(vertices=n,radius1=r1,radius2=r2,depth=depth,location=loc);o=use(bpy.context.object,m,name)
    for p in o.data.polygons:p.use_smooth=len(p.vertices)==4
    return o
def rod(name,a,b,r,m,n=8):
    a,b=Vector(a),Vector(b);d=b-a;o=cyl(name,(a+b)/2,r,r,d.length,m,n)
    o.rotation_euler=d.to_track_quat('Z','Y').to_euler();return o
def sphere(name,loc,scale,m,n=12):
    bpy.ops.mesh.primitive_uv_sphere_add(segments=n,ring_count=8,location=loc);o=use(bpy.context.object,m,name);o.scale=scale;bpy.ops.object.transform_apply(location=False,rotation=False,scale=True)
    for p in o.data.polygons:p.use_smooth=True
    return o
def bar(name,x,y,z,w,h,m=TRIM,depth=.07):
    return cube(name,(x,y,z),(w,depth,h),m,.008)
def sash(x,y,z,w,h,lit=False,elaborate=True):
    # Glass set back from surround. Dark reveal and stepped stone sill/lintel.
    bar('recess',x,y+.018,z,w+.16,h+.17,IRON,.045)
    bar('glazing',x,y-.01,z,w-.12,h-.10,AMBER if lit else GLASS,.025)
    for dx in (-w/2,0,w/2):bar('mullion',x+dx,y-.06,z,.057,h,TRIM)
    for dz in (-h/2,0,h/2):bar('transom',x,y-.06,z+dz,w,.057,TRIM)
    if elaborate:
        for dx in (-w/2-.08,w/2+.08):bar('stone jamb',x+dx,y-.08,z,.13,h+.23,STONE,.15)
        cube('projecting lintel',(x,y-.10,z+h/2+.13),(w+.34,.23,.14),STONE,.016,tile=1.4)
        cube('sloped sill',(x,y-.13,z-h/2-.10),(w+.39,.32,.13),STONE,.015,tile=1.4)
def georgian(lod=False):
    w,h,depth=7.2,11.1,6.4
    far_mass(w,h,depth,FACADELOW) if lod else cube('Building mass',(0,depth/2,h/2),(w,depth,h),BRICK,.025,tile=2)
    if lod:
        cube('coping',(0,depth/2,h+.12),(w+.12,depth+.12,.24),STONE);return
    for z,hh,dd in [(0.24,.48,.16),(3.25,.17,.25),(6.55,.17,.25),(9.93,.19,.35),(10.5,.40,.43),(11.02,.18,.30)]:
        cube('continuous string course',(0,-dd/2,z),(w+.12,dd,hh),STONE,.018,tile=2)
    for floor in range(3):
        for col,x in enumerate((-2.36,0,2.36)):
            if floor==0 and col==1:continue
            sash(x,-.026,1.78+floor*3.25,1.28,1.89,lit=(floor+col*2)%5==1)
    bar('panelled entrance',0,-.07,1.29,1.50,2.58,TRIM,.18)
    for zz in (.55,1.47,2.12):
        bar('raised door panel',0,-.18,zz,1.19,.40,WOOD,.07)
    for x in (-.89,.89):bar('door pilaster',x,-.18,1.38,.19,2.8,STONE,.25)
    cube('entrance hood',(0,-.28,2.85),(2.09,.55,.22),STONE,.035)
    sphere('brass knob',(.48,-.215,1.16),(.045,.036,.045),COPPER)
    for i in range(3):cube('front step',(0,-.29-i*.24,.11+i*-.035),(1.98,.4,.15),STONE,.014,tile=1)
    for x in (-2.1,2.25):
        cube('chimney',(x,depth*.63,h+.7),(.9,.78,1.4),BRICK,.025,tile=1.5)
        for dx in (-.23,.23):cyl('clay chimney pot',(x+dx,depth*.63,h+1.51),.11,.10,.34,COPPER)
def stonehouse(lod=False):
    w,h,depth=8.6,12.9,7.6
    far_mass(w,h,depth,LOWSTONE) if lod else cube('Stone mass',(0,depth/2,h/2),(w,depth,h),STONE,.025,tile=2)
    for z in ([.24,4.2,8.3,12.6] if not lod else [12.9]):
        cube('cornice',(0,-.12,z),(w+.26,.29,.25),STONE,.024 if not lod else 0,tile=2)
    if lod:return
    for floor in range(3):
        for i,x in enumerate((-2.8,0,2.8)):
            sash(x,-.025,2.12+floor*4.05,1.44,2.36,lit=(floor==1 and i==1))
            # Radial stone voussoirs on original semicircular arch.
            for j in range(9):
                a=(j+.5)*math.pi/9;r=.89;px=x+math.cos(a)*r;zz=2.12+floor*4.05+1.14+math.sin(a)*.58
                ob=cube('arch voussoir',(px,-.15,zz),(.19,.24,.24),STONE,.012,tile=1);ob.rotation_euler.y=-a+math.pi/2
    for x in (-4.12,4.12):
        for j in range(11):cube('corner quoin',(x,-.08,.52+j*1.12),(.44 if j%2 else .55,.17,.53),STONE,.012,tile=1.4)
def shop(lod=False):
    w,h,depth=6.8,10.0,6.2
    far_mass(w,h,depth,FACADELOW) if lod else cube('Shop mass',(0,depth/2,h/2),(w,depth,h),BRICK,tile=2)
    bar('shop fascia',0,-.115,2.97,w,.5,PLASTER,.23)
    if lod:return
    cube('shop sill',(0,-.14,.35),(w,.36,.24),STONE,.025,tile=1.4)
    for x in (-2.10,2.1):
        bar('shop glazing reveal',x,-.02,1.64,2.10,2.31,IRON,.12);bar('shop window',x,-.095,1.69,1.92,2.1,GLASS,.07)
        for dx in (-.93,0,.93):bar('shop frame',x+dx,-.17,1.69,.086,2.18,PLASTER)
        for zz in (.67,1.22,2.69):bar('shop transom',x,-.17,zz,1.92,.10,PLASTER)
    bar('shop door',0,-.17,1.46,1.18,2.82,TRIM,.15)
    bar('door upper glass',0,-.26,1.94,.87,1.31,GLASS,.045)
    for x in (-3.3,-.73,.73,3.3):bar('painted pilaster',x,-.23,1.65,.20,3.0,PLASTER,.27)
    for z in (3.3,6.52,9.75):cube('cornice',(0,-.18,z),(w+.2,.37,.19),STONE,.018,tile=1.5)
    for f in range(2):
        for j,x in enumerate((-2.15,0,2.15)):sash(x,-.02,4.8+3.18*f,1.25,1.85,lit=f==0 and j==0)
    # Original blank enamel sign for game-localized text, no existing brands.
    bar('sign insert',0,-.26,2.98,4.75,.32,TRIM,.04)
def lamp(lod=False):
    n=8 if lod else 20
    for z,r1,r2,d in [(.09,.23,.23,.18),(.25,.18,.13,.18),(.51,.13,.087,.36),(1.77,.072,.049,2.36),(3.02,.10,.07,.18)]:
        cyl('fluted cast-iron light post',(0,0,z),r1,r2,d,IRON,n)
    if not lod:
        for a in range(8):
            ang=a*math.tau/8
            rod('base fluting',(.125*math.cos(ang),.125*math.sin(ang),.37),(.075*math.cos(ang),.075*math.sin(ang),.79),.012,IRON)
    cyl('lantern foot',(0,0,3.15),.12,.21,.19,IRON,4)
    cube('amber lantern insert',(0,0,3.43),(.33,.33,.47),AMBER,.02)
    for x in (-.195,.195):
        for y in (-.195,.195):rod('lantern mullions',(x*.68,y*.68,3.20),(x,y,3.70),.023,IRON)
    cyl('lantern roof',(0,0,3.79),.32,.06,.24,IRON,4)
    cyl('finial',(0,0,3.98),.05,0,.20,IRON,n)
def railing(lod=False):
    for x in (-1.5,1.5):
        cube('stone plinth',(x,0,.12),(.34,.34,.24),SLATE if lod else STONE,.025 if not lod else 0)
        cyl('rail post',(x,0,.72),.052,.043,1.2,IRON)
        sphere('post finial',(x,0,1.38),(.067,.067,.077),IRON)
    for z in (.25,1.15):cube('horizontal rail',(0,0,z),(3,.055,.055),IRON,.007)
    for i in range(9 if lod else 15):
        x=-1.35+2.7*i/(8 if lod else 14)
        cyl('picket',(x,0,.77),.013,.013,1.05,IRON,6 if lod else 8)
        cyl('spear tip',(x,0,1.31),.03,0,.12,IRON,4)
def bench(lod=False):
    for x in (-.69,.69):
        rod('front cast foot',(x,-.21,.04),(x,-.19,.46),.042,IRON)
        rod('rear cast foot',(x,.18,.04),(x,.22,.95),.042,IRON)
        rod('under-seat side iron',(x,-.22,.39),(x,.23,.39),.035,IRON)
    for i in range(4):
        cube('seat slat',(0,-.19+i*.12,.47),(1.85,.106,.04),WOOD,.014 if not lod else 0)
    for i in range(3):
        cube('back slat',(0,.23,.64+i*.12),(1.85,.055,.102),WOOD,.015 if not lod else 0)
    if not lod:
        for x in (-.81,.81):
            rod('iron armrest',(x,-.21,.66),(x,.22,.76),.031,IRON);rod('arm support',(x,-.21,.46),(x,-.21,.66),.024,IRON)
def bollard(lod=False):
    n=8 if lod else 16
    cyl('cast foot',(0,0,.065),.19,.18,.13,IRON,n);cyl('tapered bollard',(0,0,.54),.105,.074,.82,IRON,n)
    cyl('neck band',(0,0,.99),.105,.105,.08,IRON,n)
    sphere('domed crown',(0,0,1.07),(.102,.102,.115),IRON,8 if lod else 16)
def paving(lod=False):
    cube('asphalt slab',(0,1.6,-.09),(6,3.2,.18),ASPHALT,tile=3.2)
    cube('granite sidewalk',(0,-.84,.03),(6,1.68,.21),PAVE,tile=1.8)
    cube('limestone kerb',(0,.02,.02),(6,.19,.26),STONE,.022 if not lod else 0,tile=1.5)
    if not lod:
        for x in (-2.5,-1.5,-.5,.5,1.5,2.5):cube('kerb seam',(x,.01,.150),(.012,.18,.005),IRON)
        cube('drain grate',(2.1,.19,.02),(.45,.29,.018),IRON,.009)
        for i in range(7):cube('drain slot',(1.92+i*.059,.19,.031),(.023,.23,.009),TRIM)
def combine_and_export(name):
    # Join by material after transforms; no instance explosion or hidden collisions.
    groups={}
    for o in list(bpy.context.scene.objects):
        if o.type=='MESH':groups.setdefault(o.data.materials[0].name,[]).append(o)
    for m,objs in groups.items():
        bpy.ops.object.select_all(action='DESELECT')
        for o in objs:o.select_set(True)
        bpy.context.view_layer.objects.active=objs[0]
        if len(objs)>1:bpy.ops.object.join()
        objs[0].name=m
    bpy.ops.object.select_all(action='SELECT')
    # Preserve world origin, group names and all renderable geometry.
    bpy.ops.export_scene.gltf(filepath=str(MODELS/(name+'.glb')),export_format='GLB',export_materials='EXPORT',export_yup=True,export_apply=False)
    tris=sum(len(o.data.loop_triangles) for o in bpy.context.scene.objects if o.type=='MESH' and not o.data.calc_loop_triangles())
    return {'triangles':tris,'mesh_objects':len([o for o in bpy.context.scene.objects if o.type=='MESH']),'bytes':(MODELS/(name+'.glb')).stat().st_size}
manifest={}
for name,fn in [('georgian_terrace',georgian),('stone_civic_house',stonehouse),('victorian_shopfront',shop),('cast_iron_lantern',lamp),('iron_railing_3m',railing),('oak_park_bench',bench),('cast_iron_bollard',bollard),('wet_street_kerb_module',paving)]:
    for low in (False,True):
        clear();fn(low);key=name+('_lod1' if low else '_lod0');manifest[key]=combine_and_export(key)
(ROOT/'manifest.json').write_text(json.dumps(manifest,indent=2))
print(json.dumps(manifest,indent=2))
