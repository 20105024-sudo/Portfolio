---
title: Retrofitting an RC building with nonlinear pushover analysis
summary: How much lateral strength, stiffness and ductility does concrete jacketing give back to an existing five-storey flat-slab building?
date: Spring to Fall 2023
order: 1
context: B.Sc. thesis, University of Asia Pacific
role: Co-researcher in a group thesis, supervised by Md. Nazmul Alam
tools: [ETABS, Nonlinear static pushover analysis]
drawing: pushover
gallery:
  - { file: thesis-hinges-before.png, caption: "ETABS, pushed along X before retrofitting. Green hinges are past Immediate Occupancy; cyan and red ones have gone further. Figure 4-11 of the thesis" }
  - { file: thesis-hinges-after.png, caption: "ETABS, pushed along X after retrofitting. Every marked hinge stays between Immediate Occupancy and Life Safety. Figure 4-13 of the thesis" }
---
Many existing reinforced concrete buildings in Bangladesh need a reliable check before the next major earthquake. My thesis, *A Comprehensive Approach to Retrofitting RC Building Using Nonlinear Pushover Analysis*, written with Md. Zisan Ibn Azad and Sagar Datta, examined one of them: a five-storey flat-slab building in Narayanganj.

## What we did

- Modelled the existing building in ETABS and ran nonlinear static pushover analysis along both axes, following ASCE 41-13 and the BNBC 2020 response spectrum.
- Found the weak points, above all along the Y-axis.
- Added concrete jackets to columns below ground, on the ground floor and on the first floor, and ran the analysis again. Columns of 10 by 10 or 12 by 10 inches became 18 by 18 inches.

## What we found

| | Before | After |
| --- | --- | --- |
| Peak base shear along X | about 86 kip | about 108 kip |
| Peak base shear along Y | about 46 kip | about 82 kip |
| Target displacement, BSE-1E | not reached (X), no solution (Y) | 5.95 in (X), 5.44 in (Y) |
| Hinges past Life Safety at BSE-2E | target not reached | 0 of 508 |

The peak values are read from the pushover curves in the thesis. "Not reached" means the building lost much of its strength before the roof could move as far as the design earthquake would push it. "No solution" means the analysis did not converge.

## My part

I contributed to the research methodology, the numerical modelling, the structural analysis and the interpretation of results.
