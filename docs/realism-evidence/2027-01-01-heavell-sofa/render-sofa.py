import bpy, json, sys, math
from mathutils import Vector
from pathlib import Path
src,out=map(Path,sys.argv[sys.argv.index('--')+1:])
# Diagnostic only: exact selected Three geometry, neutral studio, no full game, identical camera/light.
bpy.ops.object.select_all(action='SELECT');bpy.ops.object.delete(use_global=False)
rows=json.loads(src.read_text())
for i,row in enumerate(rows):
    verts=[(a[0],-a[2],a[1]) for a in row['vertices']]
    ids=row['indices'];faces=[tuple(ids[n:n+3]) for n in range(0,len(ids),3)]
    mesh=bpy.data.meshes.new(row['name'] or 'baseline-'+str(i)); mesh.from_pydata(verts,[],faces);mesh.update()
    # Imported vertex positions and normal directions, with exact indexed faces.
    normals=[(a[3],-a[5],a[4]) for a in row['vertices']]
    for poly in mesh.polygons: poly.use_smooth=True
    mesh.normals_split_custom_set_from_vertices(normals)
    obj=bpy.data.objects.new(mesh.name,mesh);bpy.context.collection.objects.link(obj)
    mat=bpy.data.materials.new(mesh.name);mat.use_nodes=True;shader=mat.node_tree.nodes.get('Principled BSDF')
    def lin(n):
        n=n/255;return n/12.92 if n<=.04045 else ((n+.055)/1.055)**2.4
    hexv=row['color'];rgb=[lin(int(hexv[n:n+2],16)) for n in (0,2,4)]
    shader.inputs['Base Color'].default_value=(*rgb,1)
    shader.inputs['Roughness'].default_value=row['roughness'];shader.inputs['Metallic'].default_value=row['metalness'];obj.data.materials.append(mat)
bpy.ops.mesh.primitive_plane_add(size=200,location=(-3.9,-1.6,-.003))
floor=bpy.context.object;m=bpy.data.materials.new('neutral floor');m.diffuse_color=(.22,.21,.19,1);floor.data.materials.append(m)
def aim(o,target):o.rotation_euler=(Vector(target)-o.location).to_track_quat('-Z','Y').to_euler()
bpy.ops.object.camera_add(location=(.0,1.1,2.0));cam=bpy.context.object;aim(cam,(-3.9,-1.6,.65));cam.data.type='ORTHO';cam.data.ortho_scale=3.7
sc=bpy.context.scene;sc.camera=cam
for loc,power,size in [((1,0,5),650,5),((-4,-5,3),380,4),((-7,-1,3.5),330,3)]:
    bpy.ops.object.light_add(type='AREA',location=loc);ob=bpy.context.object;ob.data.energy=power;ob.data.shape='DISK';ob.data.size=size;aim(ob,(-3.9,-1.6,.6))
sc.world.use_nodes=True;sc.world.node_tree.nodes.get('Background').inputs[0].default_value=(.13,.13,.13,1)
sc.render.engine='CYCLES';sc.cycles.samples=48;sc.cycles.use_denoising=False
sc.render.resolution_x=480;sc.render.resolution_y=360;sc.render.resolution_percentage=100
sc.render.image_settings.file_format='JPEG';sc.render.image_settings.quality=88;sc.render.filepath=str(out.resolve())
bpy.ops.render.render(write_still=True)
