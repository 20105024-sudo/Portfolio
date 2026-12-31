---
title: Pushover analysis explained: how engineers find a building's real earthquake strength
summary: What pushover analysis is, when to use it, how it is done step by step, how to read the results, and where it can mislead you.
date: 2026-12-31
tags: [civil-engineering, technical-writing]
---
Take a building and push it sideways, a little harder each time, until it starts to break. Watch which part gives way first, how far the top moves, and how much force it takes. That is pushover analysis. It all happens in a computer model, and it is one of the clearest ways to see how a building would behave in a strong earthquake.

This lesson is based on a seminar by Dr. Raquib Ahsan, Professor of Civil Engineering at BUET. The explanations are in plain words and the drawings are new, so any mistake here is not Dr. Ahsan's.

## Why normal design does not show everything

In everyday seismic design, the elastic earthquake force is divided by a factor called R. We do this because a well-detailed building can bend and yield without collapsing. The method works, but it hides two things: the real strength of the building, and where the damage will happen.

Pushover analysis shows both. The seminar puts the difference simply: elastic design is a force check, and pushover is a deformation check. It can tell you:

- how much sideways force the building can really resist
- which member yields first, and what follows
- whether damage gathers in one weak storey
- how far the building can move before it loses strength

## The basic idea

![The building is pushed sideways in small steps. Each step gives one point on the capacity curve.](images/blog/pushover-steps.svg)

Gravity load goes on first and stays constant. Then a sideways load grows in small steps. At each step we record two numbers: the **roof displacement** and the **base shear**, which is the total sideways force at the base. Plotted together, they make the **capacity curve**.

The curve reads like a story:

1. **Straight line:** the building is elastic. Take the push away and it returns.
2. **Bend:** the first members are yielding, so the building becomes softer.
3. **Peak:** this is the most sideways force it can resist.
4. **Drop:** members are losing strength.

## When is it used?

Pushover is a nonlinear static method. It sits between simple linear analysis and nonlinear time history analysis, which shakes the model with real or simulated ground motions and takes much more work.

It is most useful for:

- checking an existing building, especially one designed before modern codes
- comparing a building before and after strengthening
- checking a new design for a weak storey or an unwanted failure

BNBC 2020 includes it as nonlinear static analysis. ASCE 41, the American standard for evaluating and retrofitting existing buildings, calls it the nonlinear static procedure.

## How it is done, step by step

1. **Model the real building.** Use the actual sizes, concrete strength, main bars and ties. For an old building, this means drawings, site checks and tests.
2. **Reduce the stiffness for cracking.** Cracked concrete is softer than uncracked concrete.
3. **Assign plastic hinges.** These are the places near the ends of beams and columns where yielding is expected.
4. **Apply gravity load.** A common choice is the full dead load plus a quarter of the live load.
5. **Push the building.** The sideways load usually follows the shape of the building's main vibration mode. Push in both plan directions, and both ways along each.
6. **Draw the capacity curve.**
7. **Find the target displacement,** which is explained below.
8. **Check the building at that point:** hinge rotation, shear and storey drift.

Software such as ETABS can do the pushing. The engineer still has to choose the right hinges, loads and limits, and check that the answer makes sense.

## What is a plastic hinge?

When a reinforced concrete beam bends too far, its steel yields and that short length keeps rotating, a little like a stiff door hinge. In the model, all of this rotation is gathered at one point.

![A simplified hinge curve. IO is Immediate Occupancy, LS is Life Safety and CP is Collapse Prevention.](images/blog/hinge-levels.svg)

From A to B the member is elastic. From B to C it yields and keeps rotating. After C it loses strength. Three limits along the way turn a rotation into a meaning:

- **Immediate Occupancy (IO):** small damage. People can keep using the building.
- **Life Safety (LS):** clear damage, but still a margin against collapse.
- **Collapse Prevention (CP):** heavy damage. The building still carries its gravity load.

**Small details change these limits.** In one example from the seminar, only the spacing of a beam's hoops changes, from 125 mm to 200 mm. The main bars stay the same. The Life Safety limit falls from 0.025 to 0.020 radians, and the Collapse Prevention limit from 0.050 to 0.030. Closely spaced hoops give a member room to bend without breaking.

## Where the hinges form matters

![Two ways to yield. Spreading hinges through the beams is safer than gathering them in the columns of one storey.](images/blog/hinge-patterns.svg)

We want beams to yield before columns. Then the damage spreads over many members and the columns keep holding the building up. If hinges form at the top and bottom of every column in one storey, that storey can fold while the rest stays almost straight. This is called a **soft storey** or weak storey failure. A pushover makes the pattern easy to see.

## How far should we push?

The capacity curve shows what the building can do. We also need to know what the earthquake will ask of it. The answer is the **target displacement**: the largest roof movement we expect in the chosen earthquake.

![Check the damage at the target displacement, not at the end of the curve.](images/blog/target-displacement.svg)

There are two well-known ways to find it:

- **Displacement coefficient method** (used in ASCE 41). Simplify the curve into straight lines to get an effective stiffness and period. Read the elastic displacement for that period from the response spectrum. Then multiply it by factors for the roof position, the effect of yielding, and the loss of strength and stiffness under repeated loading.
- **Capacity spectrum method** (from ATC-40, improved in FEMA 440). Draw the building's capacity and the earthquake's demand on the same graph. The point where they meet, at a matching level of damping, is the **performance point**.

**A quick example from the seminar.** The effective period is 1.0 second and the spectrum gives an acceleration of 0.40g. The elastic displacement is then about 99 mm. With factors of 1.25, 1.02 and 1.00, the target is 1.25 × 1.02 × 1.00 × 99.4, or about 127 mm at the roof.

## Reading the result

Go to the target displacement on the curve and look at the building at that step.

| What you see | What it means |
| --- | --- |
| Target is on the straight part | The building stays almost elastic |
| Hinges below the Life Safety limit | Damage, with a margin left |
| Hinges past Collapse Prevention | That member needs attention |
| Hinges gathered in one storey | Possible weak storey |
| Curve drops before the target | The building may not survive this demand |

**The most common mistake** is reading the hinge colours at the last step of the analysis. The last step only shows how far the software pushed. The colours that matter are the ones at the target.

Do not stop at the hinges either. A column can pass its rotation check and still fail in shear. Joints, walls and slab connections need their own checks. The seminar also notes that BNBC 2020 asks for the push to continue to at least 1.5 times the target, without the total sideways force decreasing before 1.25 times the target.

## Where pushover can mislead you

Pushover is a static picture of something that is moving. It is a good tool, but it has limits:

- **Tall or irregular buildings.** The usual push follows one vibration mode. When higher modes matter, storey forces can be badly wrong. ASCE 41 then asks for a dynamic analysis as well.
- **Twisting.** If opposite sides of a floor move very differently, a simple push may miss it. Look at torsion in a full 3D model.
- **Early stops.** If the run ends before the target, find out why. It may be a real collapse, or only a numerical problem.
- **Wrong input.** The result is only as good as the hinges and materials you put in.

FEMA 440, a detailed study of these methods, reached a similar view: pushover usually predicts roof displacement well, but it is much weaker for storey forces.

## Remember these five things

1. Pushover shows real strength and the order of damage.
2. The capacity curve is what the building can do. The target displacement is what the earthquake asks.
3. Check the damage at the target, never at the last step.
4. Good detailing, such as closely spaced hoops, gives a building room to bend.
5. For tall, irregular or twisting buildings, add a dynamic analysis.

This post is for learning. A real building needs an assessment by a qualified structural engineer.

## Sources

- R. Ahsan, "Pushover Analysis of Reinforced Concrete Buildings: Modelling Decisions and Performance Assessment", seminar slides, Department of Civil Engineering, BUET. This is the main source, including both worked examples.
- FEMA 440, [Improvement of Nonlinear Static Seismic Analysis Procedures](https://nehrpsearch.nist.gov/static/files/FEMA/PB2008108249.pdf), 2005.
- Standards named in the seminar: BNBC 2020, ASCE/SEI 41 and ATC-40.
