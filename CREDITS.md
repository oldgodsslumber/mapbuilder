# Credits

## 3D models

- **Vehicle wheel** (`js/vehicle-wheel.js`): one wheel (tyre and rim) cut from
  ["Ultimate Low-Poly Car Pack"](https://sketchfab.com/3d-models/ultimate-low-poly-car-pack-fadf9f031dbc4da384dc2593394f81dd)
  by [ProbablyNotG](https://sketchfab.com/mr_c0neDude), licensed under
  [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). Changes: a single wheel taken out,
  rescaled to a unit size and stored as triangle lists; every built-in vehicle wears it at its
  own wheel size.

- **People** (`js/person-kit.js`, made by `tools/person_kit.py`): the men (casual, long sleeve,
  suit, shirt) and the woman (formal dress) are low-poly animated characters by
  [Quaternius](https://quaternius.com), released under
  [CC0](https://creativecommons.org/publicdomain/zero/1.0/) (no attribution required; credited
  anyway). Changes: each model cut into hair, facial hair, top, bottom, shoes and body pieces,
  rescaled to metres, recoloured through colour roles; hair fitted across to the other body's
  head; the standing pose taken from frame 1 of each idle clip.

- **Close-up nature** (`js/nature-kit.js` and `assets/nature/`, made by `tools/nature_kit.py`):
  the [Stylized Nature MegaKit](https://quaternius.com/packs/stylizednaturemegakit.html) by
  [Quaternius](https://quaternius.com), released under
  [CC0](https://creativecommons.org/publicdomain/zero/1.0/) (no attribution required; credited
  anyway). Changes: each model set to its real size and stored as quantised triangle lists;
  textures resized, opaque ones saved as JPEG; foliage and bark recoloured in the app to each
  tree species' colours.

- **Landmark outlines** (`js/landmark-designs.js`: the Devereux Beach café, restrooms and shelter,
  and Marblehead High School) are traced from OpenStreetMap data,
  © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright), available under the
  [Open Database Licence](https://opendatacommons.org/licenses/odbl/). Changes: turned and moved
  into each design's own frame. Heights and details of Marblehead Light follow the U.S. Coast Guard
  Light List description.
