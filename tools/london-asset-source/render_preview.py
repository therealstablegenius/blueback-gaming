"""Render the exported environment kit itself, not a concept illustration."""
import bpy, math
from pathlib import Path
from mathutils import Vector
ROOT=Path(__file__).resolve().parents[1]
bpy.ops.object.select_all(action='SELECT');bpy.ops.object.delete(use_global=False)
def asset(name,x,y,z=0,rot=0):
    prior=set(bpy.data.objects);bpy.ops.import_scene.gltf(filepath=str(ROOT/'models'/(name+'_lod0.glb')))
    objs=set(bpy.data.objects)-prior
    # Match asset's native axis; Blender returns its original orientation.
    root=bpy.data.objects.new(name,None);bpy.context.collection.objects.link(root)
    for o in objs:
        if o.parent is None:
            world=o.matrix_world.copy();o.parent=root;o.matrix_world=world
    root.location=(x,y,z);root.rotation_euler.z=rot
def light(name,loc,target,energy,color,size):
    d=bpy.data.lights.new(name,'AREA');d.energy=energy;d.color=color;d.shape='DISK';d.size=size
    o=bpy.data.objects.new(name,d);bpy.context.collection.objects.link(o);o.location=loc;o.rotation_euler=(Vector(target)-o.location).to_track_quat('-Z','Y').to_euler()
asset('georgian_terrace',-7.0,0);asset('victorian_shopfront',0,0);asset('stone_civic_house',7.65,0)
for x in [-9,-3,3,9]:asset('wet_street_kerb_module',x,-2.0)
for x in [-6,0,6]:asset('cast_iron_lantern',x,-3.0)
asset('oak_park_bench',-2.1,-2.8,0,math.pi);asset('iron_railing_3m',6.2,-1.35)
for x in [-8.6,-4.5,4.5,9.0]:asset('cast_iron_bollard',x,-2.95)
# The street ground fills the edges. Actual assets form the architecture.
bpy.ops.mesh.primitive_plane_add(size=80,location=(0,0,-.11));m=bpy.data.materials.new('Preview street');m.diffuse_color=(.045,.051,.054,1);bpy.context.object.data.materials.append(m)
world=bpy.context.scene.world;world.use_nodes=True;world.node_tree.nodes['Background'].inputs[0].default_value=(.22,.31,.48,1);world.node_tree.nodes['Background'].inputs[1].default_value=.35
light('Cool moonlit cloud bank',(0,-9,16),(0,1,4),4500,(.49,.66,1),12)
for x in [-6,0,6]:light('Lantern practical',(x,-3.0,3.5),(x,-1,1),190,(1,.50,.20),.5)
light('Warm window bounce',(4,-6,4),(1,0,3),400,(1,.56,.28),5)
cam=bpy.data.cameras.new('street showcase');o=bpy.data.objects.new('street showcase',cam);bpy.context.collection.objects.link(o);o.location=(10,-19,5.0);o.rotation_euler=(Vector((-.8,0,4.7))-o.location).to_track_quat('-Z','Y').to_euler();cam.lens=37;bpy.context.scene.camera=o
s=bpy.context.scene;s.render.engine='CYCLES';s.cycles.device='CPU';s.cycles.samples=24;s.cycles.use_denoising=False;s.render.resolution_x=1280;s.render.resolution_y=720;s.render.resolution_percentage=100
s.view_settings.view_transform='AgX';s.render.image_settings.file_format='JPEG';s.render.image_settings.quality=93;s.render.filepath=str(ROOT/'previews'/'street-kit-render.jpg')
bpy.ops.render.render(write_still=True)
