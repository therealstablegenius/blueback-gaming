"""Diagnostic matched-camera render of measured Three meshes, not game screenshots.
blender -b -t 4 -P preview.py -- geometry.json output-directory
"""
import bpy, json, sys, math
from pathlib import Path
from mathutils import Vector
g,out=sys.argv[sys.argv.index('--')+1:]
data=json.loads(Path(g).read_text()); out=Path(out).resolve(); out.mkdir(parents=True,exist_ok=True)
def srgb(x): return x/12.92 if x<=.04045 else ((x+.055)/1.055)**2.4
def mat(name,color,roughness,metalness):
    m=bpy.data.materials.new(name);m.use_nodes=True
    v=m.node_tree.nodes.get('Principled BSDF')
    v.inputs['Base Color'].default_value=tuple(srgb((color>>i&255)/255) for i in (16,8,0))+(1,)
    v.inputs['Roughness'].default_value=roughness;v.inputs['Metallic'].default_value=metalness
    return m
def cube(name,center,dims,m):
    bpy.ops.mesh.primitive_cube_add(size=1,location=center);o=bpy.context.object;o.name=name;o.dimensions=dims;o.data.materials.append(m);return o
def look(o,t): o.rotation_euler=(Vector(t)-o.location).to_track_quat('-Z','Y').to_euler()
def area(name,pos,power,size,target,color):
    bpy.ops.object.light_add(type='AREA',location=pos);o=bpy.context.object;o.name=name;o.data.energy=power;o.data.shape='DISK';o.data.size=size;o.data.color=color;look(o,target)
for key in ['before','after']:
    bpy.ops.wm.read_factory_settings(use_empty=True)
    s=bpy.context.scene;s.render.engine='CYCLES';s.cycles.samples=64;s.cycles.use_denoising=False
    s.render.resolution_x=720;s.render.resolution_y=720;s.render.resolution_percentage=100
    s.world=bpy.data.worlds.new('Diagnostic neutral');s.world.use_nodes=True;s.world.node_tree.nodes.get('Background').inputs[0].default_value=(.12,.12,.12,1);s.world.node_tree.nodes.get('Background').inputs[1].default_value=.5
    for j,m in enumerate(data[key]['meshes']):
        # Three x,y,z -> Blender x,-z,z(up), with the original cabinet center shifted to origin.
        px,py,pz=m['position'];sx,sy,sz=m['scale']
        cube(f'Mesh {j}',(px-data['x'],-(pz+2),py),(sx,sz,sy),mat(f'Original material {j}',m['color'],m['roughness'],m['metalness']))
    cube('Diagnostic floor',(0,0,-.05),(6,6,.1),mat('floor',0x837966,.86,0))
    cube('Diagnostic back wall',(0,.48,1.5),(6,.16,3),mat('wall',0x71675c,.88,0))
    area('Key',(-2,-3,3.4),420,3,(0,0,.9),(1,.92,.82))
    area('Fill',(2,-1.4,2.5),180,2.5,(0,0,1),(.86,.92,1))
    bpy.ops.object.camera_add(location=(2.8,-4.8,2.4));c=bpy.context.object;look(c,(0,0,.92));c.data.type='ORTHO';c.data.ortho_scale=2.55;s.camera=c
    s.view_settings.view_transform='AgX'
    s.render.image_settings.file_format='JPEG';s.render.image_settings.quality=90;s.render.filepath=str(out/f'{key}-diagnostic.jpg')
    bpy.ops.render.render(write_still=True)
