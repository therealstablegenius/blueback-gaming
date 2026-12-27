# Blender offline geometry diagnostic, not the actual renderer or game camera.
import bpy, sys, json
from mathutils import Vector
source, dest = sys.argv[sys.argv.index('--')+1:]
data=json.load(open(source))
bpy.ops.wm.read_factory_settings(use_empty=True)
scene=bpy.context.scene
scene.render.engine='CYCLES'
scene.cycles.device='CPU'
scene.cycles.samples=32
scene.cycles.use_denoising=False
scene.render.resolution_x=640;scene.render.resolution_y=640;scene.render.resolution_percentage=100
scene.world=bpy.data.worlds.new('inspection');scene.world.color=(.19,.19,.19)
scene.view_settings.view_transform='AgX'
def material(name,color,metal,rough,em=(0,0,0),strength=0):
 m=bpy.data.materials.new(name);m.use_nodes=True
 bs=m.node_tree.nodes.get('Principled BSDF')
 bs.inputs['Base Color'].default_value=(*color,1)
 bs.inputs['Metallic'].default_value=metal
 bs.inputs['Roughness'].default_value=rough
 bs.inputs['Emission Color'].default_value=(*em,1)
 bs.inputs['Emission Strength'].default_value=strength
 return m
for k,d in enumerate(data['meshes']):
 mesh=bpy.data.meshes.new(d['name']);mesh.from_pydata(d['vertices'],[],d['faces']);mesh.update()
 obj=bpy.data.objects.new(d['name'],mesh);scene.collection.objects.link(obj)
 obj.data.materials.append(material(d['name'],d['color'],d['metalness'],d['roughness'],d['emissive'],d['emissiveIntensity']))
# Reproduce the encounter platform surface at -0.01 m; neutral fixed isolated frame.
bpy.ops.mesh.primitive_cylinder_add(vertices=40,radius=1.05,depth=.1,location=(0,0,-.06))
bpy.context.object.data.materials.append(material('platform',(.025,.028,.037),.4,.55))
def aim(obj,target):obj.rotation_euler=(Vector(target)-obj.location).to_track_quat('-Z','Y').to_euler()
for pos,energy,c,size in [((3,-4,5),330,(1,.82,.61),4),((-4,2,3),210,(.38,.58,1),3),((0,-3,3),80,(.87,.94,1),4)]:
 l=bpy.data.lights.new('area','AREA');l.energy=energy;l.color=c;l.shape='DISK';l.size=size
 o=bpy.data.objects.new('area',l);scene.collection.objects.link(o);o.location=pos;aim(o,(0,0,.9))
cam=bpy.data.cameras.new('inspection');o=bpy.data.objects.new('inspection',cam);scene.collection.objects.link(o);o.location=(2.65,-5.2,2.45);aim(o,(0,0,.86));cam.type='ORTHO';cam.ortho_scale=2.35;scene.camera=o
scene.render.image_settings.file_format='JPEG';scene.render.image_settings.quality=91;scene.render.filepath=dest
bpy.ops.render.render(write_still=True)
