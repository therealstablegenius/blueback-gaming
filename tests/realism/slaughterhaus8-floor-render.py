# Controlled CPU material preview from native texture bytes. Not a game screenshot.
import bpy, math, sys
from pathlib import Path
from mathutils import Vector
out=Path(sys.argv[sys.argv.index('--')+1]).resolve()
bpy.ops.object.select_all(action='SELECT');bpy.ops.object.delete(use_global=False)
scene=bpy.context.scene
scene.render.engine='CYCLES';scene.cycles.samples=32;scene.cycles.device='CPU';scene.cycles.use_denoising=False
scene.render.resolution_x=640;scene.render.resolution_y=400;scene.render.resolution_percentage=100;scene.render.image_settings.file_format='PNG'
scene.world.color=(.10,.10,.10)
scene.view_settings.view_transform='Standard'
bpy.ops.mesh.primitive_plane_add(size=2)
obj=bpy.context.object;obj.scale=(11,17,1);bpy.ops.object.transform_apply(location=False,rotation=False,scale=True)
for loop in obj.data.uv_layers.active.data:
    loop.uv.x*=22/2.4;loop.uv.y*=34/2.4
def linear(s):return s/12.92 if s<=.04045 else ((s+.055)/1.055)**2.4
def mat(name):
    m=bpy.data.materials.new(name);m.use_nodes=True
    return m,m.node_tree.nodes,m.node_tree.links,m.node_tree.nodes.get('Principled BSDF')
old,n,l,b=mat('parent flat floor');b.inputs['Base Color'].default_value=(*[linear(x/255) for x in (90,84,72)],1);b.inputs['Roughness'].default_value=.7;b.inputs['Metallic'].default_value=.05
new,n,l,b=mat('candidate authored sediment')
def image(k,colorspace):
    img=bpy.data.images.load(str(out/(k+'.png')));img.colorspace_settings.name=colorspace
    node=n.new('ShaderNodeTexImage');node.image=img;node.extension='REPEAT';return node
l.new(image('albedo','sRGB').outputs['Color'],b.inputs['Base Color'])
l.new(image('roughness','Non-Color').outputs['Color'],b.inputs['Roughness'])
normal=n.new('ShaderNodeNormalMap');l.new(image('normal','Non-Color').outputs['Color'],normal.inputs['Color']);l.new(normal.outputs['Normal'],b.inputs['Normal']);b.inputs['Metallic'].default_value=0
def aim(o,p):o.rotation_euler=(Vector(p)-o.location).to_track_quat('-Z','Y').to_euler()
bpy.ops.object.camera_add(location=(0,3,1.62));camera=bpy.context.object;aim(camera,(0,-1,0));camera.data.lens=32;scene.camera=camera
bpy.ops.object.light_add(type='AREA',location=(0,0,4));lamp=bpy.context.object;lamp.data.energy=580;lamp.data.shape='DISK';lamp.data.size=3
bpy.ops.object.light_add(type='AREA',location=(-3,3,2));lamp=bpy.context.object;lamp.data.energy=100;lamp.data.size=2;aim(lamp,(0,0,0))
for k,m in [('parent',old),('candidate',new)]:
    obj.data.materials.clear();obj.data.materials.append(m)
    scene.render.filepath=str(out/(k+'-material.png'));bpy.ops.render.render(write_still=True)
