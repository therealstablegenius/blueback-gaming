"""Bundles the two pose models from npm @mediapipe/pose (Apache-2.0) into the .task file tasks-vision reads.
Only adds the missing input-scaling header; the weights are untouched. Usage: make-pose-task.py <package dir> <out.task>"""
import sys, zipfile, flatbuffers
import numpy as np
from mediapipe.tasks.metadata import metadata_schema_py_generated as f, schema_py_generated as s

def described(data, mean, std):
    model = s.ModelT.InitFromObj(s.Model.GetRootAs(data, 0)); graph = model.subgraphs[0]
    unit = f.ProcessUnitT(); unit.optionsType = f.ProcessUnitOptions.NormalizationOptions; unit.options = f.NormalizationOptionsT(); unit.options.mean, unit.options.std = [mean], [std]
    image = f.TensorMetadataT(); image.name = "image"; image.processUnits = [unit]; image.content = f.ContentT(); image.content.contentPropertiesType = f.ContentProperties.ImageProperties; image.content.contentProperties = f.ImagePropertiesT(); image.content.contentProperties.colorSpace = f.ColorSpaceType.RGB
    sub = f.SubGraphMetadataT(); sub.inputTensorMetadata = [image]; sub.outputTensorMetadata = []
    for i in graph.outputs: o = f.TensorMetadataT(); o.name = graph.tensors[i].name; sub.outputTensorMetadata.append(o)
    top = f.ModelMetadataT(); top.name = "pose"; top.subgraphMetadata = [sub]; b = flatbuffers.Builder(0); b.Finish(top.Pack(b), b"M001")
    note = s.BufferT(); note.data = np.frombuffer(bytes(b.Output()), np.uint8); model.buffers.append(note)
    entry = s.MetadataT(); entry.name = "TFLITE_METADATA"; entry.buffer = len(model.buffers) - 1; model.metadata = (model.metadata or []) + [entry]
    b = flatbuffers.Builder(len(data) + 65536); b.Finish(model.Pack(b), b"TFL3"); return bytes(b.Output())

src, out = sys.argv[1:3]
with zipfile.ZipFile(out, "w", zipfile.ZIP_STORED) as z:
    for name, file, mean, std in (("pose_detector.tflite", "pose_solution_packed_assets.data", 127.5, 127.5), ("pose_landmarks_detector.tflite", "pose_landmark_lite.tflite", 0.0, 255.0)):
        z.writestr(zipfile.ZipInfo(name, (2023, 1, 1, 0, 0, 0)), described(open(f"{src}/{file}", "rb").read(), mean, std))
