---
title: What pushover analysis tells you about an existing building
summary: A plain explanation of the method, and what it showed when we pushed a five-storey building in Narayanganj before and after strengthening its columns.
date: 2026-12-31
tags: [civil-engineering, research, technical-writing]
---
Many concrete buildings in and around Dhaka were built before anyone checked them for a strong earthquake. The question their owners ask is simple: is this building safe, and if not, what should be strengthened? Pushover analysis is one of the most practical ways to answer it.

This post brings together two sources: the slides of a recent seminar by Dr. Raquib Ahsan, Professor of Civil Engineering at BUET, and the B.Sc. thesis I wrote with Md. Zisan Ibn Azad and Sagar Datta at the University of Asia Pacific.

## Push it, on a computer, until it gives

The idea is close to its name. You build a computer model of the building with its real beams, columns and reinforcement. You load it with its own weight and part of the live load. Then you push it sideways, a little more each time, and watch what happens.

Two numbers are recorded at every step: how far the roof has moved, and how much sideways force the base is resisting. Plotted together they make the capacity curve. It starts as a straight line while the building is elastic, bends when the first members yield, and falls when the building loses strength.

Ordinary design hides most of this. As the seminar puts it, elastic design is a force check and pushover is a deformation check. The elastic earthquake force is divided by a factor, R, so the real strength and the damage are never seen. A pushover shows them: the actual lateral strength, which member yields first, and whether damage gathers in one weak storey.

## Reading the damage

Damage is modelled at plastic hinges, usually placed near the ends of beams and columns. Each hinge has its own curve: how much moment it can carry as it rotates.

![A simplified hinge curve. IO is Immediate Occupancy, LS is Life Safety and CP is Collapse Prevention.](images/blog/hinge-levels.svg)

Three limits on that curve turn a rotation into a decision:

- **Immediate Occupancy (IO):** little damage, and the building can still be used.
- **Life Safety (LS):** clear damage, but with a margin left against collapse.
- **Collapse Prevention (CP):** heavy damage, while the building still carries its own weight.

Detailing moves these limits a lot. In one worked example from the seminar, widening a beam's hoops from 125 mm to 200 mm cuts its Collapse Prevention limit from 0.050 to 0.030 radians, with the same main bars. For old buildings, where ties are often widely spaced, that is a warning.

## How far should you push?

Pushing until failure tells you the capacity. You also need the demand: how far the design earthquake would move the roof. This is the target displacement. In the coefficient method of ASCE 41, it comes from the response spectrum, adjusted by a few factors.

The check happens at that point on the curve. A mistake the seminar warns about is reading the hinge colours at the last step of the analysis instead of at the target.

## What happened when we pushed a real building

Our thesis studied a five-storey flat-slab building in Narayanganj. The lower part dates from 2000 and the upper floors from 2010. The concrete strength was 1,700 psi (about 12 MPa) in the lower part and 2,200 psi (about 15 MPa) above. Most columns were only 10 by 10 inches.

We modelled it in ETABS and pushed it in both directions.

- Along X, resistance peaked at about 86 kip (380 kN).
- Along Y, it peaked at about 46 kip (200 kN), roughly half as much.
- The target displacement could not be reached along X, and the solution did not converge along Y.

So the pushover did more than say the building was weak. It said which way it was weak.

## The retrofit

We wrapped selected columns in new reinforced concrete, a method called jacketing. They grew to 18 by 18 inches, with 4,000 psi concrete and 60,000 psi steel. Not every column needed it: the thesis lists 11 below ground, 9 on the ground floor and 2 on the first floor.

![Pushover curves before (dotted) and after (solid) retrofitting, redrawn from Figures 4-1 and 4-2 of the thesis.](images/blog/pushover-before-after.svg)

| | Before | After |
| --- | --- | --- |
| Peak along X | about 86 kip | about 108 kip |
| Peak along Y | about 46 kip | about 82 kip |
| Target at BSE-1E, X | not reached | 5.95 in (151 mm) |
| Target at BSE-1E, Y | no solution | 5.44 in (138 mm) |

The peaks are read from the curves, so treat them as approximate. The weak direction gained the most, close to 80 percent. At the target for the larger earthquake level, BSE-2E, none of the 508 hinges had passed the Life Safety limit.

## What a pushover does not tell you

It is still a static test of a moving problem. The seminar's closing advice is a good checklist:

1. If higher modes matter, as in tall or irregular buildings, add a dynamic analysis.
2. If the two sides of a floor move very differently, look at torsion.
3. If the force drops or the run stops before the target, find out why before trusting the result.

The third point is where our unretrofitted building stood. It also applies in a milder way after the retrofit: at the target, the curve is already past its peak and slowly falling, so that part of the result deserves a careful look. The thesis itself recommends checking the results with nonlinear time history analysis and studying the effect of the soil, which our later [conference paper](projects/seismic-response-soil-structure-interaction/index.html) began to do for other buildings.

## Sources

- R. Ahsan, "Pushover Analysis of Reinforced Concrete Buildings: Modelling Decisions and Performance Assessment", seminar slides, Department of Civil Engineering, BUET.
- M. Z. I. Azad, S. Datta and A. K. M. R. H. Apu, "A Comprehensive Approach to Retrofitting RC Building Using Nonlinear Pushover Analysis", B.Sc. thesis, University of Asia Pacific, Fall 2023. Supervised by Md. Nazmul Alam.
