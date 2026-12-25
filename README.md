# Jogeshwari Apartment 3D site visit

A 3D website for Jogeshwari Apartment, Garkheda, Chh. Sambhajinagar. Visitors turn the building, open any of the 16 flats, walk through the rooms, look around the site and write a visit request on WhatsApp.

It is a static site with no build step. To run it locally:

    python3 -m http.server 8000

Then open http://localhost:8000.

- `js/plan.js`: flat and building geometry, traced from the brochure floor plan
- `js/world.js`: 3D scene, materials, light and planting
- `js/app.js`: cameras, walking, panels, location, specifications and booking text
- `assets/light-*.webp`: baked light. It matches `js/plan.js`, so changing the geometry means baking it again.

`index.html` has a `noindex` tag that keeps the site out of search results. Remove it when the builder approves the site.
