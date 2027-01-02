"""Blender diagnostic on exported native Three geometry; no textures/game runtime."""
import bpy,json,sys
from mathutils import Vector
from pathlib import Path
args=sys.argv[sys.argv.index('--')+1:]
src,out,tag=args
out=Path(out)
bpy.ops.wm.read_factory_settings(use_empty=True)
for v in json.load(open(src)):
    mesh=bpy.data.meshes.new(v['name'])
    mesh.from_pydata(v['vertices'],[],v['faces'])
    mesh.update()
    mesh.normals_split_custom_set_from_vertices(v['normals'])
    for face in mesh.polygons:face.use_smooth=True
    obj=bpy.data.objects.new(v['name'],mesh)
    bpy.context.collection.objects.link(obj)
    mat=bpy.data.materials.new(v['name']);mat.use_nodes=True
    bsdf=mat.node_tree.nodes.get('Principled BSDF')
    bsdf.inputs['Base Color'].default_value=(*v['color'],1)
    bsdf.inputs['Roughness'].default_value=v['roughness']
    bsdf.inputs['Metallic'].default_value=v['metalness']
    obj.data.materials.append(mat)
bpy.ops.mesh.primitive_plane_add(size=12)
floor=bpy.context.object
mat=bpy.data.materials.new('neutral test floor');mat.diffuse_color=(.28,.30,.31,1);floor.data.materials.append(mat)
scene=bpy.context.scene;scene.render.engine='CYCLES';scene.cycles.samples=48;scene.cycles.use_denoising=False;scene.cycles.device='CPU'
scene.render.resolution_x=760;scene.render.resolution_y=500;scene.render.resolution_percentage=100
scene.world=bpy.data.worlds.new('Neutral');scene.world.use_nodes=True
scene.world.node_tree.nodes['Background'].inputs[0].default_value=(.38,.38,.38,1)
scene.world.node_tree.nodes['Background'].inputs[1].default_value=.35
for name,loc,energy,size in [('raking key',(0,-2.5,3.5),450,2),('fill',(-2,2,3),180,3)]:
    data=bpy.data.lights.new(name,'AREA');data.energy=energy;data.shape='DISK';data.size=size
    lamp=bpy.data.objects.new(name,data);bpy.context.collection.objects.link(lamp);lamp.location=loc
    lamp.rotation_euler=(Vector((0,0,.7))-lamp.location).to_track_quat('-Z','Y').to_euler()
data=bpy.data.cameras.new('camera');cam=bpy.data.objects.new('camera',data);bpy.context.collection.objects.link(cam);scene.camera=cam
data.lens=45
for label,location,target in [('bed',(2.9,-3,2.3),(0,0,.55)),('fold',(1.48,-1.35,1.47),(.30,0,.80))]:
    cam.location=location;cam.rotation_euler=(Vector(target)-cam.location).to_track_quat('-Z','Y').to_euler()
    scene.render.image_settings.file_format='JPEG';scene.render.image_settings.quality=88
    scene.render.filepath=str(out/(label+'-'+tag+'.jpg'))
    bpy.ops.render.render(write_still=True)
