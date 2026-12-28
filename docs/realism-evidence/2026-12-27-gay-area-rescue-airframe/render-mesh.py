# Offline same-camera geometry render, not an in-game or hardware benchmark.
import bpy, json, sys, math, os
from mathutils import Vector
args=sys.argv[sys.argv.index('--')+1:]
data=json.load(open(args[0]));out=args[1];os.makedirs(out,exist_ok=True)
def vec(v): return (v[0],-v[2],v[1])
def aim(obj,p): obj.rotation_euler=(Vector(p)-obj.location).to_track_quat('-Z','Y').to_euler()
def material(name,color,metal,rough,emissive=(0,0,0),strength=0):
 m=bpy.data.materials.new(name);m.use_nodes=True;n=m.node_tree.nodes.get('Principled BSDF')
 n.inputs['Base Color'].default_value=(*color,1);n.inputs['Metallic'].default_value=metal;n.inputs['Roughness'].default_value=rough
 n.inputs['Emission Color'].default_value=(*emissive,1);n.inputs['Emission Strength'].default_value=strength
 return m
def area(name,loc,energy,size,color):
 bpy.ops.object.light_add(type='AREA',location=loc);o=bpy.context.object;o.name=name;o.data.energy=energy;o.data.shape='DISK';o.data.size=size;o.data.color=color;aim(o,(0,0,0))
for key, meshes in data.items():
 bpy.ops.object.select_all(action='SELECT');bpy.ops.object.delete(use_global=False)
 scene=bpy.context.scene
 for i,item in enumerate(meshes):
  xyz=[vec(item['p'][j:j+3]) for j in range(0,len(item['p']),3)];faces=[item['i'][j:j+3] for j in range(0,len(item['i']),3)]
  mesh=bpy.data.meshes.new(item['name']);mesh.from_pydata(xyz,[],faces);mesh.update()
  for polygon in mesh.polygons:polygon.use_smooth=True
  mesh.normals_split_custom_set_from_vertices([vec(item['n'][j:j+3]) for j in range(0,len(item['n']),3)])
  obj=bpy.data.objects.new(item['name'],mesh);scene.collection.objects.link(obj)
  obj.data.materials.append(material(item['name']+str(i),item['color'],item['metalness'],item['roughness'],item['emissive'],item['intensity']))
 bpy.ops.mesh.primitive_plane_add(size=200,location=(0,0,-1.49));ground=bpy.context.object
 ground.data.materials.append(material('neutral studio ground',(.095,.12,.15),0,.77))
 area('key',(-6,6,9),1800,7,(1,.89,.77));area('fill',(5,3,4),900,7,(.72,.84,1));area('rim',(2,-7,6),2100,5,(.74,.86,1))
 scene.world.use_nodes=True;scene.world.node_tree.nodes['Background'].inputs[0].default_value=(.16,.21,.28,1);scene.world.node_tree.nodes['Background'].inputs[1].default_value=.35
 bpy.ops.object.camera_add(location=(9.2,8.0,5.5));camera=bpy.context.object;aim(camera,(0,-.8,-.1));camera.data.type='ORTHO';camera.data.ortho_scale=11.9;scene.camera=camera
 scene.render.engine='CYCLES';scene.cycles.device='CPU';scene.cycles.samples=32;scene.cycles.use_denoising=False
 scene.render.resolution_x=1100;scene.render.resolution_y=780;scene.render.resolution_percentage=100;scene.render.image_settings.file_format='JPEG';scene.render.image_settings.quality=90
 scene.view_settings.view_transform='AgX';scene.render.filepath=os.path.join(out,key+'-offline.jpg');bpy.ops.render.render(write_still=True)
