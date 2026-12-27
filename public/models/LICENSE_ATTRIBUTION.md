# 3D Model & External Dataset Attributions

No external `.glb`/`.gltf` meshes are bundled in the default static build; all flagship labs currently render procedurally via SVG, Canvas 2D, and Web Audio API.

When adding companion Three.js/glTF models (such as CC-BY-SA anatomical meshes from BodyParts3D or Z-Anatomy):
1. Place the compressed `.glb` asset in `/public/models/`.
2. Add the exact source title, author, URL, and license (e.g., CC-BY-SA 4.0) to this file.
3. Populate the required `licenseNote` field in the corresponding `LessonScript` JSON.
