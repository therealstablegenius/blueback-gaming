// Sorts BodyParts3D structures into body systems by their name and the names
// of the larger structures they are part of.
export const SYSTEMS = [
  { id: 'skin', name: 'Skin', color: [0.86, 0.66, 0.54] },
  { id: 'skeleton', name: 'Skeleton', color: [0.92, 0.89, 0.80] },
  { id: 'muscles', name: 'Muscles', color: [0.72, 0.22, 0.20] },
  { id: 'heart', name: 'Heart', color: [0.78, 0.16, 0.22] },
  { id: 'arteries', name: 'Arteries', color: [0.85, 0.10, 0.12] },
  { id: 'veins', name: 'Veins', color: [0.18, 0.32, 0.85] },
  { id: 'nerves', name: 'Nervous system', color: [0.98, 0.84, 0.30] },
  { id: 'organs', name: 'Organs', color: [0.80, 0.52, 0.42] },
];

const RULES = [
  ['veins', /\b(coronary sinus|vein|venous|vena|venae|sinus of dura|dural venous|sigmoid sinus|transverse sinus|sagittal sinus|cavernous sinus|portal vein)/i],
  ['arteries', /\b(artery|arteries|arterial|aorta|aortic|arteriol|coronary|pulmonary trunk|brachiocephalic trunk|celiac trunk|coeliac trunk)/i],
  ['nerves', /\b(nerve|nerves|plexus|ganglion|ganglia|spinal cord|brain|cerebr|cerebell|medulla oblongata|pons|midbrain|thalam|hypothalam|hippocamp|lobe of brain|ventricle of brain|lateral ventricle|corpus callosum|caudate|putamen|amygdala|optic chiasm|cauda equina)/i],
  ['muscles', /\b(muscle|muscles|musculus|tendon|aponeurosis|fascia|diaphragm|deltoid|trapezius|pectoralis|latissimus|biceps|triceps|brachialis|brachioradialis|gluteus|gluteal|quadriceps|vastus|rectus|sartorius|gracilis|adductor|abductor|gastrocnemius|soleus|tibialis|peroneus|fibularis|hamstring|semitendinosus|semimembranosus|iliopsoas|psoas|iliacus|oblique|transversus|serratus|rhomboid|levator|scalene|sternocleidomastoid|masseter|temporalis|buccinator|orbicularis|platysma|infraspinatus|supraspinatus|subscapularis|teres|coracobrachialis|pronator|supinator|flexor|extensor|lumbrical|interosse|opponens|piriformis|obturator|gemellus|quadratus|multifidus|erector spinae|splenius|longissimus|iliocostalis|spinalis|intercostal|sphincter|subclavius|anconeus|palmaris|plantaris|popliteus|pectineus|tensor|omohyoid|sternohyoid|sternothyroid|thyrohyoid|digastric|mylohyoid|geniohyoid|stylohyoid|genioglossus|hyoglossus|styloglossus|pterygoid|zygomaticus|risorius|mentalis|nasalis|procerus|frontalis|occipitofrontalis|corrugator|depressor|constrictor|cremaster|coccygeus|puborectalis|iliococcygeus|pubococcygeus|ischiocavernosus|bulbospongiosus|aryten|cricothyroid|thyroarytenoid|stapedius|tensor tympani|ciliary muscle|dilator|lateral rectus|medial rectus|superior oblique|inferior oblique|extraocular)/i],
  ['skeleton', /\b(bone|bones|vertebra|vertebrae|rib|ribs|sternum|sacrum|coccyx|skull|cranium|mandible|maxilla|clavicle|scapula|humerus|radius|ulna|carpal|metacarpal|phalanx|phalanges|femur|patella|tibia|fibula|tarsal|metatarsal|talus|calcaneus|ilium|ischium|pubis|hip bone|hyoid|cartilage|costal cartilage|intervertebral disc|meniscus|tooth|teeth|ossicle|malleus|incus|stapes|ligament)/i],
];

// Muscles come before bones: many muscle names contain a bone's name (tibialis, levator scapulae).
export function classify(name, ancestorNames = []) {
  if (/^skin$/i.test(name.trim())) return 'skin';
  // The heart's walls, chambers and valves get their own layer; its arteries and veins stay with the vessels.
  const vessel = /\b(artery|arteries|arterial|vein|venous|vena|sinus|aorta|pulmonary trunk)/i.test(name);
  const heartWord = /\b(atrium|atria|auricle|(left|right) ventricle|cavity of (left|right) ventricle|valve|cusp|leaflet|papillary|chordae|myocardium|endocardium|pericardi|interventricular septum|interatrial septum|apex of heart|heart)/i;
  if (!vessel && (heartWord.test(name) || ancestorNames.some(a => /^heart$/i.test(a))) && !/brain|cerebr|fourth ventricle|third ventricle|lateral ventricle/i.test(name)) return 'heart';
  for (const [system, re] of RULES) if (re.test(name)) return system;
  // Fall back to the larger structure it belongs to.
  for (const a of ancestorNames) for (const [system, re] of RULES) if (re.test(a)) return system;
  return 'organs';
}
