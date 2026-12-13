export const projects = [
  {
    slug: "slotting-and-packing",
    title: "Warehouse slotting",
    discipline: "Warehouse engineering",
    outcome: "10 shelves reclaimed",
    tag: "Onshape API",
    summary:
      "I used CAD dimensions to find better storage locations for robot parts.",
    problem:
      "As robot parts changed, obsolete stock occupied valuable shelf space. Warehouse staff needed to know which parts could move and where they would fit.",
    work: "I automated the dimension pull from the Onshape API and used it to analyze warehouse space. The warehouse team could focus physical checks on candidate moves. In the illustrative fit check below, a part must clear all three bin dimensions in an allowed orientation.",
    result:
      "The space analysis identified obsolete inventory, freed 10 shelves, and helped cut dock-to-stock time by 10%.",
    test: "A CAD envelope is a starting point. A warehouse lead still needs to check the packed part, the bin opening, and any handling restrictions before moving stock.",
    steps: ["CAD dimensions", "Fit & clearance", "Candidate bins", "Move list"],
    figure:
      "A 12 cm part clears a 16 cm opening. A 22 cm part exceeds a 20 cm opening. This illustration checks width only.",
  },
  {
    slug: "erp-plm-integration",
    title: "Part release from CAD",
    discipline: "Manufacturing systems",
    outcome: "100+ engineers enabled",
    tag: "Onshape + Odoo",
    summary:
      "I helped put part-number reservation and live manufacturing BOMs inside Onshape.",
    problem:
      "Design engineers needed to reserve a part number and release a design. Manufacturing needed to see which revision and station sequence belonged to that part.",
    work: "With a senior software engineer, I deployed the PLM build workflow inside Onshape. It brought together part-number reservation, live manufacturing bills of materials from Odoo, and automatically generated station sequences.",
    result:
      "More than 100 engineers could release parts from CAD and inspect the associated manufacturing information in the same tool.",
    test: "I would trace a single part and revision across both systems, repeat a reservation to check duplicate handling, and compare the displayed stations with the manufacturing source.",
    steps: [
      "Open CAD part",
      "Reserve number",
      "Release revision",
      "Read Odoo BOM",
    ],
    figure:
      "One illustrative release connects a drawing revision to a reserved part number and its manufacturing bill of materials.",
  },
  {
    slug: "warehouse-capacity",
    title: "Warehouse capacity planning",
    discipline: "Supply-chain analytics",
    outcome: "Quarterly staffing forecasts",
    tag: "Capacity modeling",
    summary:
      "I connected the robot build schedule to receiving hours and headcount by site.",
    problem:
      "A production ramp creates receiving demand before new robots leave the line. Warehouse leadership needed to see where planned receipts would exceed the available crew.",
    work: "I built the quarterly capacity model for the Director of Warehouse & Supply Chain. I combined build schedules, dock-to-stock times, receipts per handler, and Rippling time punches to compare required labor with scheduled hours.",
    result:
      "Leadership could tie headcount planning to the production ramp and inspect the size and timing of a receiving gap by site.",
    test: "I would backtest receipts and clocked hours over a prior quarter, then review outliers with warehouse leads to separate unusual shipments from forecast errors.",
    steps: [
      "Build schedule",
      "Receipt forecast",
      "Labor hours",
      "Staffing gap",
    ],
    figure:
      "In an illustrative week, Site A needs 64 hours against 48 staffed. Site B needs 40 hours against 48 staffed.",
  },
] as const;
